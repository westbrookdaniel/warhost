FROM oven/bun:1.3-alpine
WORKDIR /app
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile --production || bun install --production
COPY shared ./shared
COPY server ./server
COPY client ./client
COPY tools/build.ts ./tools/build.ts
RUN bun run tools/build.ts --min
ENV PORT=8080
EXPOSE 8080
CMD ["bun", "run", "server/main.ts"]
