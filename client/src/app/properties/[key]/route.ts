import {GetObjectCommand,S3Client} from "@aws-sdk/client-s3";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, {params}: {params:Promise<{key:string}>}) {
  const {key} = await params;
  if (process.env.NEXT_PUBLIC_SIGNED_PILOT !== "true" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(key)) return new Response(null,{status:404});
  const region = process.env.NEXT_PUBLIC_AWS_COGNITO_USER_POOL_ID?.split("_")[0];
  try {
    const object = await new S3Client({region}).send(new GetObjectCommand({Bucket:process.env.NEXT_PUBLIC_PILOT_PHOTOS_BUCKET,Key:"properties/"+key}));
    if (!object.Body || !["image/jpeg","image/png","image/webp"].includes(object.ContentType ?? "")) return new Response(null,{status:404});
    return new Response(object.Body.transformToWebStream(),{headers:{"content-type":object.ContentType!, "cache-control":"private, no-store","x-content-type-options":"nosniff"}});
  } catch { return new Response(null,{status:404}); }
}
