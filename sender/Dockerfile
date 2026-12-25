FROM node:22-alpine
WORKDIR /app
COPY build/sender.mjs ./sender.mjs
# 신호를 직접 받아 깔끔하게 꺼지도록 node를 바로 실행한다
CMD ["node", "sender.mjs"]
