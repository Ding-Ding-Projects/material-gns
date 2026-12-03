FROM node:24-alpine
WORKDIR /srv
COPY local-workspace.mjs .
COPY *.html *.js *.css ./dist/
USER node
CMD ["node","local-workspace.mjs"]
