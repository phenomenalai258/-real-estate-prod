const {test,afterEach}=require('node:test');
const assert=require('node:assert/strict');
const {prisma}=require('../src/lib/prisma');
const {updateProperty,getProperty,getManagedProperty,getProperties}=require('../src/controllers/propertyControllers');
const {createApplication}=require('../src/controllers/applicationControllers');
const restores=[];
function stub(obj,key,fn){const old=obj[key];obj[key]=fn;restores.push(()=>old === undefined ? delete obj[key] : obj[key]=old)}
afterEach(()=>{while(restores.length)restores.pop()()});
function response(){return {statusCode:200,status(n){this.statusCode=n;return this},json(body){this.body=body;return this}}}
function request(body,user='owner'){return {params:{id:'4'},user:{id:user},body}}

test('edits trim text and require ownership in the same database write',async()=>{
 stub(prisma.property,'updateMany',async q=>{
  assert.deepEqual(q.where,{id:4,managerCognitoId:'owner',salePrice:null});
  assert.deepEqual(q.data,{name:'Casa em Maputo',pricePerMonth:18000,securityDeposit:0});
  return {count:1};
 });
 const res=response();await updateProperty(request({name:' Casa em Maputo ',pricePerMonth:18000,securityDeposit:0}),res);assert.equal(res.statusCode,200);
});
test('another owner cannot edit, withdraw or republish',async()=>{
 stub(prisma.property,'updateMany',async q=>{assert.equal(q.where.managerCognitoId,'outsider');return {count:0}});
 for(const body of [{name:'Attack'},{isPublished:false},{isPublished:true}]){
  const res=response();await updateProperty(request(body,'outsider'),res);assert.equal(res.statusCode,404);
 }
});
test('mass assignment, empty bodies and malformed values never reach database',async()=>{
 stub(prisma.property,'updateMany',()=>assert.fail('invalid write'));
 for(const body of [{isSuspended:false},{managerCognitoId:'attacker'},{locationId:1},{photoUrls:[]},{isPublished:'false'},{isParkingIncluded:1},{pricePerMonth:0},{pricePerMonth:'1000'},{pricePerMonth:Infinity},{securityDeposit:-1},{name:' '},{description:'x'.repeat(10001)},{},[],null]){
  const res=response();await updateProperty(request(body),res);assert.equal(res.statusCode,400);
 }
 const res=response();await updateProperty({...request({isPublished:false}),params:{id:'no'}},res);assert.equal(res.statusCode,400);
});
test('withdrawal and republication are repeatable and preserve related records',async()=>{
 stub(prisma.application,'deleteMany',()=>assert.fail('history deletion'));
 stub(prisma.lease,'deleteMany',()=>assert.fail('lease deletion'));
 for(const isPublished of [false,false,true,true]){
  stub(prisma.property,'updateMany',async q=>{assert.deepEqual(q.data,{isPublished});return {count:1}});
  const res=response();await updateProperty(request({isPublished}),res);assert.equal(res.statusCode,200);
 }
});
test('public detail requires publication and private detail requires ownership',async()=>{
 const queries=[];stub(prisma.property,'findFirst',async q=>{queries.push(q.where);return null});
 for(const handler of [getProperty,getManagedProperty]){
  const res=response();await handler(request({}),res);assert.equal(res.statusCode,404);
 }
 assert.deepEqual(queries,[{id:4,isPublished:true,isSuspended:false},{id:4,managerCognitoId:'owner'}]);
});
test('search including favorite filters always excludes withdrawn listings',async()=>{
 stub(prisma,'$queryRaw',async q=>{assert.match(q.sql,/p\."isPublished" = true/);return []});
 for(const query of [{},{favoriteIds:'4'}]){
  const res=response();await getProperties({query},res);assert.equal(res.statusCode,200);assert.deepEqual(res.body,[]);
 }
});
test('withdrawn and missing listings reject new applications',async()=>{
 for(const property of [null,{id:4,isPublished:false},{id:4,isPublished:true,isSuspended:true}]){
  stub(prisma,'$transaction',async fn=>fn({property:{findUnique:async()=>property},application:{findFirst:()=>assert.fail('must stop'),create:()=>assert.fail('must not create')}}));
  const res=response();await createApplication(request({propertyId:4,name:'Ana',email:'ana@example.com',phoneNumber:'841234567'}),res);assert.equal(res.statusCode,404);
 }
});

test("photo replacement checks ownership, keeps the listing and preserves other photos", async () => {
  const { replacePropertyPhoto } = require("../src/controllers/propertyControllers");
  const { Upload } = require("@aws-sdk/lib-storage");
  const previous = ["https://images.example/properties/old-cover", "https://images.example/properties/second"];
  stub(process.env, "S3_BUCKET_NAME", "socasas-test");
  stub(process.env, "AWS_REGION", "eu-north-1");
  stub(process.env, "S3_PUBLIC_BASE_URL", "https://images.example");
  const file = { mimetype: "image/jpeg", buffer: Buffer.from([255, 216, 255, 224]) };
  let writes = 0;
  let uploads = 0;
  stub(Upload.prototype, "done", async () => { uploads++; });
  stub(prisma.property, "findFirst", async ({ where }) =>
    where.managerCognitoId === "owner" ? { photoUrls: previous } : null
  );
  stub(prisma.property, "updateMany", async ({ where, data }) => {
    writes++;
    assert.deepEqual(where, { id: 4, managerCognitoId: "owner", photoUrls: { equals: previous } });
    assert.deepEqual(Object.keys(data), ["photoUrls"]);
    assert.match(data.photoUrls[0], /^https:\/\/images\.example\/properties\/[0-9a-f-]+$/);
    assert.equal(data.photoUrls[1], previous[1]);
    return { count: 1 };
  });
  const body = { index: "0", previous: previous[0] };
  for (const [candidate, expected] of [
    [{ ...request(body, "outsider"), file }, 404],
    [{ ...request({ ...body, previous: "stale" }), file }, 409],
    [{ ...request({ ...body, index: "2" }), file }, 400],
    [{ ...request(body), file: { ...file, buffer: Buffer.from("text") } }, 400],
  ]) {
    const res = response();
    await replacePropertyPhoto(candidate, res);
    assert.equal(res.statusCode, expected);
  }
  assert.equal(uploads, 0);
  const saved = response();
  await replacePropertyPhoto({ ...request(body), file }, saved);
  assert.equal(saved.statusCode, 200);
  assert.equal(saved.body.id, 4);
  assert.equal(writes, 1);
  assert.equal(uploads, 1);
});
