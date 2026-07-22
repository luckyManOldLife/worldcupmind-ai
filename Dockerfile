FROM node:22-alpine

LABEL org.opencontainers.image.title="WorldCupMind AI" \
      org.opencontainers.image.description="Self-hosted World Cup research and prediction Q&A" \
      org.opencontainers.image.licenses="Apache-2.0" \
      org.opencontainers.image.source="https://github.com/luckyManOldLife/worldcupmind-ai"

WORKDIR /app
COPY --chown=node:node . .
RUN mkdir -p /app/data && chown node:node /app/data

ENV NODE_ENV=production \
    PORT=8080 \
    BIND_ADDRESS=0.0.0.0

USER node
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/health').then((response)=>{if(!response.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
