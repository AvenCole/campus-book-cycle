# 依赖与环境说明（DEPENDENCIES）

## 运行环境

- Node.js 26.13.1（最低 Node.js ≥ 22.5，纯 JS 依赖，无原生编译模块）
- npm 12.2.2
- Windows 11 验证通过；Linux / macOS 同样适用

## 后端依赖

| 依赖 | 版本 | 用途 |
|---|---|---|
| express | ^5.3.0 | 本机 HTTP API 与前端静态资源服务 |
| node:crypto | 内置 | scrypt 密码哈希、会话令牌哈希 |

线上版运行于 Cloudflare Workers + Durable Object（`worker/index.js`），状态保存在 DO 存储。

## 前端依赖（apps/web）

| 依赖 | 版本 | 用途 |
|---|---|---|
| vue | ^3.5.47 | 前端框架 |
| vue-router | ^5.6.1 | 哈希路由与登录 / 角色守卫 |
| @lucide/vue | ^1.89.0 | 图标 |
| vite | ^8.4.2 | 开发服务器与构建 |
| typescript | ^6 | 类型检查 |
| vue-tsc | ^3.4.1 | 单文件组件类型检查 |
| tailwindcss | ^4.3.5 | 样式工具 |
| @tailwindcss/vite | ^4.3.5 | Tailwind Vite 插件 |
| @vitejs/plugin-vue | ^6.1.1 | Vue 插件 |

## 数据初始化

- 初始数据在 `server/seed-data.js`：3 个自提点、15 本教材（12 在售 / 1 已预定 / 1 已售出 / 1 已下架）、4 条求购、2 条预定记录。
- 本机首次启动创建 `data/store.json`；`npm run seed` 可重置为初始数据。
- 数据结构见 `docs/data-model.md`，接口说明见 `docs/API.md`。

## 启动顺序

```bash
npm install
npm run seed
npm run build
npm start        # http://127.0.0.1:3011
```

测试与构建：`npm test`、`npm run build`。

## 常见故障

| 现象 | 处理 |
|---|---|
| 端口 3011 被占用 | 设置 `PORT` 环境变量后启动 |
| 前端页面旧内容 | 重新执行 `npm run build` 再 `npm start` |
| 想重置试点数据 | 执行 `npm run seed` 重写 `data/store.json` |
| 线上重新部署 | `npx wrangler login` 后执行 `npx wrangler deploy`（配置见 `wrangler.jsonc`） |

## 第三方许可

图标来自 `@lucide/vue`（ISC License）；样式工具来自 Tailwind CSS（MIT）。本项目源码为校园创业实践项目代码，供学习、展示与试点使用。
