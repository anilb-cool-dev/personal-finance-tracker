FROM node:20-alpine AS base
WORKDIR /app

# Install server deps
FROM base AS server-deps
COPY server/package*.json ./server/
RUN cd server && npm ci --omit=dev

# Build client
FROM base AS client-build
COPY client/package*.json ./client/
RUN cd client && npm ci
COPY client ./client
RUN cd client && npm run build

# Final image
FROM base AS runner
WORKDIR /app

COPY --from=server-deps /app/server/node_modules ./server/node_modules
COPY server ./server
COPY --from=client-build /app/client/dist ./client/dist

# Generate Prisma client
RUN cd server && npx prisma generate

EXPOSE 3001

CMD ["node", "server/src/index.js"]
