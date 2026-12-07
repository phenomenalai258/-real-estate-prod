import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { HttpError, positiveId, respondError, textField } from "../lib/http";

export async function adminOverview(req: Request, res: Response) {
  try {
    const before = req.query.before === undefined ? undefined : positiveId(req.query.before);
    const [owners, interested, applications, properties] = await Promise.all([
      prisma.manager.count(), prisma.tenant.count(), prisma.application.count(),
      prisma.property.findMany({
        where: before ? { id: { lt: before } } : {},
        orderBy: { id: "desc" }, take: 26,
        select: {
          id: true, name: true, salePrice: true, pricePerMonth: true, isPublished: true, isSuspended: true,
          manager: { select: { name: true } }, _count: { select: { applications: true } },
          moderationEvents: { orderBy: { id: "desc" }, take: 1, select: { reason: true, createdAt: true } },
        },
      }),
    ]);
    res.json({ owners, interested, applications, properties: properties.slice(0, 25),
      next: properties.length > 25 ? properties[24].id : null });
  } catch (error) { respondError(res, error); }
}

export async function moderateProperty(req: Request, res: Response) {
  try {
    const id = positiveId(req.params.id);
    const suspended = req.body?.suspended;
    if (typeof suspended !== "boolean") throw new HttpError(400, "Escolha suspender ou levantar a suspensão.");
    const reason = textField(req.body.reason, "Motivo", 500);
    const actorId = req.user!.id;
    await prisma.$transaction(async tx => {
      const changed = await tx.property.updateMany({ where: { id, isSuspended: !suspended }, data: { isSuspended: suspended } });
      if (changed.count) {
        await tx.moderationEvent.create({ data: { propertyId: id, actorId, suspended, reason } });
      } else if (!(await tx.property.findUnique({ where: { id }, select: { id: true } }))) {
        throw new HttpError(404, "Anúncio não encontrado.");
      }
    });
    res.json({ id, suspended });
  } catch (error) { respondError(res, error); }
}
