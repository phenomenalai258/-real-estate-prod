import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

// Touch the columns used by public search even when there are no listings.
export async function readiness(_req: Request, res: Response) {
  res.set("Cache-Control", "no-store");
  try {
    await prisma.$queryRaw`SELECT postgis_lib_version(), "isPublished", "isSuspended", "salePrice"
      FROM "Property" LIMIT 1`;
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  }
}
