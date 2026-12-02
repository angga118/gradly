ALTER TABLE "Package" DROP COLUMN "subsidyPrice";
UPDATE "Package" SET "subsidyEnabled" = false WHERE "price" > 250000;
ALTER TABLE "Package" ADD COLUMN "duration" TEXT NOT NULL DEFAULT '';
