FROM node:26.15-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS workspace

WORKDIR /app

COPY --exclude=data . .
# Node no longer ships Corepack, so npm installs the pnpm that package.json pins.
RUN npm install --global "$(node -p "require('./package.json').packageManager")"

ARG VITE_CDN_PATH=/media
ENV VITE_CDN_PATH=$VITE_CDN_PATH

RUN pnpm install --frozen-lockfile

FROM workspace AS portable
RUN apk upgrade --no-cache && apk add --no-cache nginx && rm -r /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx && mkdir -p /usr/share/nginx/html && chown node /usr/share/nginx/html /app/apps/travel-map
COPY docker/security-headers.conf /etc/nginx/security-headers.conf
COPY docker/nginx.conf /etc/nginx/http.d/default.conf
COPY docker/portable.conf /etc/nginx/nginx.conf
USER node
WORKDIR /app/apps/travel-map
EXPOSE 8080
CMD ["sh", "-ec", "./node_modules/.bin/vite build --outDir /usr/share/nginx/html --emptyOutDir && exec nginx -e stderr -g 'daemon off;'"]

FROM workspace AS builder
COPY data ./data
RUN pnpm build

FROM nginxinc/nginx-unprivileged:1.31.7-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e

# The pinned image keeps the libraries it was built with; take their fixes.
USER root
RUN apk upgrade --no-cache
USER nginx

COPY --from=builder /app/apps/travel-map/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/security-headers.conf /etc/nginx/security-headers.conf
