<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { ArrowLeft, MapPin } from "@lucide/vue";
import { api } from "../services/api";
import { formatTime, notify, statusChip, statusLabel, user, yuan } from "../stores/state";
import type { Listing, PickupPoint, Reservation } from "../types";

const route = useRoute();
const router = useRouter();
const listing = ref<Listing | null>(null);
const points = ref<PickupPoint[]>([]);
const loading = ref(true);
const error = ref("");
const busy = ref(false);
const selectedPoint = ref("");
const note = ref("");

const coverColors: Record<string, string> = {
  "公共课": "linear-gradient(160deg, #1d4d3b, #2c6b54)",
  "专业课": "linear-gradient(160deg, #a63d27, #c14c33)",
  "考研": "linear-gradient(160deg, #7a5912, #c9972f)",
  "四六级": "linear-gradient(160deg, #245e6b, #347b8a)",
  "学习资料": "linear-gradient(160deg, #4b3d68, #6b5a8f)",
};
const bg = computed(() => (listing.value ? coverColors[listing.value.category] || coverColors["公共课"] : coverColors["公共课"]));
const isOwner = computed(() => Boolean(user.value && listing.value?.seller && user.value.id === listing.value.seller.id));
const isBuyer = computed(() => Boolean(user.value && listing.value?.myReservation && listing.value.myReservation.buyer?.id === user.value.id));
const isOperator = computed(() => user.value?.role === "operator");

async function load() {
  loading.value = true; error.value = "";
  try {
    const data = await api.get<Listing>(`/api/listings/${route.params.id}`);
    listing.value = data;
    if (!selectedPoint.value) selectedPoint.value = String(data.pickupPointId);
    document.title = `${data.title} · 书回`;
  } catch (e) { error.value = e instanceof Error ? e.message : "加载失败"; } finally { loading.value = false; }
}
async function loadPoints() { try { points.value = (await api.get<{ pickupPoints: PickupPoint[] }>("/api/pickup-points")).pickupPoints; } catch {} }

async function reserve() {
  if (!listing.value) return;
  if (!user.value) { await router.push({ path: "/login", query: { redirect: route.fullPath } }); return; }
  busy.value = true;
  try {
    const data = await api.post<{ reservation: Reservation; notice: string }>("/api/reservations", { listingId: listing.value.id, pickupPointId: Number(selectedPoint.value), note: note.value });
    notify(data.notice || "已发出预定"); note.value = ""; await load();
  } catch (e) { notify(e instanceof Error ? e.message : "预定失败", "error"); } finally { busy.value = false; }
}
async function toggleStatus(action: "off" | "open") {
  if (!listing.value) return;
  busy.value = true;
  try {
    const data = await api.post<{ listing: Listing; notice: string }>(`/api/listings/${listing.value.id}/status`, { action });
    notify(data.notice || "已更新"); await load();
  } catch (e) { notify(e instanceof Error ? e.message : "操作失败", "error"); } finally { busy.value = false; }
}

