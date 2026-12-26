FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY app.js app.test.js ./

ENV DATA_DIR=/data
ENV PORT=5000

RUN mkdir -p /data

EXPOSE 5000

CMD ["npm", "start"]