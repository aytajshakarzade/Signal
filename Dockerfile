FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts && rm -rf node_modules/ffmpeg-static
COPY --chown=node:node . .
RUN mkdir -p data && chown node:node data
USER node
EXPOSE 3000
CMD ["node","src/server.mjs"]
