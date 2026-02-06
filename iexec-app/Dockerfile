FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY src ./src

ENV IEXEC_IN=/iexec_in
ENV IEXEC_OUT=/iexec_out

CMD ["node", "src/app.js"]
