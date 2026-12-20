<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import { ArrowRight, MapPin, Search } from "@lucide/vue";
import { api } from "../services/api";
import { meta, stats, yuan } from "../stores/state";
import type { Listing, PickupPoint, Want } from "../types";

const listings = ref<Listing[]>([]);
const wants = ref<Want[]>([]);
const pickupPoints = ref<PickupPoint[]>([]);
const loading = ref(true);
const error = ref("");
const q = ref("");
const category = ref("全部");
const condition = ref("全部");
const pickupPointId = ref("");
const sort = ref("latest");

const coverColors: Record<string, string> = {
  "公共课": "linear-gradient(160deg, #1d4d3b, #2c6b54)",
  "专业课": "linear-gradient(160deg, #a63d27, #c14c33)",
  "考研": "linear-gradient(160deg, #7a5912, #c9972f)",
  "四六级": "linear-gradient(160deg, #245e6b, #347b8a)",
  "学习资料": "linear-gradient(160deg, #4b3d68, #6b5a8f)",
};
function coverBg(cat: string) { return coverColors[cat] || "linear-gradient(160deg, #1d4d3b, #2c6b54)"; }

async function loadListings() {
  loading.value = true; error.value = "";
  try {
    const params = new URLSearchParams();
    if (q.value.trim()) params.set("q", q.value.trim());
    if (category.value !== "全部") params.set("category", category.value);
    if (condition.value !== "全部") params.set("condition", condition.value);
    if (pickupPointId.value) params.set("pickupPointId", pickupPointId.value);
    if (sort.value !== "latest") params.set("sort", sort.value);
    const data = await api.get<{ listings: Listing[]; total: number }>(`/api/listings?${params.toString()}`);
    listings.value = data.listings;
  } catch (e) { error.value = e instanceof Error ? e.message : "加载失败"; } finally { loading.value = false; }
}
async function loadSide() {
  try {
    const [w, p] = await Promise.all([
      api.get<{ wants: Want[] }>("/api/wants"),
      api.get<{ pickupPoints: PickupPoint[] }>("/api/pickup-points"),
    ]);
    wants.value = w.wants; pickupPoints.value = p.pickupPoints;
  } catch { /* 侧栏失败不阻断列表 */ }
}
function resetFilters() {
  q.value = ""; category.value = "全部"; condition.value = "全部"; pickupPointId.value = ""; sort.value = "latest";
}

watch([category, condition, pickupPointId, sort], () => void loadListings());
onMounted(() => { void loadListings(); void loadSide(); });
</script>

