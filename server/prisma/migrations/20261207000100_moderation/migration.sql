ALTER TABLE "Property" ADD COLUMN "isSuspended" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "ModerationEvent" (
    "id" SERIAL PRIMARY KEY,
    "propertyId" INTEGER NOT NULL REFERENCES "Property"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "actorId" TEXT NOT NULL,
    "suspended" BOOLEAN NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ModerationEvent_propertyId_id_idx" ON "ModerationEvent"("propertyId", "id");
