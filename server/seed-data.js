import { hashPassword } from "./auth.js";
import { CATEGORIES, CONDITIONS } from "./constants.js";

const ago = (now, minutes) => new Date(now - minutes * 60000).toISOString();

export function buildSeedState() {
  const now = Date.now();
  const seedHash = (() => {
    const prev = globalThis.__SUYE_SEEDING__;
    globalThis.__SUYE_SEEDING__ = true;
    try { return hashPassword("book2026"); } finally { globalThis.__SUYE_SEEDING__ = prev; }
  })();

  const users = [
    { id: 1, username: "suhe", displayName: "苏禾", role: "operator", contact: "学生事务中心 苏老师", createdAt: ago(now, 60 * 24 * 30) },
    { id: 2, username: "linyue", displayName: "林悦", role: "student", contact: "微信 linyue_2005", createdAt: ago(now, 60 * 24 * 20) },
    { id: 3, username: "chenhao", displayName: "陈昊", role: "student", contact: "微信 chenhao_2004", createdAt: ago(now, 60 * 24 * 18) },
    { id: 4, username: "xiamu", displayName: "夏木", role: "student", contact: "微信 xiamu_2005", createdAt: ago(now, 60 * 24 * 15) },
  ].map((u) => ({ ...u, passwordHash: seedHash }));

  const pickupPoints = [
    { id: 1, name: "图书馆东门自提架", location: "图书馆东门一层", hours: "08:00-21:30", note: "靠近还书处", active: true },
    { id: 2, name: "1号宿舍楼大厅书架", location: "1号宿舍楼一层大厅", hours: "全天", note: "宿管阿姨代看", active: true },
    { id: 3, name: "学生活动中心服务台", location: "学生活动中心一层", hours: "09:00-20:00", note: "社团活动期间有人值守", active: true },
  ];

  const rawListings = [
    [1, "高等数学（第七版）上册", "高等数学", "同济大学数学系", "第七版", "公共课", "九成新", 1800, 4780, true, "重点章节有铅笔批注，附课后题答案", 1, 2, "available", 60 * 24 * 5],
    [2, "大学英语综合教程 2", "大学英语", "李荫华", "第三版", "公共课", "八成新", 1500, 5800, true, "Unit 1-6 有词汇笔记", 2, 3, "available", 60 * 24 * 4],
    [3, "西方经济学（微观部分）", "西方经济学", "高鸿业", "第八版", "专业课", "九成新", 2600, 5900, true, "附课堂考点整理", 1, 2, "available", 60 * 24 * 4],
    [4, "金融学", "金融学", "黄达", "第五版", "专业课", "八成新", 3000, 6800, false, "封面有轻微折痕，内页干净", 2, 4, "available", 60 * 24 * 3],
    [5, "会计学原理", "会计学原理", "徐晔", "第六版", "专业课", "九成新", 2200, 4990, true, "分录练习有部分答案", 1, 3, "reserved", 60 * 24 * 3],
    [6, "线性代数", "线性代数", "同济大学数学系", "第六版", "公共课", "全新", 2000, 2980, false, "买重了一本，未拆封", 2, 4, "available", 60 * 24 * 2],
    [7, "概率论与数理统计", "概率论与数理统计", "盛骤", "第四版", "公共课", "八成新", 1600, 3900, false, "有少量公式笔记", 1, 2, "available", 60 * 24 * 2],
    [8, "管理学", "管理学", "周三多", "第五版", "专业课", "八成新", 2000, 4500, false, "书角有磨损，不影响阅读", 3, 3, "available", 60 * 24 * 2],
    [9, "国际金融", "国际金融", "陈雨露", "第五版", "专业课", "九成新", 2400, 5500, true, "附汇率计算例题笔记", 1, 4, "available", 60 * 24 * 1],
    [10, "考研英语词汇乱序版", "考研英语", "新东方", "2025 版", "考研", "九成新", 2500, 4980, true, "按单元标注熟词僻义", 2, 2, "available", 60 * 24 * 1],
    [11, "大学英语四级真题 2025", "大学英语四级", "星火英语", "2025 版", "四六级", "八成新", 1200, 3980, true, "听力题已做，阅读空着", 3, 3, "available", 60 * 12],
    [12, "计算机二级 MS Office 题库", "计算机二级", "未来教育", "2026 版", "学习资料", "全新", 1800, 4500, false, "题库未激活，全新", 2, 4, "available", 60 * 8],
    [13, "货币银行学", "货币银行学", "戴国强", "第五版", "专业课", "八成新", 1900, 4800, false, "内页整洁", 1, 2, "available", 60 * 6],
    [14, "马克思主义基本原理", "马克思主义基本原理", "本书编写组", "2023 版", "公共课", "全新", 1000, 2300, false, "多买了一本", 3, 2, "sold", 60 * 48],
    [15, "线性代数辅导讲义", "线性代数", "李永乐", "2026 版", "考研", "九成新", 800, 3200, true, "已售出，留作展示", 1, 3, "off", 60 * 72],
  ];
  const listings = rawListings.map((r) => ({
    id: r[0], title: r[1], courseName: r[2], teacher: r[3], edition: r[4], category: r[5],
    condition: r[6], priceCents: r[7], originalPriceCents: r[8], hasNotes: r[9], note: r[10],
    pickupPointId: r[11], sellerId: r[12], status: r[13], createdAt: ago(now, r[14]),
  }));

  const wants = [
    { id: 1, userId: 3, title: "西方经济学（微观部分）", courseName: "西方经济学", teacher: "高鸿业", edition: "第八版", maxPriceCents: 2500, note: "有笔记也可以，周末在图书馆自提", status: "open", createdAt: ago(now, 200) },
    { id: 2, userId: 2, title: "考研英语一真题", courseName: "考研英语", teacher: "不限", edition: "2024-2025", maxPriceCents: 2000, note: "最好带解析册", status: "open", createdAt: ago(now, 420) },
    { id: 3, userId: 4, title: "会计学原理 第六版", courseName: "会计学原理", teacher: "徐晔", edition: "第六版", maxPriceCents: 1800, note: "无笔记也可以", status: "open", createdAt: ago(now, 700) },
    { id: 4, userId: 2, title: "大学英语综合教程 2", courseName: "大学英语", teacher: "李荫华", edition: "第三版", maxPriceCents: 1200, note: "已收到，关闭求购", status: "closed", createdAt: ago(now, 1500) },
  ];

  const reservations = [
    { id: 1, listingId: 5, buyerId: 2, sellerId: 3, pickupPointId: 1, priceCents: 2200, note: "周三下午图书馆东门自提", status: "pending", createdAt: ago(now, 120), confirmedAt: null, completedAt: null, cancelledAt: null, cancelledBy: null },
    { id: 2, listingId: 14, buyerId: 4, sellerId: 2, pickupPointId: 3, priceCents: 1000, note: "", status: "completed", createdAt: ago(now, 2880), confirmedAt: ago(now, 2800), completedAt: ago(now, 2700), cancelledAt: null, cancelledBy: null },
  ];

  return {
    meta: { version: 1, seededAt: new Date(now).toISOString(), categories: CATEGORIES, conditions: CONDITIONS },
    users, sessions: [], pickupPoints, listings, wants, reservations,
    nextIds: { user: 5, pickupPoint: 4, listing: 16, want: 5, reservation: 3 },
  };
}
