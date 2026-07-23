-- CreateEnum
CREATE TYPE "StatusBolao" AS ENUM ('RASCUNHO', 'ATIVO', 'ENCERRADO');

-- CreateEnum
CREATE TYPE "TipoFaixa" AS ENUM ('TODAS_DEZENAS', 'UMA_ABAIXO', 'MENOS_PONTOS', 'SEGUNDA_RODADA');

-- CreateTable
CREATE TABLE "Organizador" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Organizador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bolao" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "status" "StatusBolao" NOT NULL DEFAULT 'RASCUNHO',
    "slugPublico" TEXT NOT NULL,
    "universoMin" INTEGER NOT NULL DEFAULT 1,
    "universoMax" INTEGER NOT NULL DEFAULT 60,
    "dezenasPorCartela" INTEGER NOT NULL DEFAULT 10,
    "dezenasPorConcurso" INTEGER NOT NULL DEFAULT 6,
    "regulamentoTexto" TEXT NOT NULL DEFAULT '',
    "dataInicio" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dezenasSorteadas" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "organizadorId" TEXT NOT NULL,

    CONSTRAINT "Bolao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FaixaPremio" (
    "id" TEXT NOT NULL,
    "bolaoId" TEXT NOT NULL,
    "tipo" "TipoFaixa" NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "FaixaPremio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PontoDeVenda" (
    "id" TEXT NOT NULL,
    "organizadorId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,

    CONSTRAINT "PontoDeVenda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cartela" (
    "id" TEXT NOT NULL,
    "bolaoId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "pontoDeVendaId" TEXT,
    "dezenas" INTEGER[],
    "acertos" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cartela_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Concurso" (
    "id" TEXT NOT NULL,
    "bolaoId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "dezenasSorteadas" INTEGER[],
    "rodada" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Concurso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pagamento" (
    "id" TEXT NOT NULL,
    "cartelaId" TEXT NOT NULL,
    "rodada" INTEGER NOT NULL DEFAULT 1,
    "valor" DECIMAL(12,2) NOT NULL,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "obs" TEXT,

    CONSTRAINT "Pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organizador_email_key" ON "Organizador"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Bolao_slugPublico_key" ON "Bolao"("slugPublico");

-- CreateIndex
CREATE INDEX "Bolao_organizadorId_idx" ON "Bolao"("organizadorId");

-- CreateIndex
CREATE UNIQUE INDEX "FaixaPremio_bolaoId_tipo_key" ON "FaixaPremio"("bolaoId", "tipo");

-- CreateIndex
CREATE INDEX "PontoDeVenda_organizadorId_idx" ON "PontoDeVenda"("organizadorId");

-- CreateIndex
CREATE INDEX "Cartela_bolaoId_idx" ON "Cartela"("bolaoId");

-- CreateIndex
CREATE UNIQUE INDEX "Cartela_bolaoId_numero_key" ON "Cartela"("bolaoId", "numero");

-- CreateIndex
CREATE INDEX "Concurso_bolaoId_idx" ON "Concurso"("bolaoId");

-- CreateIndex
CREATE UNIQUE INDEX "Concurso_bolaoId_numero_key" ON "Concurso"("bolaoId", "numero");

-- CreateIndex
CREATE INDEX "Pagamento_cartelaId_idx" ON "Pagamento"("cartelaId");

-- AddForeignKey
ALTER TABLE "Bolao" ADD CONSTRAINT "Bolao_organizadorId_fkey" FOREIGN KEY ("organizadorId") REFERENCES "Organizador"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FaixaPremio" ADD CONSTRAINT "FaixaPremio_bolaoId_fkey" FOREIGN KEY ("bolaoId") REFERENCES "Bolao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PontoDeVenda" ADD CONSTRAINT "PontoDeVenda_organizadorId_fkey" FOREIGN KEY ("organizadorId") REFERENCES "Organizador"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cartela" ADD CONSTRAINT "Cartela_bolaoId_fkey" FOREIGN KEY ("bolaoId") REFERENCES "Bolao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cartela" ADD CONSTRAINT "Cartela_pontoDeVendaId_fkey" FOREIGN KEY ("pontoDeVendaId") REFERENCES "PontoDeVenda"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Concurso" ADD CONSTRAINT "Concurso_bolaoId_fkey" FOREIGN KEY ("bolaoId") REFERENCES "Bolao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_cartelaId_fkey" FOREIGN KEY ("cartelaId") REFERENCES "Cartela"("id") ON DELETE CASCADE ON UPDATE CASCADE;
