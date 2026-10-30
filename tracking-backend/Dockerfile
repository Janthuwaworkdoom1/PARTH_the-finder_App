FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    PORT=8082 \
    TCP_PORT=5000 \
    DATABASE_SSL_CA_PATH=/app/certs/supabase-ca.crt

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node . .

USER node
EXPOSE 8082 5000
CMD ["node", "server.js"]
