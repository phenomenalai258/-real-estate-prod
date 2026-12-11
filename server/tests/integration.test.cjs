const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const enabled = Boolean(process.env.TEST_DATABASE_URL);
if (enabled) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
function res() { return { statusCode:200, status(n){this.statusCode=n;return this}, json(v){this.body=v;return this} }; }

test("PostGIS: concurrent applications and approvals never create automatic leases", { skip: !enabled }, async () => {
  const { prisma } = require("../src/lib/prisma");
  const { createApplication, updateApplicationStatus, listApplications } = require("../src/controllers/applicationControllers");
  const { updateProperty, getProperty, getManagedProperty, getProperties } = require("../src/controllers/propertyControllers");
  const { getTenant, addFavoriteProperty, removeFavoriteProperty } = require("../src/controllers/tenantControllers");
  const prefix = "integration-" + randomUUID();
  let locationId, propertyId, saleId;
  try {
    await prisma.manager.create({data:{cognitoId:prefix+"-owner",name:"Teste",email:"owner@example.com",phoneNumber:""}});
    await prisma.tenant.create({data:{cognitoId:prefix+"-tenant",name:"Teste",email:"tenant@example.com",phoneNumber:""}});
    const [location] = await prisma.$queryRaw`INSERT INTO "Location" (address,city,state,country,"postalCode",coordinates) VALUES (${prefix},'Maputo','Maputo','Moçambique','',ST_SetSRID(ST_MakePoint(32.57,-25.96),4326)) RETURNING id`;
    locationId=location.id;
    const property=await prisma.property.create({data:{name:prefix,description:"Teste descartável",pricePerMonth:15000,securityDeposit:0,applicationFee:0,photoUrls:[],amenities:[],highlights:[],beds:1,baths:1,squareFeet:1000,propertyType:"Apartment",locationId,managerCognitoId:prefix+"-owner"}});
    propertyId=property.id;
    const sale = await prisma.property.create({data:{
      name:prefix+"-sale", description:"Venda", salePrice:2750000, securityDeposit:0, applicationFee:0,
      beds:2, baths:1, squareFeet:1200, propertyType:"Apartment", locationId, managerCognitoId:prefix+"-owner",
    }});
    saleId = sale.id;
    assert.equal(property.salePrice, null);
    assert.equal(sale.pricePerMonth, null);
    const criteria = {location:prefix};
    for (const [query, ids] of [
      [criteria, [propertyId]], [{...criteria,offer:"rent"}, [propertyId]],
      [{...criteria,offer:"sale",priceMin:"2500000",priceMax:"3000000"}, [saleId]],
      [{...criteria,offer:"sale",priceMax:"2500000"}, []],
      [{favoriteIds:[propertyId,saleId].join(",")}, [propertyId,saleId]],
    ]) {
      const found = res();
      await getProperties({query},found);
      assert.equal(found.statusCode,200);
      assert.deepEqual(found.body.map(row => row.id).sort((a,b) => a-b),ids);
    }
    const {getNeighbourhoods} = require("../src/controllers/propertyControllers");
    await prisma.location.update({where:{id:locationId},data:{address:prefix+" · Escola"}});
    await prisma.$executeRaw`UPDATE "Location" SET coordinates=ST_GeogFromText('SRID=4326;POINT EMPTY') WHERE id=${locationId}`;
    const withoutPin = res();
    await getProperty({params:{id:String(saleId)}},withoutPin);
    assert.equal(withoutPin.statusCode,200);
    assert.equal(withoutPin.body.location.coordinates.latitude,null);
    const neighbourhoods = res();
    await getNeighbourhoods({query:{offer:"sale"}},neighbourhoods);
    assert.ok(neighbourhoods.body.includes(prefix));
    const saleOwner = {user:{id:prefix+"-owner",role:"manager"},params:{id:String(saleId)}};
    const editedSale = res();
    await updateProperty({...saleOwner,body:{salePrice:2950000}},editedSale);
    assert.equal(editedSale.statusCode,200);
    const wrongPrice = res();
    await updateProperty({...saleOwner,body:{pricePerMonth:500}},wrongPrice);
    assert.equal(wrongPrice.statusCode,404);
    const ready = res();
    ready.set = () => {};
    await require("../src/controllers/readiness").readiness({}, ready);
    assert.deepEqual(ready.body, {status:"ready"});
    const request={user:{id:prefix+"-tenant",role:"tenant"},body:{propertyId,name:"Teste",email:"tenant@example.com",phoneNumber:"841234567",status:"Approved"}};
    const inquiry = res();
    await createApplication({...request,body:{...request.body,propertyId:saleId}},inquiry);
    assert.equal(inquiry.statusCode,201);
    const decision = res();
    await updateApplicationStatus({...saleOwner,params:{id:String(inquiry.body.id)},body:{status:"Approved"}},decision);
    assert.equal(decision.statusCode,200);
    assert.equal(decision.body.leaseId,null);
    assert.equal(await prisma.lease.count({where:{propertyId:saleId}}),0);
    const inbox = res();
    await listApplications(saleOwner,inbox);
    assert.equal(inbox.body[0].property.salePrice,2950000);
    const responses=[res(),res()];
    await Promise.all(responses.map(response=>createApplication(request,response)));
    assert.deepEqual(responses.map(r=>r.statusCode).sort(),[201,409]);
    const application=await prisma.application.findFirst({where:{propertyId}});
    assert.equal(application.status,"Pending");assert.equal(application.leaseId,null);
    const approvals=[res(),res()];
    await Promise.all(approvals.map(response=>updateApplicationStatus({user:{id:prefix+"-owner",role:"manager"},params:{id:String(application.id)},body:{status:"Approved"}},response)));
    assert.deepEqual(approvals.map(r=>r.statusCode),[200,200]);
    assert.equal(await prisma.lease.count({where:{propertyId}}),0);
    const outsider=res();
    await listApplications({user:{id:prefix+"-outsider",role:"manager"},query:{userId:prefix+"-owner",userType:"manager"}},outsider);
    assert.deepEqual(outsider.body,[]);
    const editRequest = {user:{id:prefix+"-owner",role:"manager"},params:{id:String(propertyId)},body:{pricePerMonth:20000}};
    const forbidden=res();
    await updateProperty({...editRequest,user:{id:prefix+"-outsider",role:"manager"}},forbidden);
    assert.equal(forbidden.statusCode,404);
    const edited=res();await updateProperty(editRequest,edited);assert.equal(edited.statusCode,200);
    assert.equal((await prisma.property.findUnique({where:{id:propertyId}})).pricePerMonth,20000);
    const favorite = { params: { cognitoId: prefix+"-tenant", propertyId: String(propertyId) } };
    const saved = res();
    await addFavoriteProperty(favorite, saved);
    assert.equal(saved.statusCode, 200);
    assert.deepEqual(saved.body.favorites.map(p => p.id), [propertyId]);
    const withdrawn=res();await updateProperty({...editRequest,body:{isPublished:false}},withdrawn);assert.equal(withdrawn.statusCode,200);
    const publicDetail=res();await getProperty({params:editRequest.params},publicDetail);assert.equal(publicDetail.statusCode,404);
    const privateDetail=res();await getManagedProperty(editRequest,privateDetail);assert.equal(privateDetail.statusCode,200);assert.equal(privateDetail.body.isPublished,false);
    const search=res();await getProperties({query:{favoriteIds:String(propertyId)}},search);assert.deepEqual(search.body,[]);
    const profile = res();
    await getTenant(favorite, profile);
    assert.deepEqual(profile.body.favorites, []);
    const unavailable = res();
    await addFavoriteProperty(favorite, unavailable);
    assert.equal(unavailable.statusCode, 404);
    const blocked=res();await createApplication(request,blocked);assert.equal(blocked.statusCode,404);
    assert.equal(await prisma.application.count({where:{propertyId}}),1);
    assert.equal((await prisma.application.findUnique({where:{id:application.id}})).status,"Approved");
    const republished=res();await updateProperty({...editRequest,body:{isPublished:true}},republished);assert.equal(republished.statusCode,200);
    const visible=res();await getProperties({query:{favoriteIds:String(propertyId)}},visible);assert.equal(visible.body.length,1);
    const restored = res();
    await getTenant(favorite, restored);
    assert.deepEqual(restored.body.favorites.map(p => p.id), [propertyId]);
    const { moderateProperty, adminOverview } = require("../src/controllers/adminControllers");
    const operator = {user:{id:prefix+"-admin"},params:{id:String(propertyId)}};
    const moderation = async suspended => {
      const result = res();
      await moderateProperty({...operator,body:{suspended,reason:"Ensaio de moderação"}},result);
      assert.equal(result.statusCode,200);
    };
    await Promise.all([moderation(true), moderation(true)]);
    const events = () => prisma.moderationEvent.count({where:{propertyId}});
    assert.equal(await events(),1);
    const ownerPublication = res();
    await updateProperty({...editRequest,body:{isPublished:true}},ownerPublication);
    assert.equal(ownerPublication.statusCode,200);
    const hidden = res();
    await getProperties({query:criteria},hidden);
    assert.deepEqual(hidden.body,[]);
    const suspendedDetail = res();
    await getProperty({params:editRequest.params},suspendedDetail);
    assert.equal(suspendedDetail.statusCode,404);
    const hiddenFavorite = res();
    await getTenant(favorite,hiddenFavorite);
    assert.deepEqual(hiddenFavorite.body.favorites,[]);
    const suspendedApplication = res();
    await createApplication(request,suspendedApplication);
    assert.equal(suspendedApplication.statusCode,404);
    const summary = res();
    await adminOverview({query:{before:String(propertyId+1)}},summary);
    assert.equal(summary.statusCode,200);
    assert.equal(summary.body.properties[0].id,propertyId);
    assert.equal(summary.body.properties[0].moderationEvents[0].reason,"Ensaio de moderação");
    assert.equal(summary.body.properties[0]._count.applications,1);
    await updateProperty({...editRequest,body:{isPublished:false}},res());
    await moderation(false);
    assert.equal(await events(),2);
    const stillWithdrawn = res();
    await getProperty({params:editRequest.params},stillWithdrawn);
    assert.equal(stillWithdrawn.statusCode,404);
    await updateProperty({...editRequest,body:{isPublished:true}},res());
    const secondTenant = prefix+"-second";
    await prisma.tenant.create({data:{cognitoId:secondTenant,name:"Teste 2",email:"second@example.com",phoneNumber:""}});
    const secondRequest = {...request,user:{id:secondTenant,role:"tenant"}};
    const submitted = res();
    await createApplication(secondRequest,submitted);
    assert.equal(submitted.statusCode,201);
    const denied = res();
    await updateApplicationStatus({...editRequest,params:{id:String(submitted.body.id)},body:{status:"Denied"}},denied);
    assert.equal(denied.statusCode,200);
    const secondInbox = res();
    await listApplications(secondRequest,secondInbox);
    assert.deepEqual(secondInbox.body.map(a=>a.id),[submitted.body.id]);
    assert.equal(secondInbox.body[0].status,"Denied");
    assert.equal(await prisma.lease.count({where:{propertyId}}),0);
    const removed = res();
    await removeFavoriteProperty(favorite, removed);
    assert.equal(removed.statusCode, 200);
    assert.deepEqual(removed.body.favorites, []);
  } finally {
    if (saleId) {
      await prisma.application.deleteMany({where:{propertyId:saleId}});
      await prisma.property.delete({where:{id:saleId}});
    }
    if(propertyId) {
      await prisma.moderationEvent.deleteMany({where:{propertyId}});
      await prisma.application.deleteMany({where:{propertyId}});
      await prisma.property.delete({where:{id:propertyId}});
    }
    if(locationId) await prisma.location.delete({where:{id:locationId}});
    await prisma.tenant.deleteMany({where:{cognitoId:{in:[prefix+"-tenant",prefix+"-second"]}}});
    await prisma.manager.deleteMany({where:{cognitoId:prefix+"-owner"}});
    await prisma.$disconnect();
  }
});
