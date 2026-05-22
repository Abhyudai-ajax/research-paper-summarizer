# backend/Dockerfile
FROM node:20-alpine

WORKDIR /app

# Copy package manifests first (caches node_modules on rebuilds)
COPY package.json package-lock.json ./

# Install production dependencies – Docker’s own TLS stack avoids the SSL‑cipher problem
RUN npm install --production

# Copy the rest of the source code
COPY . .

EXPOSE 5000

CMD ["node", "server.js"]
