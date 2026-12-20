import { buildSeedState } from "../server/seed-data.js";
import { VendingStore as Store } from "../server/store.js";
import { createApi } from "../server/api.js";

export class BookState {
  constructor(ctx) {
    this.ctx = ctx;
    this.ready = this.init();
  }
  async init() {
    globalThis.__SUYE_FAST_HASH__ = true;
    let state = await this.ctx.storage.get("state");
    if (!state || !Array.isArray(state.users)) {
      globalThis.__SUYE_SEEDING__ = true;
      state = buildSeedState();
      globalThis.__SUYE_SEEDING__ = false;
      await this.ctx.storage.put("state", state);
    }
    this.store = new Store(state);
    this.api = createApi({ store: this.store, secureCookies: true });
  }
  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);
    let body = {};
    if (!["GET", "HEAD"].includes(request.method.toUpperCase())) {
      try { body = await request.json(); } catch { body = {}; }
    }
    const query = Object.fromEntries(url.searchParams.entries());
    const out = await this.api.handle({
      method: request.method, path: url.pathname, query, body,
      cookieHeader: request.headers.get("cookie") || "",
    });
    if (this.store.dirty) {
      try { await this.ctx.storage.put("state", this.store.state); this.store.resetDirty(); } catch (e) { console.error("[worker] persist failed", e); }
    }
    const headers = new Headers({ "content-type": "application/json; charset=utf-8" });
    if (out.headers) for (const [k, v] of Object.entries(out.headers)) headers.set(k, v);
    return new Response(JSON.stringify(out.body), { status: out.status, headers });
  }
}

export default {
  async fetch(request, env) {
    const id = env.BOOK_ROOM.idFromName("global");
    return env.BOOK_ROOM.get(id).fetch(request);
  },
};
