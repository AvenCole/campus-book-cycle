<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { RefreshCw } from "@lucide/vue";
import { api } from "../services/api";
import { formatTime, notify, statusChip, statusLabel, user, yuan } from "../stores/state";
import type { Listing, OperatorOverview, PickupPoint, Reservation } from "../types";

const overview = ref<OperatorOverview | null>(null);
const listings = ref<Listing[]>([]);
const points = ref<PickupPoint[]>([]);
const reservations = ref<Reservation[]>([]);
const tab = ref<"overview" | "listings" | "points" | "reservations">("overview");
const loading = ref(true);
const error = ref("");
const busyKey = ref("");
const newPoint = reactive({ name: "", location: "", hours: "", note: "" });

async function loadAll() {
  loading.value = true; error.value = "";
  try {
    const [ov, ls, pp, rs] = await Promise.all([
      api.get<OperatorOverview>("/api/operator/overview"),
      api.get<{ listings: Listing[] }>("/api/operator/listings"),
      api.get<{ pickupPoints: PickupPoint[] }>("/api/operator/pickup-points"),
      api.get<{ reservations: Reservation[] }>("/api/operator/reservations"),
    ]);
    overview.value = ov; listings.value = ls.listings; points.value = pp.pickupPoints; reservations.value = rs.reservations;
  } catch (e) { error.value = e instanceof Error ? e.message : "加载失败"; } finally { loading.value = false; }
}
async function refresh() { await loadAll(); notify("数据已刷新"); }
async function mod(l: Listing, action: "off" | "restore") {
  busyKey.value = `${action}-${l.id}`;
  try {
    const data = await api.post<{ notice: string }>(`/api/operator/listings/${l.id}/status`, { action });
    notify(data.notice || "已更新"); await loadAll();
  } catch (e) { notify(e instanceof Error ? e.message : "操作失败", "error"); } finally { busyKey.value = ""; }
}
async function togglePoint(p: PickupPoint) {
  busyKey.value = `pp-${p.id}`;
  try { const data = await api.post<{ notice: string }>(`/api/operator/pickup-points/${p.id}/toggle`); notify(data.notice || "已更新"); await loadAll(); }
  catch (e) { notify(e instanceof Error ? e.message : "操作失败", "error"); } finally { busyKey.value = ""; }
}
async function addPoint() {
  if (!newPoint.name.trim() || !newPoint.location.trim()) { notify("请填写自提点名称和位置", "error"); return; }
  busyKey.value = "pp-add";
  try {
    const data = await api.post<{ notice: string }>("/api/operator/pickup-points", newPoint);
    notify(data.notice || "已新增"); newPoint.name = ""; newPoint.location = ""; newPoint.hours = ""; newPoint.note = ""; await loadAll();
  } catch (e) { notify(e instanceof Error ? e.message : "新增失败", "error"); } finally { busyKey.value = ""; }
}

