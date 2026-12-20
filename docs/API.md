# API 文档

统一响应：`{ "ok": true, "data": {} }` / `{ "ok": false, "error": "错误说明" }`。认证使用 HttpOnly Cookie `shuhui_session`（有效期 7 天）。

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/api/health` | 公开 | 健康检查 |
| GET | `/api/meta` | 公开 | 站点配置、分类、成色、体验账号 |
| GET | `/api/stats` | 公开 | 在售教材、求购、自提点、完成交易等统计 |
| POST | `/api/auth/register` | 公开 | 注册学生账号并登录 |
| POST | `/api/auth/login` | 公开 | 登录 |
| POST | `/api/auth/logout` | 登录 | 退出 |
| GET | `/api/auth/me` | 可选 | 当前登录用户 |
| GET | `/api/pickup-points` | 公开 | 启用的校内自提点 |
| GET | `/api/listings?q=&category=&condition=&pickupPointId=&sort=` | 公开 | 在售教材筛选与搜索 |
| GET | `/api/listings/:id` | 可选 | 教材详情（登录后含自己的预定信息） |
| POST | `/api/listings` | 学生 | 发布旧书 |
| POST | `/api/listings/:id/status` | 卖家 | `{ action: "off" \| "open" }` 下架 / 重新上架 |
| GET | `/api/wants` | 可选 | 求购墙 |
| POST | `/api/wants` | 学生 | 发布求购 |
| POST | `/api/wants/:id/close` | 发布者 | 关闭求购 |
| GET | `/api/me` | 登录 | 我买到的 / 我卖出的 / 我发布的 / 我的求购 |
| POST | `/api/reservations` | 学生 | 预定教材 `{ listingId, pickupPointId, note }` |
| POST | `/api/reservations/:id/confirm` | 卖家 | 确认预定（之后双方联系方式可见） |
| POST | `/api/reservations/:id/cancel` | 买卖双方 | 取消 / 婉拒预定，教材恢复在售 |
| POST | `/api/reservations/:id/complete` | 买卖双方 | 确认完成交易，教材标记已售出 |
| GET | `/api/operator/overview` | 运营 | 运营概览：数量、成交额、热门课程、分类在售、最新预定 |
| GET | `/api/operator/listings` | 运营 | 全部教材列表 |
| POST | `/api/operator/listings/:id/status` | 运营 | `{ action: "off" \| "restore" }` 下架 / 恢复 |
| GET | `/api/operator/pickup-points` | 运营 | 自提点列表（含关联教材数） |
| POST | `/api/operator/pickup-points` | 运营 | 新增自提点 |
| POST | `/api/operator/pickup-points/:id/toggle` | 运营 | 启用 / 停用自提点 |
| GET | `/api/operator/reservations` | 运营 | 全部预定记录 |

## 主要约束

- 学生只能操作自己的教材、求购与预定；运营接口仅运营账号可用。
- 教材只有在 `available` 时可被预定与下架；`reserved` 时不能预定；`sold` 后不可再预定。
- 不能预定自己发布的教材；发布与求购含“盗版、复印版、代写代考”等词会被拒绝。
- 联系方式仅在预定状态为 `confirmed` / `completed` 时返回给买卖双方。
- 金额单位为分（整数）；单次请求体上限 120kb。
