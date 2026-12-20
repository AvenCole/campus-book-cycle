<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import { api } from "../services/api";
import { formatTime, notify, statusChip, statusLabel, yuan } from "../stores/state";
import type { MyData, Reservation } from "../types";

type TabKey = "bought" | "sold" | "listings" | "wants";
const my = ref<MyData | null>(null);
const loading = ref(true);
const error = ref("");
const tab = ref<TabKey>("bought");
const busyKey = ref("");

const tabs = computed<{ key: TabKey; label: string; count: number }[]>(() => {
  const d = my.value;
  return [
    { key: "bought", label: "我买到的", count: d?.bought.length || 0 },
    { key: "sold", label: "我卖出的", count: d?.sold.length || 0 },
    { key: "listings", label: "我发布的", count: d?.listings.length || 0 },
    { key: "wants", label: "我的求购", count: d?.wants.length || 0 },
  ];
});

async function load() {
  loading.value = true; error.value = "";
  try { my.value = await api.get<MyData>("/api/me"); } catch (e) { error.value = e instanceof Error ? e.message : "加载失败"; } finally { loading.value = false; }
}
async function post(url: string, body: unknown, key: string) {
  busyKey.value = key;
  try {
    const data = await api.post<{ notice?: string }>(url, body);
    notify(data?.notice || "操作成功");
    await load();
  } catch (e) { notify(e instanceof Error ? e.message : "操作失败", "error"); } finally { busyKey.value = ""; }
}
function reservationAction(r: Reservation, action: "confirm" | "cancel" | "complete") {
  if (action === "cancel" && !window.confirm("确定取消这笔预定吗？教材会自动恢复在售。")) return;
  void post(`/api/reservations/${r.id}/${action}`, {}, `${action}-${r.id}`);
}
function listingAction(id: number, action: "off" | "open") { void post(`/api/listings/${id}/status`, { action }, `${action}-${id}`); }
function wantClose(id: number) { void post(`/api/wants/${id}/close`, {}, `want-${id}`); }

