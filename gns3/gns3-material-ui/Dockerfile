FROM node:24-alpine
WORKDIR /srv
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && mkdir /data && chown node:node /data
COPY local-workspace.mjs router.mjs home-lab.mjs ./
COPY *.html *.js *.css *.woff2 ./dist/
ENV GNS3_MATERIAL_HOME=/data
USER node
CMD ["node","local-workspace.mjs"]
