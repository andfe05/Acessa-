# Responsável: Igor
# Imagem do Acessa+: Node 22 + Chrome do Puppeteer + projeto.
FROM node:22-slim

ENV NODE_ENV=production \
    PUPPETEER_CACHE_DIR=/app/.cache/puppeteer

WORKDIR /app

# 1. Programas do sistema: unzip (o Puppeteer usa para descompactar o Chrome), certificados e
#    fontes para os prints. Vem antes do npm ci porque a instalação do Puppeteer já baixa o Chrome.
RUN apt-get update \
 && apt-get install -y --no-install-recommends unzip ca-certificates fonts-liberation \
 && rm -rf /var/lib/apt/lists/*

# 2. Dependências (o Docker reaproveita esta etapa se o package.json não mudou)
COPY package.json package-lock.json ./
RUN npm ci --include=dev

# 3. Bibliotecas do sistema que o Chrome precisa. O --install-deps usa o apt-get, e a imagem
#    slim vem sem a lista de pacotes: por isso o apt-get update antes.
RUN apt-get update \
 && npx puppeteer browsers install chrome --install-deps \
 && rm -rf /var/lib/apt/lists/*

# 4. O código do projeto
COPY . .

# 5. Gera o cliente do Prisma (o endereço é falso: aqui só gera código, não conecta)
RUN DATABASE_URL="postgresql://x:x@localhost:5432/x" npx prisma generate

EXPOSE 3000

# Ao iniciar: aplica as migrações pendentes no banco e sobe o servidor
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