onMounted(() => { void load(); });
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <h1 class="serif text-3xl font-black">我的书单</h1>
      <p v-if="my" class="text-xs text-[var(--muted)]">{{ my.user.displayName }}<template v-if="my.user.contact"> · {{ my.user.contact }}</template></p>
    </div>

    <div class="tabs-row mt-4" role="tablist" aria-label="我的书单分类">
      <button v-for="t in tabs" :key="t.key" type="button" role="tab" class="tab-pill" :class="{ 'is-active': tab === t.key }" @click="tab = t.key">
        {{ t.label }} <small class="font-num">{{ t.count }}</small>
      </button>
    </div>

    <p v-if="loading" class="card mt-4 p-8 text-center text-sm text-[var(--muted)]">正在整理书单…</p>
    <div v-else-if="error" class="card mt-4 flex items-center justify-between p-4 text-sm">
      <span class="font-bold">{{ error }}</span><button type="button" class="btn btn-paper btn-sm" @click="load">重试</button>
    </div>
    <div v-else-if="my" class="mt-4 space-y-3">
      <!-- 我买到的 -->
      <template v-if="tab === 'bought'">
        <div v-if="my.bought.length === 0" class="card p-8 text-center text-sm text-[var(--muted)]">还没有预定记录，<RouterLink to="/" class="font-bold text-[var(--brick)] underline">去书单看看</RouterLink></div>
        <article v-for="r in my.bought" :key="r.id" class="card p-4">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <RouterLink :to="`/listings/${r.listingId}`" class="text-base font-extrabold hover:underline">{{ r.listing?.title || "教材" }}</RouterLink>
              <p class="mt-0.5 text-xs text-[var(--muted)]">卖家 {{ r.seller?.displayName }} · {{ r.pickupPoint?.name }}（{{ r.pickupPoint?.location }}）</p>
              <p v-if="r.note" class="mt-1 text-xs">留言：{{ r.note }}</p>
            </div>
            <div class="text-right"><p class="font-num text-lg font-black">{{ yuan(r.priceCents) }}</p><span class="chip" :class="statusChip(r.status)">{{ statusLabel(r.status) }}</span></div>
          </div>
          <p v-if="r.status === 'confirmed' && r.seller?.contact" class="mt-2 rounded-lg border-2 border-dashed border-[var(--ink)]/25 px-3 py-2 text-xs">卖家联系方式：<b>{{ r.seller.contact }}</b></p>
          <p class="mt-2 text-[11px] text-[var(--muted)]">预定于 {{ formatTime(r.createdAt) }}<template v-if="r.completedAt"> · 完成于 {{ formatTime(r.completedAt) }}</template><template v-if="r.cancelledAt"> · 取消于 {{ formatTime(r.cancelledAt) }}</template></p>
          <div class="mt-3 flex flex-wrap gap-2">
            <template v-if="r.status === 'pending'">
              <button type="button" class="btn btn-paper btn-sm" :disabled="busyKey === `cancel-${r.id}`" @click="reservationAction(r, 'cancel')">取消预定</button>
            </template>
            <template v-if="r.status === 'confirmed'">
              <button type="button" class="btn btn-green btn-sm" :disabled="busyKey === `complete-${r.id}`" @click="reservationAction(r, 'complete')">确认已收到</button>
              <button type="button" class="btn btn-paper btn-sm" :disabled="busyKey === `cancel-${r.id}`" @click="reservationAction(r, 'cancel')">取消预定</button>
            </template>
          </div>
        </article>
      </template>

      <!-- 我卖出的 -->
      <template v-if="tab === 'sold'">
        <div v-if="my.sold.length === 0" class="card p-8 text-center text-sm text-[var(--muted)]">还没有人预定你发布的教材。</div>
        <article v-for="r in my.sold" :key="r.id" class="card p-4">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <RouterLink :to="`/listings/${r.listingId}`" class="text-base font-extrabold hover:underline">{{ r.listing?.title || "教材" }}</RouterLink>
              <p class="mt-0.5 text-xs text-[var(--muted)]">买家 {{ r.buyer?.displayName }} · {{ r.pickupPoint?.name }}（{{ r.pickupPoint?.location }}）</p>
              <p v-if="r.note" class="mt-1 text-xs">买家留言：{{ r.note }}</p>
            </div>
            <div class="text-right"><p class="font-num text-lg font-black">{{ yuan(r.priceCents) }}</p><span class="chip" :class="statusChip(r.status)">{{ statusLabel(r.status) }}</span></div>
          </div>
          <p v-if="r.status === 'confirmed' && r.buyer?.contact" class="mt-2 rounded-lg border-2 border-dashed border-[var(--ink)]/25 px-3 py-2 text-xs">买家联系方式：<b>{{ r.buyer.contact }}</b></p>
          <p class="mt-2 text-[11px] text-[var(--muted)]">预定于 {{ formatTime(r.createdAt) }}<template v-if="r.completedAt"> · 完成于 {{ formatTime(r.completedAt) }}</template></p>
          <div class="mt-3 flex flex-wrap gap-2">
            <template v-if="r.status === 'pending'">
              <button type="button" class="btn btn-green btn-sm" :disabled="busyKey === `confirm-${r.id}`" @click="reservationAction(r, 'confirm')">确认预定</button>
              <button type="button" class="btn btn-paper btn-sm" :disabled="busyKey === `cancel-${r.id}`" @click="reservationAction(r, 'cancel')">婉拒</button>
            </template>
            <template v-if="r.status === 'confirmed'">
              <button type="button" class="btn btn-green btn-sm" :disabled="busyKey === `complete-${r.id}`" @click="reservationAction(r, 'complete')">确认已交付</button>
              <button type="button" class="btn btn-paper btn-sm" :disabled="busyKey === `cancel-${r.id}`" @click="reservationAction(r, 'cancel')">取消交易</button>
            </template>
          </div>
        </article>
      </template>

      <!-- 我发布的 -->
      <template v-if="tab === 'listings'">
        <div v-if="my.listings.length === 0" class="card p-8 text-center text-sm text-[var(--muted)]">你还没有发布教材，<RouterLink to="/publish" class="font-bold text-[var(--brick)] underline">去发布一本</RouterLink></div>
        <article v-for="l in my.listings" :key="l.id" class="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div class="min-w-0">
            <RouterLink :to="`/listings/${l.id}`" class="text-base font-extrabold hover:underline">{{ l.title }}</RouterLink>
            <p class="mt-0.5 text-xs text-[var(--muted)]">{{ l.courseName }} · {{ l.condition }} · {{ l.pickupPoint?.name }} · 发布于 {{ formatTime(l.createdAt) }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-num font-black text-[var(--brick)]">{{ yuan(l.priceCents) }}</span>
            <span class="chip" :class="statusChip(l.status)">{{ statusLabel(l.status) }}</span>
            <button v-if="l.status === 'available'" type="button" class="btn btn-paper btn-sm" :disabled="busyKey === `off-${l.id}`" @click="listingAction(l.id, 'off')">下架</button>
            <button v-if="l.status === 'off'" type="button" class="btn btn-green btn-sm" :disabled="busyKey === `open-${l.id}`" @click="listingAction(l.id, 'open')">重新上架</button>
          </div>
        </article>
      </template>

      <!-- 我的求购 -->
      <template v-if="tab === 'wants'">
        <div v-if="my.wants.length === 0" class="card p-8 text-center text-sm text-[var(--muted)]">你还没有发布求购，<RouterLink to="/publish?tab=want" class="font-bold text-[var(--brick)] underline">去发布求购</RouterLink></div>
        <article v-for="w in my.wants" :key="w.id" class="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div class="min-w-0">
            <p class="text-base font-extrabold">{{ w.title }}</p>
            <p class="mt-0.5 text-xs text-[var(--muted)]">{{ w.courseName }}<template v-if="w.teacher"> · {{ w.teacher }}</template> · 心理价 {{ yuan(w.maxPriceCents) }} · 发布于 {{ formatTime(w.createdAt) }}</p>
            <p v-if="w.note" class="mt-1 text-xs">{{ w.note }}</p>
          </div>
          <div class="flex items-center gap-2">
            <span class="chip" :class="statusChip(w.status)">{{ statusLabel(w.status) }}</span>
            <button v-if="w.status === 'open'" type="button" class="btn btn-paper btn-sm" :disabled="busyKey === `want-${w.id}`" @click="wantClose(w.id)">关闭求购</button>
          </div>
        </article>
      </template>
    </div>
  </div>
</template>
