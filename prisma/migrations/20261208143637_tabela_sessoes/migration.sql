-- CreateTable
CREATE TABLE "sessoes" (
    "sid" VARCHAR NOT NULL,
    "sess" JSON NOT NULL,
    "expire" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "sessoes_pkey" PRIMARY KEY ("sid")
);

-- CreateIndex
CREATE INDEX "sessoes_expire_idx" ON "sessoes"("expire");
