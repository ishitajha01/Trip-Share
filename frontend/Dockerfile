FROM node:22-bookworm-slim

WORKDIR /app
ENV EXPO_NO_TELEMETRY=1
COPY package.json package-lock.json ./
COPY scripts ./scripts
RUN npm ci
COPY . .
EXPOSE 8081
CMD ["npx", "expo", "start", "--dev-client", "--host", "lan", "--port", "8081"]