onMounted(() => { void loadAll(); });
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <h1 class="serif text-3xl font-black">运营台</h1>
      <div class="flex items-center gap-2">
        <span class="chip chip-green">{{ user?.displayName }} · 运营</span>
        <button type="button" class="btn btn-paper btn-sm" :disabled="loading" @click="refresh"><RefreshCw :size="14" aria-hidden="true" /> 刷新</button>
      </div>
    </div>

    <p v-if="loading && !overview" class="card mt-4 p-8 text-center text-sm text-[var(--muted)]">正在汇总数据…</p>
    <div v-else-if="error && !overview" class="card mt-4 flex items-center justify-between p-4 text-sm"><span class="font-bold">{{ error }}</span><button type="button" class="btn btn-paper btn-sm" @click="loadAll">重试</button></div>

    <template v-else-if="overview">
      <section class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <div class="kpi"><span>在售教材</span><b class="font-num">{{ overview.counts.available }}</b></div>
        <div class="kpi"><span>待确认预定</span><b class="font-num">{{ overview.counts.pendingReservations }}</b></div>
        <div class="kpi"><span>已完成交易</span><b class="font-num">{{ overview.counts.completedReservations }}</b></div>
        <div class="kpi"><span>求购中</span><b class="font-num">{{ overview.counts.wantsOpen }}</b></div>
        <div class="kpi"><span>启用自提点</span><b class="font-num">{{ overview.counts.pickupPoints }}</b></div>
        <div class="kpi"><span>累计成交额</span><b class="font-num !text-[var(--brick)]">{{ yuan(overview.completionValueCents) }}</b></div>
      </section>

      <div class="tabs-row mt-4" role="tablist" aria-label="运营台分区">
        <button v-for="t in [{ key: 'overview', label: '概览' }, { key: 'listings', label: '书籍管理' }, { key: 'points', label: '自提点' }, { key: 'reservations', label: '预定记录' }]" :key="t.key" type="button" role="tab" class="tab-pill" :class="{ 'is-active': tab === t.key }" @click="tab = t.key as any">{{ t.label }}</button>
      </div>

      <!-- 概览 -->
      <section v-if="tab === 'overview'" class="mt-4 grid gap-4 xl:grid-cols-2">
        <div class="card p-4">
          <h2 class="serif text-lg font-black">热门课程</h2>
          <ul class="mt-3 space-y-2.5">
            <li v-for="(c, i) in overview.topCourses" :key="c.courseName" class="flex items-center gap-2 text-xs">
              <span class="font-num w-5 font-black text-[var(--muted)]">{{ String(i + 1).padStart(2, "0") }}</span>
              <span class="min-w-0 flex-1 truncate font-bold">{{ c.courseName }}</span>
              <span class="text-[var(--muted)]">在售 {{ c.listings }} · 求购 {{ c.wants }}</span>
            </li>
          </ul>
        </div>
        <div class="card p-4">
          <h2 class="serif text-lg font-black">分类在售</h2>
          <ul class="mt-3 space-y-2.5">
            <li v-for="c in overview.categoryStats" :key="c.name">
              <div class="flex justify-between text-xs font-bold"><span>{{ c.name }}</span><span class="font-num">{{ c.available }} / {{ c.total }}</span></div>
              <div class="mt-1 h-2.5 overflow-hidden rounded-full border border-[var(--ink)]/20 bg-[#efe9da]"><div class="h-full bg-[var(--forest)]" :style="{ width: `${c.total ? Math.max(6, Math.round((c.available / c.total) * 100)) : 0}%` }"></div></div>
            </li>
          </ul>
        </div>
        <div class="card p-4 xl:col-span-2">
          <h2 class="serif text-lg font-black">最新预定</h2>
          <ul class="mt-2 divide-y divide-dashed divide-[var(--ink)]/15">
            <li v-for="r in overview.recentReservations" :key="r.id" class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-xs">
              <span class="font-bold">{{ r.listing?.title }}</span>
              <span class="text-[var(--muted)]">{{ r.buyer?.displayName }} → {{ r.seller?.displayName }} · {{ r.pickupPoint?.name }}</span>
              <span class="chip !py-0 !text-[10px]" :class="statusChip(r.status)">{{ statusLabel(r.status) }}</span>
              <span class="font-num ml-auto font-black">{{ yuan(r.priceCents) }}</span>
              <span class="font-num text-[var(--muted)]">{{ formatTime(r.createdAt) }}</span>
            </li>
          </ul>
        </div>
      </section>

      <!-- 书籍管理 -->
      <section v-if="tab === 'listings'" class="card mt-4 overflow-hidden">
        <ul class="divide-y divide-dashed divide-[var(--ink)]/15">
          <li v-for="l in listings" :key="l.id" class="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div class="min-w-0">
              <p class="text-sm font-extrabold">{{ l.title }} <span class="font-normal text-[var(--muted)]">· {{ l.courseName }}</span></p>
              <p class="mt-0.5 text-xs text-[var(--muted)]">{{ l.seller?.displayName }} · {{ l.category }} · {{ l.condition }} · {{ l.pickupPoint?.name }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-num text-sm font-black">{{ yuan(l.priceCents) }}</span>
              <span class="chip" :class="statusChip(l.status)">{{ statusLabel(l.status) }}</span>
              <button v-if="l.status === 'available'" type="button" class="btn btn-paper btn-sm" :disabled="busyKey === `off-${l.id}`" @click="mod(l, 'off')">下架</button>
              <button v-if="l.status === 'off'" type="button" class="btn btn-green btn-sm" :disabled="busyKey === `restore-${l.id}`" @click="mod(l, 'restore')">恢复上架</button>
            </div>
          </li>
        </ul>
      </section>

      <!-- 自提点 -->
      <section v-if="tab === 'points'" class="mt-4 grid gap-4 lg:grid-cols-2">
        <div class="card p-4">
          <h2 class="serif text-lg font-black">自提点列表</h2>
          <ul class="mt-3 divide-y divide-dashed divide-[var(--ink)]/15">
            <li v-for="p in points" :key="p.id" class="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div class="min-w-0">
                <p class="text-sm font-extrabold">{{ p.name }} <span class="chip !py-0 !text-[10px]" :class="p.active ? 'chip-green' : 'chip-muted'">{{ p.active ? "启用" : "停用" }}</span></p>
                <p class="mt-0.5 text-xs text-[var(--muted)]">{{ p.location }} · {{ p.hours }} · 关联教材 {{ p.listingCount ?? 0 }} 本</p>
              </div>
              <button type="button" class="btn btn-paper btn-sm" :disabled="busyKey === `pp-${p.id}`" @click="togglePoint(p)">{{ p.active ? "停用" : "启用" }}</button>
            </li>
          </ul>
        </div>
        <div class="card p-4">
          <h2 class="serif text-lg font-black">新增自提点</h2>
          <form class="mt-3 space-y-3" @submit.prevent="addPoint">
            <label class="block"><span class="mb-1 block text-xs font-bold">名称</span><input v-model="newPoint.name" class="field !h-10 !text-sm" maxlength="30" placeholder="如：2号宿舍楼书架" required /></label>
            <label class="block"><span class="mb-1 block text-xs font-bold">位置</span><input v-model="newPoint.location" class="field !h-10 !text-sm" maxlength="40" placeholder="如：2号宿舍楼一层大厅" required /></label>
            <label class="block"><span class="mb-1 block text-xs font-bold">开放时间</span><input v-model="newPoint.hours" class="field !h-10 !text-sm" maxlength="20" placeholder="如：全天 / 09:00-20:00" /></label>
            <label class="block"><span class="mb-1 block text-xs font-bold">备注</span><input v-model="newPoint.note" class="field !h-10 !text-sm" maxlength="40" placeholder="可选" /></label>
            <button type="submit" class="btn btn-green btn-sm w-full" :disabled="busyKey === 'pp-add'">新增自提点</button>
          </form>
        </div>
      </section>

      <!-- 预定记录 -->
      <section v-if="tab === 'reservations'" class="card mt-4 overflow-hidden">
        <ul class="divide-y divide-dashed divide-[var(--ink)]/15">
          <li v-for="r in reservations" :key="r.id" class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-xs">
            <span class="font-bold">{{ r.listing?.title }}</span>
            <span class="text-[var(--muted)]">{{ r.buyer?.displayName }} → {{ r.seller?.displayName }} · {{ r.pickupPoint?.name }}</span>
            <span class="chip !py-0 !text-[10px]" :class="statusChip(r.status)">{{ statusLabel(r.status) }}</span>
            <span class="font-num ml-auto font-black">{{ yuan(r.priceCents) }}</span>
            <span class="font-num text-[var(--muted)]">{{ formatTime(r.createdAt) }}</span>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.kpi { display: flex; flex-direction: column; gap: 0.2rem; padding: 0.85rem 0.95rem; border: 2px solid var(--ink); border-radius: 0.8rem; background: var(--paper-2); box-shadow: 2px 2px 0 0 var(--ink); }
.kpi span { font-size: 0.72rem; font-weight: 700; color: var(--muted); }
.kpi b { font-size: 1.55rem; font-weight: 900; line-height: 1.15; }
</style>
