FROM node:24-alpine

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 8000 9229

CMD npx nodemon -L --inspect=0.0.0.0:9229 src/index.js -h "$SERVER_HOST" -p "$SERVER_PORT" -c "$CACHE_DIR"