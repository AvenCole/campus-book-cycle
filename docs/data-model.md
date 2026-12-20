# 数据模型与业务规则

状态以单个 JSON 对象保存：本机 `data/store.json`，线上 Durable Object 存储 key `state`。

## 结构

### users
`{ id, username, displayName, role: "student" | "operator", contact, passwordHash, createdAt }`

- 密码使用 scrypt + 随机盐（Worker 环境加盐 SHA-256）。
- `contact` 为卖家 / 买家预留的微信或手机号，仅在预定确认后对交易双方可见。

### pickupPoints
`{ id, name, location, hours, note, active }`

初始 3 个：图书馆东门自提架（08:00-21:30）、1号宿舍楼大厅书架（全天）、学生活动中心服务台（09:00-20:00）。

### listings（教材）
`{ id, title, courseName, teacher, edition, category, condition, priceCents, originalPriceCents, hasNotes, note, pickupPointId, sellerId, status, createdAt }`

- `category`：公共课 / 专业课 / 考研 / 四六级 / 学习资料
- `condition`：全新 / 九成新 / 八成新 / 七成新
- `status`：`available`（在售）→ `reserved`（已预定）→ `sold`（已售出）；`off`（已下架，可恢复）
- 初始 15 本：12 在售、1 已预定、1 已售出、1 已下架

### wants（求购）
`{ id, userId, title, courseName, teacher, edition, maxPriceCents, note, status: "open" | "closed", createdAt }`

初始 4 条（3 条求购中、1 条已关闭）。

### reservations（预定）
`{ id, listingId, buyerId, sellerId, pickupPointId, priceCents, note, status, createdAt, confirmedAt, completedAt, cancelledAt, cancelledBy }`

状态机：

```text
pending（待卖家确认）──卖家确认──▶ confirmed（待自提）──确认完成──▶ completed（已完成）
        │                                   │
        └──买家取消 / 卖家婉拒──▶ cancelled ◀──买卖双方取消──┘
```

- 创建预定：教材 `available → reserved`，预定进入 `pending`
- 取消 / 婉拒：预定 `cancelled`，教材 `reserved → available`
- 确认完成：预定 `completed`，教材 `reserved → sold`
- 联系方式：仅 `confirmed` / `completed` 返回双方的 `contact`

### nextIds
各集合自增计数器：`user`、`pickupPoint`、`listing`、`want`、`reservation`。

## 统计口径

- **在售教材**：`status = available` 的教材数
- **待确认预定**：`status = pending` 的预定数
- **已完成交易**：`status = completed` 的预定数
- **累计成交额**：所有已完成预定的 `priceCents` 之和
- **热门课程**：按求购数 + 教材数降序取前 6

## 初始规模

| 项目 | 数量 |
|---|---|
| 账号 | 4（1 运营 + 3 学生） |
| 自提点 | 3 |
| 教材 | 15（12 在售 / 1 已预定 / 1 已售出 / 1 已下架） |
| 求购 | 4（3 求购中 / 1 已关闭） |
| 预定记录 | 2（1 待确认 / 1 已完成） |
