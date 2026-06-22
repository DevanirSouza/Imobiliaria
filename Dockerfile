# Estágio 1: Dependências e compilação do CSS
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci

COPY . .

# Cria um arquivo input.css vazio se não existir para o build:css funcionar
RUN mkdir -p public/css && touch public/css/input.css

RUN npm run build:css

# Estágio 2: Ambiente de Produção otimizado
FROM node:20-alpine

ENV NODE_ENV=production
WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci --only=production

# Copia os arquivos da aplicação
COPY --from=builder /usr/src/app/public/css/app.css ./public/css/app.css
COPY . .

# Garante permissões adequadas para o banco SQLite e uploads de imagens
RUN mkdir -p database public/uploads && chown -R node:node /usr/src/app

# Usuário não-root por segurança
USER node

EXPOSE 3000

CMD ["npm", "run", "start"]
