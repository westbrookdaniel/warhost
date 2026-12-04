FROM oven/bun:1.4.4-alpine
WORKDIR /app
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile --production
COPY shared ./shared
COPY server ./server
COPY client ./client
COPY tools/build.ts ./tools/build.ts
RUN bun run tools/build.ts --min
ENV PORT=8080
EXPOSE 8080
CMD ["bun", "run", "server/main.ts"]
