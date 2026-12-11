FROM node:24-alpine

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3000 9229

CMD npx nodemon -L --inspect=0.0.0.0:9229 src/index.js --host "$SERVER_HOST" --port "$SERVER_PORT" --cache "$CACHE_DIR"