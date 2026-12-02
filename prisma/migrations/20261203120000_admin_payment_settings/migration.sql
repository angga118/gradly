CREATE TABLE "SiteConfig" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "paymentBankName" TEXT NOT NULL DEFAULT '',
    "paymentBankAccount" TEXT NOT NULL DEFAULT '',
    "paymentAccountHolder" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "SiteConfig_pkey" PRIMARY KEY ("id")
);