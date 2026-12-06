ALTER TABLE "Property"
    ALTER COLUMN "pricePerMonth" DROP NOT NULL,
    ADD COLUMN "salePrice" DOUBLE PRECISION,
    ADD CONSTRAINT "Property_offer_price_check" CHECK (
      ("salePrice" IS NULL AND "pricePerMonth" IS NOT NULL)
      OR ("salePrice" IS NOT NULL AND "salePrice" > 0 AND "salePrice" < 'Infinity'::float8
          AND "pricePerMonth" IS NULL AND "securityDeposit" = 0 AND "applicationFee" = 0)
    );
