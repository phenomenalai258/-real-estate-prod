import { NextRequest } from "next/server";
import { defaultProvider } from "@aws-sdk/credential-provider-node";
import { Sha256 } from "@aws-crypto/sha256-js";
import { SignatureV4 } from "@smithy/signature-v4";

export const dynamic = "force-dynamic";
const regions = process.env.NEXT_PUBLIC_AWS_COGNITO_USER_POOL_ID?.split("_")[0];
const roots = new Set(["ready","properties","applications","leases","managers","tenants","admin"]);

async function forward(req: NextRequest, context: {params: Promise<{parts:string[]}>}) {
  if (process.env.NEXT_PUBLIC_SIGNED_PILOT !== "true") return new Response(null,{status:404});
  const {parts} = await context.params;
  if (!roots.has(parts[0]) || !parts.every(part => /^[A-Za-z0-9_-]+$/.test(part))) return new Response(null,{status:404});
  if (req.method !== "GET" && req.headers.get("origin") !== process.env.NEXT_PUBLIC_IMAGE_BASE_URL) return new Response(null,{status:403});
  try {
    const endpoint = new URL(process.env.NEXT_PUBLIC_API_BASE_URL!);
    const path = "/" + parts.join("/");
    const target = new URL(path,endpoint);
    target.search = req.nextUrl.search;
    const query: Record<string,string[]> = Object.create(null);
    target.searchParams.forEach((value,key) => { (query[key] ??= []).push(value); });
    const headers: Record<string,string> = {host:target.host};
    const session = req.headers.get("x-socasas-session");
    if (session) headers["x-socasas-session"] = session;
    const mode = req.headers.get("x-socasas-mode");
    if (mode) headers["x-socasas-mode"] = mode;
    const contentType = req.headers.get("content-type");
    if (contentType) headers["content-type"] = contentType;
    const body = req.method === "GET" ? undefined : new Uint8Array(await req.arrayBuffer());
    const signer = new SignatureV4({credentials:defaultProvider(),region:regions!,service:"execute-api",sha256:Sha256});
    const signed = await signer.sign({method:req.method,protocol:"https:",hostname:target.hostname,path,query,headers,body});
    const upstream = await fetch(target,{method:req.method,headers:signed.headers,body,cache:"no-store",redirect:"error"});
    const responseHeaders = new Headers({"cache-control":"private, no-store","content-type":upstream.headers.get("content-type") || "application/json"});
    const retry = upstream.headers.get("retry-after");
    if (retry) responseHeaders.set("retry-after",retry);
    return new Response(upstream.body,{status:upstream.status,headers:responseHeaders});
  } catch {
    return Response.json({message:"Serviço temporariamente indisponível."},{status:503});
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