watch(() => route.params.id, () => { selectedPoint.value = ""; note.value = ""; void load(); });
onMounted(() => { void load(); void loadPoints(); });
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <RouterLink to="/" class="btn btn-ghost btn-sm !px-2"><ArrowLeft :size="15" aria-hidden="true" /> 返回书单</RouterLink>
    </div>
    <p v-if="loading" class="card mt-3 p-8 text-center text-sm text-[var(--muted)]">正在打开这本书…</p>
    <div v-else-if="error || !listing" class="card mt-3 p-8 text-center">
      <p class="text-sm font-bold">{{ error || "教材不存在" }}</p>
      <RouterLink to="/" class="btn btn-green btn-sm mt-3">回到书单</RouterLink>
    </div>
    <div v-else class="detail-grid mt-3">
      <section class="card overflow-hidden">
        <div class="detail-top">
          <span class="book-cover !w-36 !min-h-[12rem] !p-4" :style="{ background: bg }">
            <span class="!text-base">{{ listing.title }}</span>
            <em class="!text-xs">{{ listing.condition }} · {{ listing.category }}</em>
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <h1 class="serif text-2xl font-black leading-tight sm:text-3xl">{{ listing.title }}</h1>
              <span class="chip" :class="statusChip(listing.status)">{{ statusLabel(listing.status) }}</span>
            </div>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <span class="chip">{{ listing.category }}</span>
              <span class="chip chip-green">{{ listing.condition }}</span>
              <span v-if="listing.hasNotes" class="chip chip-gold">带课堂笔记</span>
              <span v-if="listing.originalPriceCents > listing.priceCents" class="chip chip-brick">原价 {{ yuan(listing.originalPriceCents) }}</span>
            </div>
            <div class="mt-4 flex items-end gap-2">
              <span class="font-num text-3xl font-black text-[var(--brick)]">{{ yuan(listing.priceCents) }}</span>
              <span class="text-xs text-[var(--muted)]">校内自提 · 免运费</span>
            </div>
            <dl class="mt-4 grid gap-1.5 text-sm sm:grid-cols-2">
              <div><dt class="inline text-[var(--muted)]">适用课程：</dt><dd class="inline font-bold">{{ listing.courseName }}</dd></div>
              <div><dt class="inline text-[var(--muted)]">任课老师：</dt><dd class="inline font-bold">{{ listing.teacher || "不限" }}</dd></div>
              <div><dt class="inline text-[var(--muted)]">版次：</dt><dd class="inline font-bold">{{ listing.edition || "未填写" }}</dd></div>
              <div><dt class="inline text-[var(--muted)]">发布卖家：</dt><dd class="inline font-bold">{{ listing.seller?.displayName || "同学" }}</dd></div>
              <div class="sm:col-span-2"><dt class="inline text-[var(--muted)]">自提点：</dt><dd class="inline font-bold">{{ listing.pickupPoint?.name }}（{{ listing.pickupPoint?.location }}，{{ listing.pickupPoint?.hours }}）</dd></div>
              <div class="sm:col-span-2"><dt class="inline text-[var(--muted)]">发布时间：</dt><dd class="inline">{{ formatTime(listing.createdAt) }}</dd></div>
            </dl>
            <p v-if="listing.note" class="mt-3 rounded-lg border-l-4 border-[var(--forest)] bg-[rgba(29,77,59,0.07)] px-3 py-2 text-sm leading-6">{{ listing.note }}</p>
          </div>
        </div>
      </section>

      <aside class="space-y-4">
        <div v-if="listing.myReservation" class="card p-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="serif text-lg font-black">{{ isBuyer ? "我的预定" : "买家的预定" }}</h2>
            <span class="chip" :class="statusChip(listing.myReservation.status)">{{ statusLabel(listing.myReservation.status) }}</span>
          </div>
          <p class="mt-2 text-xs leading-5 text-[var(--muted)]">{{ listing.myReservation.buyer?.displayName }} → {{ listing.myReservation.seller?.displayName }} · {{ listing.myReservation.pickupPoint?.name }}</p>
          <p v-if="listing.myReservation.note" class="mt-1 text-xs">留言：{{ listing.myReservation.note }}</p>
          <div v-if="listing.myReservation.seller?.contact || listing.myReservation.buyer?.contact" class="mt-2 rounded-lg border-2 border-dashed border-[var(--ink)]/25 p-2.5 text-xs leading-5">
            <p v-if="isBuyer && listing.myReservation.seller?.contact">卖家联系方式：<b>{{ listing.myReservation.seller.contact }}</b></p>
            <p v-if="!isBuyer && listing.myReservation.buyer?.contact">买家联系方式：<b>{{ listing.myReservation.buyer.contact }}</b></p>
          </div>
          <RouterLink to="/me" class="btn btn-green btn-sm mt-3 w-full">去我的书单处理</RouterLink>
        </div>

        <div v-if="listing.status === 'available' && !isOwner && !isOperator" class="card p-4">
          <h2 class="serif text-lg font-black">预定这本</h2>
          <template v-if="!user">
            <p class="mt-2 text-xs text-[var(--muted)]">登录后即可预定，卖家确认后可见联系方式。</p>
            <RouterLink :to="{ path: '/login', query: { redirect: route.fullPath } }" class="btn btn-green mt-3 w-full">登录后预定</RouterLink>
          </template>
          <template v-else>
            <label class="mt-3 block">
              <span class="mb-1 block text-xs font-bold">自提点</span>
              <select v-model="selectedPoint" class="field !h-10 !text-sm">
                <option v-for="p in points" :key="p.id" :value="String(p.id)">{{ p.name }}（{{ p.hours }}）</option>
              </select>
            </label>
            <label class="mt-2.5 block">
              <span class="mb-1 block text-xs font-bold">给卖家留言（可选）</span>
              <input v-model="note" class="field !h-10 !text-sm" maxlength="80" placeholder="如：周三下午图书馆东门自提" />
            </label>
            <button type="button" class="btn btn-brick mt-3 w-full" :disabled="busy" @click="reserve">{{ busy ? "提交中…" : "预定这本" }}</button>
            <p class="mt-2 text-[11px] leading-4 text-[var(--muted)]">卖家确认后双方可见联系方式；取货前可取消，教材自动恢复在售。</p>
          </template>
        </div>

        <div v-if="isOwner" class="card p-4">
          <h2 class="serif text-lg font-black">这是你发布的教材</h2>
          <div class="mt-3 flex flex-wrap gap-2">
            <button v-if="listing.status === 'available'" type="button" class="btn btn-paper btn-sm" :disabled="busy" @click="toggleStatus('off')">下架</button>
            <button v-if="listing.status === 'off'" type="button" class="btn btn-green btn-sm" :disabled="busy" @click="toggleStatus('open')">重新上架</button>
            <RouterLink to="/me" class="btn btn-paper btn-sm">去我的书单</RouterLink>
          </div>
        </div>

        <div v-if="['reserved', 'sold', 'off'].includes(listing.status) && !listing.myReservation" class="card p-4 text-sm">
          <p class="font-bold">{{ listing.status === "reserved" ? "这本教材已被预定" : listing.status === "sold" ? "这本教材已售出" : "这本教材已下架" }}</p>
          <RouterLink to="/" class="btn btn-paper btn-sm mt-3">看看其他教材</RouterLink>
        </div>

        <div class="card p-4 text-xs leading-5 text-[var(--muted)]">
          <p class="flex items-start gap-1.5"><MapPin :size="14" class="mt-0.5 shrink-0 text-[var(--forest)]" aria-hidden="true" /> 自提点：{{ listing.pickupPoint?.name }} · {{ listing.pickupPoint?.location }} · {{ listing.pickupPoint?.hours }}</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.detail-grid { display: grid; gap: 1.1rem; }
@media (min-width: 900px) { .detail-grid { grid-template-columns: minmax(0, 1fr) 320px; align-items: start; } }
.detail-top { display: flex; flex-wrap: wrap; gap: 1.1rem; padding: 1.1rem; }
</style>