<template>
  <div>
    <section class="hero">
      <div class="min-w-0 flex-1">
        <h1 class="serif hero-title">让旧教材<br />传到下一届。</h1>
        <form class="search-row" role="search" @submit.prevent="loadListings">
          <label class="search-box">
            <Search :size="18" class="shrink-0 text-[var(--forest)]" aria-hidden="true" />
            <span class="sr-only">搜索教材</span>
            <input v-model="q" type="search" placeholder="搜教材名、课程或任课老师，如「高鸿业」「大学英语」" />
          </label>
          <button type="submit" class="btn btn-green btn-lg">找书</button>
        </form>
        <div class="flex flex-wrap gap-2">
          <button v-for="s in ['高等数学', '大学英语', '西方经济学', '考研英语']" :key="s" type="button" class="btn btn-paper btn-sm" @click="q = s; loadListings()">{{ s }}</button>
        </div>
      </div>
      <aside class="hero-side">
        <div class="side-stat"><span class="font-num">{{ String(stats?.availableListings ?? 0).padStart(2, "0") }}</span><small>本在售教材</small></div>
        <div class="side-stat"><span class="font-num">{{ String(stats?.openWants ?? 0).padStart(2, "0") }}</span><small>条求购</small></div>
        <div class="side-stat"><span class="font-num">{{ String(stats?.completedReservations ?? 0).padStart(2, "0") }}</span><small>笔已完成交易</small></div>
      </aside>
    </section>

    <section class="filters">
      <div class="tabs-row">
        <button type="button" class="tab-pill" :class="{ 'is-active': category === '全部' }" @click="category = '全部'">全部</button>
        <button v-for="c in meta.categories" :key="c" type="button" class="tab-pill" :class="{ 'is-active': category === c }" @click="category = c">{{ c }}</button>
      </div>
      <div class="filter-selects">
        <select v-model="condition" class="field !h-9 !w-auto !text-xs" aria-label="成色">
          <option value="全部">全部成色</option>
          <option v-for="c in meta.conditions" :key="c" :value="c">{{ c }}</option>
        </select>
        <select v-model="pickupPointId" class="field !h-9 !w-auto !text-xs" aria-label="自提点">
          <option value="">全部自提点</option>
          <option v-for="p in pickupPoints" :key="p.id" :value="String(p.id)">{{ p.name }}</option>
        </select>
        <select v-model="sort" class="field !h-9 !w-auto !text-xs" aria-label="排序">
          <option value="latest">最新发布</option>
          <option value="priceAsc">价格从低到高</option>
          <option value="priceDesc">价格从高到低</option>
        </select>
        <button type="button" class="btn btn-ghost btn-sm" @click="resetFilters">清空筛选</button>
      </div>
    </section>

    <div class="main-grid">
      <section class="min-w-0">
        <div class="flex items-baseline justify-between gap-2">
          <h2 class="serif section-title">在售教材</h2>
          <span class="text-xs text-[var(--muted)]">共 {{ listings.length }} 本</span>
        </div>
        <p v-if="loading" class="card mt-3 p-6 text-sm text-[var(--muted)]">正在翻书单…</p>
        <div v-else-if="error" class="card mt-3 flex items-center justify-between gap-2 p-4 text-sm">
          <span class="font-bold">{{ error }}</span>
          <button type="button" class="btn btn-paper btn-sm" @click="loadListings">重试</button>
        </div>
        <div v-else-if="listings.length === 0" class="card mt-3 p-8 text-center text-sm text-[var(--muted)]">
          没有找到符合条件的教材。
          <button type="button" class="font-bold text-[var(--brick)] underline" @click="resetFilters">清空筛选</button>
        </div>
        <div v-else class="listing-grid mt-3">
          <RouterLink v-for="l in listings" :key="l.id" :to="`/listings/${l.id}`" class="book-card card">
            <span class="book-cover" :style="{ background: coverBg(l.category) }">
              <span>{{ l.title }}</span>
              <em>{{ l.condition }}</em>
            </span>
            <div class="min-w-0 flex-1">
              <h3 class="text-[0.98rem] font-extrabold leading-snug">{{ l.title }}</h3>
              <p class="mt-1 text-xs leading-5 text-[var(--muted)]">{{ l.courseName }}<template v-if="l.teacher"> · {{ l.teacher }}</template><template v-if="l.edition"> · {{ l.edition }}</template></p>
              <div class="mt-1.5 flex flex-wrap gap-1">
                <span class="chip">{{ l.category }}</span>
                <span class="chip chip-green">{{ l.condition }}</span>
                <span v-if="l.hasNotes" class="chip chip-gold">有笔记</span>
              </div>
              <div class="mt-2.5 flex items-end justify-between gap-2">
                <div>
                  <span class="font-num text-lg font-black text-[var(--brick)]">{{ yuan(l.priceCents) }}</span>
                  <span v-if="l.originalPriceCents > l.priceCents" class="font-num ml-1 text-[11px] text-[var(--muted)] line-through">{{ yuan(l.originalPriceCents) }}</span>
                </div>
                <span class="inline-flex items-center gap-1 text-xs font-bold text-[var(--forest)]">查看 <ArrowRight :size="13" aria-hidden="true" /></span>
              </div>
              <p class="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--muted)]"><MapPin :size="12" aria-hidden="true" /> {{ l.pickupPoint?.name || "校内自提" }}</p>
            </div>
          </RouterLink>
        </div>
      </section>

      <aside class="side-col">
        <div class="card p-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="serif text-lg font-black">求购墙</h2>
            <RouterLink to="/publish?tab=want" class="text-xs font-bold text-[var(--brick)] underline">我要发布</RouterLink>
          </div>
          <ul v-if="wants.length" class="mt-3 space-y-2.5">
            <li v-for="w in wants" :key="w.id" class="want-item">
              <div class="flex items-start justify-between gap-2">
                <p class="text-sm font-bold leading-snug">{{ w.title }}</p>
                <span class="font-num shrink-0 text-xs font-black text-[var(--brick)]">{{ yuan(w.maxPriceCents) }}</span>
              </div>
              <p class="mt-0.5 text-xs text-[var(--muted)]">{{ w.courseName }}<template v-if="w.teacher"> · {{ w.teacher }}</template></p>
              <p v-if="w.note" class="mt-1 text-xs leading-5">{{ w.note }}</p>
              <p class="mt-1 text-[11px] text-[var(--muted)]">{{ w.user?.displayName || "同学" }} 发布</p>
            </li>
          </ul>
          <p v-else class="mt-3 text-sm text-[var(--muted)]">暂时没有求购信息。</p>
        </div>
        <div class="card p-4">
          <h2 class="serif text-lg font-black">校内自提点</h2>
          <ul class="mt-3 space-y-2.5">
            <li v-for="p in pickupPoints" :key="p.id" class="text-xs leading-5">
              <p class="text-sm font-bold">{{ p.name }}</p>
              <p class="text-[var(--muted)]">{{ p.location }} · {{ p.hours }}</p>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.hero { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1.5rem; padding: 0.5rem 0 0.5rem; }
