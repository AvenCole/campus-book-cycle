import { buildClearSessionCookie, buildSessionCookie, parseCookies } from "./auth.js";
import { SESSION_COOKIE as COOKIE_NAME } from "./constants.js";
import { AppError, forbidden, notFound, unauthorized } from "./errors.js";

const ok = (data, status = 200, headers = {}) => ({ status, body: { ok: true, data }, headers });
const fail = (error, status = 400) => ({ status, body: { ok: false, error }, headers: {} });
const LOGIN_HINT = "请先登录后再操作（可在登录页一键填入体验账号）";

export function createApi({ store, secureCookies = false }) {
  async function handle({ method = "GET", path = "/", query = {}, body = {}, cookieHeader = "" } = {}) {
    const verb = String(method || "GET").toUpperCase();
    const pathname = String(path || "/").replace(/\/+$/, "") || "/";
    const q = query && typeof query === "object" ? query : {};
    const payload = body && typeof body === "object" && !Array.isArray(body) ? body : {};
    const token = parseCookies(cookieHeader || "")[COOKIE_NAME] || "";
    const currentUser = store.getSessionUser(token);
    const requireUser = () => { if (!currentUser) throw unauthorized(LOGIN_HINT); return currentUser; };
    const requireOperator = () => { const u = requireUser(); if (u.role !== "operator") throw forbidden("运营后台仅运营账号可用，请使用运营账号登录"); return u; };
    try {
      if (verb === "GET" && pathname === "/api/health") return ok(store.getHealth());
      if (verb === "GET" && pathname === "/api/meta") return ok(store.getMeta());
      if (verb === "GET" && pathname === "/api/stats") return ok(store.getStats());
      if (verb === "GET" && pathname === "/api/pickup-points") return ok({ pickupPoints: store.listPickupPoints().filter((p) => p.active) });

      if (verb === "POST" && pathname === "/api/auth/register") { const user = store.register(payload); const s = store.createSession(user.id); return ok({ user }, 201, { "Set-Cookie": buildSessionCookie(s.token, { secure: secureCookies }) }); }
      if (verb === "POST" && pathname === "/api/auth/login") { const user = store.login(payload); const s = store.createSession(user.id); return ok({ user }, 200, { "Set-Cookie": buildSessionCookie(s.token, { secure: secureCookies }) }); }
      if (verb === "POST" && pathname === "/api/auth/logout") { store.deleteSession(token); return ok({ ok: true }, 200, { "Set-Cookie": buildClearSessionCookie({ secure: secureCookies }) }); }
      if (verb === "GET" && pathname === "/api/auth/me") return ok({ user: currentUser || null });

      if (verb === "GET" && pathname === "/api/listings") return ok(store.listListings({ q: q.q, category: q.category, pickupPointId: q.pickupPointId, condition: q.condition, sort: q.sort }));
      const listingMatch = pathname.match(/^\/api\/listings\/(\d+)$/);
      if (verb === "GET" && listingMatch) return ok(store.getListing(Number(listingMatch[1]), currentUser?.id));
      if (verb === "POST" && pathname === "/api/listings") { const u = requireUser(); return ok(store.createListing(u.id, payload), 201); }
      const listingStatusMatch = pathname.match(/^\/api\/listings\/(\d+)\/status$/);
      if (verb === "POST" && listingStatusMatch) { const u = requireUser(); return ok(store.setListingStatus(u.id, Number(listingStatusMatch[1]), payload.action)); }

      if (verb === "GET" && pathname === "/api/wants") return ok(store.listWants(currentUser?.id));
      if (verb === "POST" && pathname === "/api/wants") { const u = requireUser(); return ok(store.createWant(u.id, payload), 201); }
      const wantCloseMatch = pathname.match(/^\/api\/wants\/(\d+)\/close$/);
      if (verb === "POST" && wantCloseMatch) { const u = requireUser(); return ok(store.closeWant(u.id, Number(wantCloseMatch[1]))); }

      if (verb === "GET" && pathname === "/api/me") { const u = requireUser(); return ok(store.listMy(u.id)); }
      if (verb === "POST" && pathname === "/api/reservations") { const u = requireUser(); return ok(store.createReservation(u.id, payload.listingId, payload), 201); }
      const confirmMatch = pathname.match(/^\/api\/reservations\/(\d+)\/confirm$/);
      if (verb === "POST" && confirmMatch) { const u = requireUser(); return ok(store.confirmReservation(u.id, Number(confirmMatch[1]))); }
      const cancelMatch = pathname.match(/^\/api\/reservations\/(\d+)\/cancel$/);
      if (verb === "POST" && cancelMatch) { const u = requireUser(); return ok(store.cancelReservation(u.id, Number(cancelMatch[1]))); }
      const completeMatch = pathname.match(/^\/api\/reservations\/(\d+)\/complete$/);
      if (verb === "POST" && completeMatch) { const u = requireUser(); return ok(store.completeReservation(u.id, Number(completeMatch[1]))); }

      if (verb === "GET" && pathname === "/api/operator/overview") { requireOperator(); return ok(store.getOperatorOverview()); }
      if (verb === "GET" && pathname === "/api/operator/listings") { requireOperator(); return ok(store.getOperatorListings()); }
      const modMatch = pathname.match(/^\/api\/operator\/listings\/(\d+)\/status$/);
      if (verb === "POST" && modMatch) { requireOperator(); return ok(store.moderationSetStatus(Number(modMatch[1]), payload.action)); }
      if (verb === "GET" && pathname === "/api/operator/pickup-points") { requireOperator(); return ok(store.getOperatorPickupPoints()); }
      if (verb === "POST" && pathname === "/api/operator/pickup-points") { requireOperator(); return ok(store.addPickupPoint(payload), 201); }
      const ppToggle = pathname.match(/^\/api\/operator\/pickup-points\/(\d+)\/toggle$/);
      if (verb === "POST" && ppToggle) { requireOperator(); return ok(store.togglePickupPoint(Number(ppToggle[1]))); }
      if (verb === "GET" && pathname === "/api/operator/reservations") { requireOperator(); return ok(store.getOperatorReservations()); }

      throw notFound("接口不存在");
    } catch (error) {
      if (error instanceof AppError) return fail(error.message, error.status);
      console.error("[api] unexpected", error);
      return fail("服务器开小差了，请稍后重试", 500);
    }
  }
  return { handle };
}
