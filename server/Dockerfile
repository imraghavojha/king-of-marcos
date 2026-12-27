# Build the game first (node tools/pack/build.mjs), then from the project folder:
#   docker build -f server/Dockerfile -t king-of-marcos .
#   docker run -d --restart unless-stopped --name marcos -p 8080:8080 king-of-marcos
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY tsconfig.json ./
COPY src src
COPY content content
COPY server server
COPY assets/built/city assets/built/city
# Three files from other folders that the simulation reads itself: the parked cars, the trunks of the trees, and the pool of the club in Arba.
COPY assets/built/vehicles/parked.json assets/built/vehicles/parked.json
COPY assets/built/vegetation/trunks.bin assets/built/vegetation/trunks.bin
COPY tools/city/heroes/arba-club/fixtures.json tools/city/heroes/arba-club/fixtures.json
COPY dist dist
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + '/healthz').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "--disable-warning=ExperimentalWarning", "server/main.ts"]
