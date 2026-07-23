# ============ Stage 1: Builder ============
FROM node:20-slim AS builder

# better-sqlite3 预编译包不可用时需要编译，安装构建工具
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

RUN npm install -g pnpm@9

WORKDIR /app

# 先复制依赖描述文件，利用 Docker 层缓存加速重复构建
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

# 复制源码
COPY . .

# 构建 Next.js 生产版本
RUN pnpm next build

# 打包自定义服务器（CJS 格式，目标 node20）
RUN pnpm tsup src/server.ts \
  --format cjs \
  --platform node \
  --target node20 \
  --outDir dist \
  --no-splitting \
  --no-minify

# ============ Stage 2: Runner ============
FROM node:20-slim AS runner

RUN npm install -g pnpm@9

WORKDIR /app

# 仅安装生产依赖（排除 devDependencies）
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --prod --frozen-lockfile && \
    pnpm store prune

# 从 builder 复制构建产物
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./
COPY --from=builder /app/tsconfig.json ./

# 创建数据目录（SQLite 数据库 + 用户上传头像）
# 运行时通过 volume 挂载持久化
RUN mkdir -p data

EXPOSE 5100

CMD ["node", "dist/server.js"]
