# Responsável: Igor
# Imagem do Acessa+: Node 22 + Chrome do Puppeteer + projeto.
FROM node:22-slim

ENV NODE_ENV=production \
    PUPPETEER_CACHE_DIR=/app/.cache/puppeteer

WORKDIR /app

# 1. Dependências primeiro (o Docker reaproveita esta etapa se o package.json não mudou)
COPY package.json package-lock.json ./
RUN npm ci --include=dev

# 2. Chrome + bibliotecas do sistema que ele precisa + fontes para os prints
RUN npx puppeteer browsers install chrome --install-deps \
 && apt-get update && apt-get install -y --no-install-recommends fonts-liberation \
 && rm -rf /var/lib/apt/lists/*

# 3. O código do projeto
COPY . .

# 4. Gera o cliente do Prisma (o endereço é falso: aqui só gera código, não conecta)
RUN DATABASE_URL="postgresql://x:x@localhost:5432/x" npx prisma generate

EXPOSE 3000

# Ao iniciar: aplica as migrações pendentes no banco e sobe o servidor
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]