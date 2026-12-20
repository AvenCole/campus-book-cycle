import test from "node:test";
import assert from "node:assert/strict";
import { buildSeedState } from "../server/seed-data.js";
import { VendingStore } from "../server/store.js";
import { createApp } from "../server/app.js";
import { DEMO_PASSWORD } from "../server/constants.js";

async function startServer() {
  const store = new VendingStore(buildSeedState());
  const app = createApp({ store, serveStatic: false });
  const server = await new Promise((resolve) => { const s = app.listen(0, "127.0.0.1", () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, store, close: () => new Promise((resolve) => server.close(resolve)) };
}
async function call(base, method, path, { body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const res = await fetch(`${base}${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  let json = null; try { json = await res.json(); } catch {}
  const setCookies = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  const raw = setCookies[0] || res.headers.get("set-cookie") || "";
  return { status: res.status, json, cookie: raw.split(";")[0] };
}
async function login(base, username) {
  const res = await call(base, "POST", "/api/auth/login", { body: { username, password: DEMO_PASSWORD } });
  assert.equal(res.status, 200, JSON.stringify(res.json));
  return res.cookie;
}

test("公开浏览：统计、自提点、书籍筛选与求购", async () => {
  const { base, close } = await startServer();
  try {
    const stats = await call(base, "GET", "/api/stats");
    assert.equal(stats.status, 200);
    assert.equal(stats.json.data.availableListings, 12);
    assert.equal(stats.json.data.openWants, 3);
    assert.equal(stats.json.data.pickupPoints, 3);
    const pp = await call(base, "GET", "/api/pickup-points");
    assert.equal(pp.json.data.pickupPoints.length, 3);
    const all = await call(base, "GET", "/api/listings");
    assert.equal(all.json.data.total, 12);
    assert.ok(all.json.data.listings.every((l) => l.status === "available"));
    const byCat = await call(base, "GET", "/api/listings?category=" + encodeURIComponent("专业课"));
    assert.ok(byCat.json.data.listings.length > 0 && byCat.json.data.listings.every((l) => l.category === "专业课"));
    const byQ = await call(base, "GET", "/api/listings?q=" + encodeURIComponent("高鸿业"));
    assert.ok(byQ.json.data.listings.some((l) => l.title.includes("西方经济学")));
    const byPp = await call(base, "GET", "/api/listings?pickupPointId=2");
    assert.ok(byPp.json.data.listings.every((l) => l.pickupPointId === 2));
    const wants = await call(base, "GET", "/api/wants");
    assert.equal(wants.json.data.wants.length, 3);
    const detail = await call(base, "GET", "/api/listings/1");
    assert.equal(detail.status, 200);
    assert.equal(detail.json.data.seller.contact, undefined);
    const reserved = await call(base, "GET", "/api/listings/5");
    assert.equal(reserved.json.data.status, "reserved");
    const anonMe = await call(base, "GET", "/api/me");
    assert.equal(anonMe.status, 401);
    const anonOp = await call(base, "GET", "/api/operator/overview");
    assert.equal(anonOp.status, 401);
  } finally { await close(); }
});

test("登录、角色权限与注册", async () => {
  const { base, close } = await startServer();
  try {
    const wrong = await call(base, "POST", "/api/auth/login", { body: { username: "linyue", password: "bad-pass" } });
    assert.equal(wrong.status, 401);
    const cookie = await login(base, "linyue");
    const me = await call(base, "GET", "/api/auth/me", { cookie });
    assert.equal(me.json.data.user.displayName, "林悦");
    assert.equal(me.json.data.user.role, "student");
    const forbidden = await call(base, "GET", "/api/operator/overview", { cookie });
    assert.equal(forbidden.status, 403);
    const reg = await call(base, "POST", "/api/auth/register", { body: { username: "newreader", displayName: "新同学", password: "reader2026", contact: "微信 reader_new" } });
    assert.equal(reg.status, 201);
    assert.equal(reg.json.data.user.role, "student");
    assert.ok(reg.cookie.startsWith("shuhui_session="));
    const dup = await call(base, "POST", "/api/auth/register", { body: { username: "newreader", displayName: "又一位", password: "reader2026" } });
    assert.equal(dup.status, 409);
    const badReg = await call(base, "POST", "/api/auth/register", { body: { username: "1", displayName: "x", password: "123" } });
    assert.equal(badReg.status, 400);
  } finally { await close(); }
});

test("发布旧书与求购：校验、下架、关闭", async () => {
  const { base, close } = await startServer();
  try {
    const cookie = await login(base, "linyue");
    const bad = await call(base, "POST", "/api/listings", { cookie, body: { title: "x", courseName: "y", category: "公共课", condition: "全新", priceCents: 100, pickupPointId: 1 } });
    assert.equal(bad.status, 400);
    const pirate = await call(base, "POST", "/api/listings", { cookie, body: { title: "高数盗版复印版", courseName: "高等数学", category: "公共课", condition: "全新", priceCents: 100, pickupPointId: 1 } });
    assert.equal(pirate.status, 400);
    const created = await call(base, "POST", "/api/listings", { cookie, body: { title: "大学语文", courseName: "大学语文", teacher: "王老师", edition: "第三版", category: "公共课", condition: "九成新", priceCents: 1500, originalPriceCents: 3600, hasNotes: true, note: "有课堂笔记", pickupPointId: 1 } });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    const id = created.json.data.id;
    const off = await call(base, "POST", `/api/listings/${id}/status`, { cookie, body: { action: "off" } });
    assert.equal(off.status, 200);
    assert.equal(off.json.data.listing.status, "off");
    const pub = await call(base, "GET", "/api/listings?q=" + encodeURIComponent("大学语文"));
    assert.equal(pub.json.data.total, 0);
    const on = await call(base, "POST", `/api/listings/${id}/status`, { cookie, body: { action: "open" } });
    assert.equal(on.json.data.listing.status, "available");
    const other = await login(base, "chenhao");
    const notMine = await call(base, "POST", `/api/listings/${id}/status`, { cookie: other, body: { action: "off" } });
    assert.equal(notMine.status, 403);
    const want = await call(base, "POST", "/api/wants", { cookie, body: { title: "求购统计学教材", courseName: "统计学", teacher: "李老师", maxPriceCents: 1800, note: "无笔记也行" } });
    assert.equal(want.status, 201);
    const closed = await call(base, "POST", `/api/wants/${want.json.data.id}/close`, { cookie });
    assert.equal(closed.status, 200);
    const again = await call(base, "POST", `/api/wants/${want.json.data.id}/close`, { cookie });
    assert.equal(again.status, 409);
  } finally { await close(); }
});

test("预定—确认—完成主流程与联系方式可见性", async () => {
  const { base, close } = await startServer();
  try {
    const seller = await login(base, "linyue");
    const buyer = await login(base, "xiamu");
    const created = await call(base, "POST", "/api/reservations", { cookie: buyer, body: { listingId: 1, pickupPointId: 1, note: "周六下午自提" } });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    const rid = created.json.data.reservation.id;
    assert.equal(created.json.data.reservation.status, "pending");
    assert.equal(created.json.data.reservation.buyer.contact, null);
    const listingAfter = await call(base, "GET", "/api/listings/1");
    assert.equal(listingAfter.json.data.status, "reserved");
    const second = await call(base, "POST", "/api/reservations", { cookie: await login(base, "chenhao"), body: { listingId: 1 } });
    assert.equal(second.status, 409);
    const selfReserve = await call(base, "POST", "/api/reservations", { cookie: seller, body: { listingId: 3 } });
    assert.equal(selfReserve.status, 409);
    const confirm = await call(base, "POST", `/api/reservations/${rid}/confirm`, { cookie: seller });
    assert.equal(confirm.status, 200, JSON.stringify(confirm.json));
    assert.equal(confirm.json.data.reservation.status, "confirmed");
    assert.ok(confirm.json.data.reservation.seller.contact);
    assert.ok(confirm.json.data.reservation.buyer.contact);
    const complete = await call(base, "POST", `/api/reservations/${rid}/complete`, { cookie: buyer });
    assert.equal(complete.status, 200);
    assert.equal(complete.json.data.reservation.status, "completed");
    const l = await call(base, "GET", "/api/listings/1");
    assert.equal(l.json.data.status, "sold");
    const completeAgain = await call(base, "POST", `/api/reservations/${rid}/complete`, { cookie: seller });
    assert.equal(completeAgain.status, 409);
  } finally { await close(); }
});

test("取消与婉拒：教材恢复可预定", async () => {
  const { base, close } = await startServer();
  try {
    const seller = await login(base, "linyue");
    const buyer = await login(base, "chenhao");
    const created = await call(base, "POST", "/api/reservations", { cookie: buyer, body: { listingId: 3 } });
    assert.equal(created.status, 201);
    const rid = created.json.data.reservation.id;
    const confirm = await call(base, "POST", `/api/reservations/${rid}/confirm`, { cookie: seller });
    assert.equal(confirm.status, 200);
    const cancel = await call(base, "POST", `/api/reservations/${rid}/cancel`, { cookie: buyer });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.json.data.reservation.status, "cancelled");
    const l = await call(base, "GET", "/api/listings/3");
    assert.equal(l.json.data.status, "available");
    const created2 = await call(base, "POST", "/api/reservations", { cookie: buyer, body: { listingId: 3 } });
    assert.equal(created2.status, 201);
    const reject = await call(base, "POST", `/api/reservations/${created2.json.data.reservation.id}/cancel`, { cookie: seller });
    assert.equal(reject.status, 200);
    assert.equal(reject.json.data.reservation.cancelledBy, 2);
    const completeCancelled = await call(base, "POST", `/api/reservations/${created2.json.data.reservation.id}/complete`, { cookie: buyer });
    assert.equal(completeCancelled.status, 409);
  } finally { await close(); }
});

test("我的页面：我发布的、我卖出的、我买到的、求购", async () => {
  const { base, close } = await startServer();
  try {
    const cookie = await login(base, "linyue");
    const me = await call(base, "GET", "/api/me", { cookie });
    assert.equal(me.status, 200);
    assert.ok(me.json.data.listings.length >= 4);
    assert.ok(me.json.data.sold.some((r) => r.status === "completed" && r.id === 2));
    assert.ok(me.json.data.bought.some((r) => r.id === 1 && r.status === "pending"));
    assert.ok(me.json.data.wants.length >= 1);
    const other = await login(base, "chenhao");
    const otherMe = await call(base, "GET", "/api/me", { cookie: other });
    assert.ok(otherMe.json.data.sold.some((r) => r.id === 1 && r.myRole === "seller"));
    const notOwner = await call(base, "POST", `/api/reservations/${otherMe.json.data.sold[0].id}/confirm`, { cookie });
    assert.equal(notOwner.status, 403);
  } finally { await close(); }
});

test("运营端：概览、书籍管理、自提点管理", async () => {
  const { base, close } = await startServer();
  try {
    const op = await login(base, "suhe");
    const ov = await call(base, "GET", "/api/operator/overview", { cookie: op });
    assert.equal(ov.status, 200);
    assert.equal(ov.json.data.counts.listingsTotal, 15);
    assert.equal(ov.json.data.counts.available, 12);
    assert.equal(ov.json.data.counts.reserved, 1);
    assert.equal(ov.json.data.counts.sold, 1);
    assert.equal(ov.json.data.counts.off, 1);
    assert.ok(ov.json.data.topCourses.length > 0);
    assert.equal(ov.json.data.categoryStats.length, 5);
    const listings = await call(base, "GET", "/api/operator/listings", { cookie: op });
    assert.equal(listings.json.data.listings.length, 15);
    const off = await call(base, "POST", "/api/operator/listings/1/status", { cookie: op, body: { action: "off" } });
    assert.equal(off.status, 200);
    assert.equal(off.json.data.listing.status, "off");
    const restore = await call(base, "POST", "/api/operator/listings/1/status", { cookie: op, body: { action: "restore" } });
    assert.equal(restore.json.data.listing.status, "available");
    const reservedOff = await call(base, "POST", "/api/operator/listings/5/status", { cookie: op, body: { action: "off" } });
    assert.equal(reservedOff.status, 409);
    const pp = await call(base, "GET", "/api/operator/pickup-points", { cookie: op });
    assert.equal(pp.json.data.pickupPoints.length, 3);
    const add = await call(base, "POST", "/api/operator/pickup-points", { cookie: op, body: { name: "2号宿舍楼书架", location: "2号宿舍楼一层", hours: "全天", note: "新增" } });
    assert.equal(add.status, 201);
    const toggle = await call(base, "POST", `/api/operator/pickup-points/${add.json.data.pickupPoint.id}/toggle`, { cookie: op });
    assert.equal(toggle.status, 200);
    assert.equal(toggle.json.data.pickupPoint.active, false);
    const pubPp = await call(base, "GET", "/api/pickup-points");
    assert.equal(pubPp.json.data.pickupPoints.length, 3);
    const res = await call(base, "GET", "/api/operator/reservations", { cookie: op });
    assert.ok(res.json.data.reservations.length >= 2);
    const student = await login(base, "linyue");
    const forbidden = await call(base, "GET", "/api/operator/listings", { cookie: student });
    assert.equal(forbidden.status, 403);
  } finally { await close(); }
});

test("异常：预定不存在/已售出/越权操作", async () => {
  const { base, close } = await startServer();
  try {
    const buyer = await login(base, "chenhao");
    const sold = await call(base, "POST", "/api/reservations", { cookie: buyer, body: { listingId: 14 } });
    assert.equal(sold.status, 409);
    const gone = await call(base, "POST", "/api/reservations", { cookie: buyer, body: { listingId: 999 } });
    assert.equal(gone.status, 404);
    const missing = await call(base, "POST", "/api/reservations/999/confirm", { cookie: await login(base, "linyue") });
    assert.equal(missing.status, 404);
    const unknown = await call(base, "GET", "/api/nope");
    assert.equal(unknown.status, 404);
    const badPickup = await call(base, "POST", "/api/reservations", { cookie: buyer, body: { listingId: 1, pickupPointId: 999 } });
    assert.equal(badPickup.status, 400);
    const noNotes = await call(base, "POST", "/api/listings", { cookie: buyer, body: { title: "测试教材", courseName: "测试课程", category: "公共课", condition: "全新", priceCents: 0, pickupPointId: 1 } });
    assert.equal(noNotes.status, 400);
  } finally { await close(); }
});
