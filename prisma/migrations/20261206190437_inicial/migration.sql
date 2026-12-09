-- CreateEnum
CREATE TYPE "Origem" AS ENUM ('url', 'html');

-- CreateEnum
CREATE TYPE "StatusAnalise" AS ENUM ('processando', 'concluida', 'erro');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT,
    "googleId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Site" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "nome" TEXT,
    "tipo" TEXT,
    "usuarioId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Site_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Analise" (
    "id" TEXT NOT NULL,
    "origem" "Origem" NOT NULL,
    "url" TEXT,
    "status" "StatusAnalise" NOT NULL DEFAULT 'processando',
    "mensagem" TEXT,
    "duracaoMs" INTEGER,
    "notaGeral" INTEGER,
    "resultado" JSONB,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "siteId" TEXT,
    "usuarioId" TEXT,

    CONSTRAINT "Analise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Correcao" (
    "id" TEXT NOT NULL,
    "analiseId" TEXT NOT NULL,
    "problemaId" TEXT NOT NULL,
    "ocorrenciaId" TEXT NOT NULL,
    "codigoAntes" TEXT NOT NULL,
    "codigoDepois" TEXT NOT NULL,
    "explicacao" TEXT NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Correcao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_googleId_key" ON "Usuario"("googleId");

-- CreateIndex
CREATE UNIQUE INDEX "Site_usuarioId_url_key" ON "Site"("usuarioId", "url");

-- CreateIndex
CREATE INDEX "Analise_siteId_criadaEm_idx" ON "Analise"("siteId", "criadaEm");

-- CreateIndex
CREATE UNIQUE INDEX "Correcao_analiseId_problemaId_ocorrenciaId_key" ON "Correcao"("analiseId", "problemaId", "ocorrenciaId");

-- AddForeignKey
ALTER TABLE "Site" ADD CONSTRAINT "Site_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Analise" ADD CONSTRAINT "Analise_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Analise" ADD CONSTRAINT "Analise_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Correcao" ADD CONSTRAINT "Correcao_analiseId_fkey" FOREIGN KEY ("analiseId") REFERENCES "Analise"("id") ON DELETE CASCADE ON UPDATE CASCADE;