.hero-title { margin: 0; font-size: clamp(2.2rem, 6vw, 3.7rem); font-weight: 900; line-height: 1.15; letter-spacing: -0.02em; }
.search-row { display: flex; flex-wrap: wrap; gap: 0.55rem; margin: 1.35rem 0 0.8rem; max-width: 38rem; }
.search-box { display: flex; flex: 1 1 15rem; align-items: center; gap: 0.5rem; height: 3rem; padding: 0 0.85rem; border: 2px solid var(--ink); border-radius: 0.65rem; background: var(--paper-2); }
.search-box:focus-within { box-shadow: 0 0 0 3px rgba(44, 107, 84, 0.25); }
.search-box input { flex: 1; min-width: 0; height: 100%; border: 0; outline: none; background: transparent; font-size: 0.9rem; color: var(--ink); }
.hero-side { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.6rem; min-width: min(100%, 22rem); }
.side-stat { display: flex; flex-direction: column; gap: 0.15rem; padding: 0.85rem 0.9rem; border: 2px solid var(--ink); border-radius: 0.8rem; background: var(--paper-2); box-shadow: 2px 2px 0 0 var(--ink); }
.side-stat span { font-size: 1.75rem; font-weight: 900; line-height: 1; color: var(--forest); }
.side-stat small { font-size: 0.7rem; color: var(--muted); }
.filters { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.7rem; margin-top: 1.5rem; padding-top: 1rem; border-top: 2px solid rgba(29, 42, 34, 0.15); }
.filter-selects { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
.main-grid { display: grid; gap: 1.5rem; margin-top: 1.5rem; }
@media (min-width: 960px) { .main-grid { grid-template-columns: minmax(0, 1fr) 300px; } }
.listing-grid { display: grid; gap: 0.9rem; }
@media (min-width: 640px) { .listing-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.book-card { display: flex; gap: 0.8rem; padding: 0.8rem; color: var(--ink); text-decoration: none; transition: transform 0.14s ease, box-shadow 0.14s ease; }
.book-card:hover { transform: translate(-2px, -2px); box-shadow: 5px 5px 0 0 var(--ink); }
.section-title { font-size: 1.35rem; font-weight: 900; }
.side-col { display: flex; flex-direction: column; gap: 1rem; }
.want-item { padding-bottom: 0.65rem; border-bottom: 1.5px dashed rgba(29, 42, 34, 0.18); }
.want-item:last-child { padding-bottom: 0; border-bottom: 0; }
</style>
