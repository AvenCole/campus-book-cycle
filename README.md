# 书回 · 校园教材与课程资料循环平台

> 按课程、任课老师和版次找教材，让学长学姐的旧书和笔记传到下一届。

书回是面向高校学生的校内教材循环平台。学生按教材名、课程或任课老师查找在售旧书，查看成色、是否带课堂笔记、原价与售价、校内自提点；线上一键预定，卖家确认后双方可见联系方式，到宿舍楼下或图书馆自提点当面交易。运营同学在后台管理教材上架、自提点、求购墙与预定记录。

- **在线访问**：<https://bookcycle.alexai.work/>
- **源码仓库**：<https://github.com/AvenCole/campus-book-cycle>
- **Release 下载**：<https://github.com/AvenCole/campus-book-cycle/releases/latest>

![主界面](docs/screenshots/online-home.png)

## 是什么

- **找教材**：按分类、成色、自提点筛选，支持按教材名 / 课程 / 任课老师搜索；按最新发布或价格排序。
- **教材详情与预定**：展示课程、老师、版次、成色、带笔记标签、原价与售价、自提点；登录后选择自提点并留言预定，卖家确认后显示双方联系方式。
- **发布**：学生可发布旧书（含是否带笔记、自提点）或发布求购；运营端可下架违规教材、恢复上架。
- **我的书单**：我买到的、我卖出的、我发布的、我的求购；支持确认预定、婉拒、取消预定、确认已收到 / 已交付、下架 / 重新上架、关闭求购。
- **需求墙与自提点**：首页右侧展示求购墙与校内自提点；运营端可新增 / 启用 / 停用自提点。
- **运营台**：在售教材、待确认预定、已完成交易、求购中、自提点、累计成交额；热门课程、分类在售、最新预定、书籍管理与预定记录。

## 给谁用

- 每学期开学想按课程买对应版本教材、又想省一点教材费的在校学生；
- 期末或毕业搬宿舍时想处理旧书、希望笔记能传给下一届的学长学姐；
- 负责校内教材循环活动、自提点值守与内容审核的学生团队。

## 怎么用

在线体验：打开 <https://bookcycle.alexai.work/>，无需登录即可浏览在售教材；点击「登录 / 注册」，在体验账号区点击「一键填入学生账号」或「一键填入运营账号」后登录。学生账号可体验浏览、搜索、预定、取消、发布旧书与求购、在「我的书单」处理预定；运营账号可进入「运营台」管理教材、自提点与查看预定记录。

本机运行（Node.js ≥ 22.5、npm）：

```bash
npm install
npm run seed      # 初始化 data/store.json（3 个自提点、15 本教材、4 条求购、2 条预定记录）
npm run build
npm start         # http://127.0.0.1:3011
```

开发模式：`npm run dev`；测试：`npm test`（8 组接口集成测试）。

## 体验账号

登录页「体验账号」可一键填入，两个账号共用体验密码（见登录页）。

| 角色 | 用户名 | 说明 |
|---|---|---|
| 学生 | `linyue` | 浏览、搜索、发布旧书 / 求购、预定、我的书单 |
| 运营 | `suhe` | 运营概览、教材管理、自提点管理、预定记录 |

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3.5 + Vue Router 5 + Vite 8 + TypeScript 6 + Tailwind CSS 4 + `@lucide/vue` |
| 后端（本机） | Node.js + Express 5（统一 API 处理器 `server/api.js`） |
| 后端（线上） | Cloudflare Workers + Durable Object（`BookState`，`worker/index.js`） |
| 数据 | 初始数据在 `server/seed-data.js`；本机 `data/store.json`，线上 Durable Object 存储 |
| 测试 | Node.js 内置测试运行器，8 组接口集成测试 |
| 部署 | `wrangler deploy`，自定义域名 `bookcycle.alexai.work` |

## 目录结构

```text
campus-book-cycle/
├── server/             # API 处理器、业务规则、初始数据、Auth 与错误
├── worker/index.js     # Cloudflare Worker + Durable Object 入口
├── apps/web/           # Vue 3 前端（首页、详情、发布、我的书单、登录、运营台）
├── tests/api.test.js   # 8 组接口集成测试
├── docs/               # 截图、API、数据模型
├── wrangler.jsonc
└── package.json
```

## 业务规则

- 教材状态：在售 `available` → 已预定 `reserved` → 已售出 `sold`；卖家或运营可下架为 `off` 并恢复。
- 预定状态：待卖家确认 `pending` → 待自提 `confirmed` → 已完成 `completed`；待确认或待自提阶段双方可取消，取消后教材自动恢复在售。
- 联系方式只在卖家确认后对买卖双方可见；未确认前只显示昵称。
- 发布与求购会校验敏感词（盗版、复印版、代写代考等）；金额均以整数分保存。
- 不接真实支付与快递：交易在校内自提点当面完成。

## 去哪下载

- Release 附件直链：<https://github.com/AvenCole/campus-book-cycle/releases/download/v1.0.0/campus-book-cycle-v1.0.0-source.zip>
- Release 页面：<https://github.com/AvenCole/campus-book-cycle/releases/tag/v1.0.0>

## 已知限制

- 当前为校内试点版本：不接真实支付与在线聊天，交易在校内自提点当面完成；后续可接入校园卡 / 微信支付与更多自提点。
- 线上数据持久化在 Durable Object 存储中；正式运营前需迁移到正式数据库并配置定期备份。
- 不收集学号、身份证等敏感信息；体验账号姓名与联系方式均为化名。

## 许可

校园创业实践项目，仅用于学习、展示与试点。
