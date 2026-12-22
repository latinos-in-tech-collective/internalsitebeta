FROM node:22-slim
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY *.html *.js *.svg *.png ./
RUN mkdir /data && chown node:node /data
USER node
ENV LITC_DB=/data/workspace.db PORT=3000
EXPOSE 3000
CMD ["npm", "start"]
