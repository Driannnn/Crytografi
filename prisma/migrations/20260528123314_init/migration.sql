-- CreateTable
CREATE TABLE "crypto_history" (
    "id" TEXT NOT NULL,
    "plainText" TEXT NOT NULL,
    "encryptedText" TEXT NOT NULL,
    "algorithm" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "key" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crypto_history_pkey" PRIMARY KEY ("id")
);
