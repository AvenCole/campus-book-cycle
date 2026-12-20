<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../services/api";
import { meta, notify } from "../stores/state";
import type { Listing, PickupPoint } from "../types";

const route = useRoute();
const router = useRouter();
const tab = ref<"sell" | "want">(route.query.tab === "want" ? "want" : "sell");
const points = ref<PickupPoint[]>([]);
const busy = ref(false);
const error = ref("");
const sellForm = reactive({ title: "", courseName: "", teacher: "", edition: "", category: "公共课", condition: "九成新", price: "", originalPrice: "", hasNotes: false, pickupPointId: "", note: "" });
const wantForm = reactive({ title: "", courseName: "", teacher: "", edition: "", maxPrice: "", note: "" });

async function loadPoints() {
  try {
    points.value = (await api.get<{ pickupPoints: PickupPoint[] }>("/api/pickup-points")).pickupPoints;
    if (!sellForm.pickupPointId && points.value.length) sellForm.pickupPointId = String(points.value[0].id);
  } catch {}
}
async function submitSell() {
  error.value = "";
  const price = Number(sellForm.price);
  if (!sellForm.title.trim() || !sellForm.courseName.trim()) { error.value = "请填写教材名称和适用课程"; return; }
  if (!Number.isFinite(price) || price <= 0) { error.value = "请填写正确的售价"; return; }
  busy.value = true;
  try {
    const data = await api.post<Listing>("/api/listings", {
      title: sellForm.title, courseName: sellForm.courseName, teacher: sellForm.teacher, edition: sellForm.edition,
      category: sellForm.category, condition: sellForm.condition, priceCents: Math.round(price * 100),
      originalPriceCents: sellForm.originalPrice ? Math.round(Number(sellForm.originalPrice) * 100) : 0,
      hasNotes: sellForm.hasNotes, pickupPointId: Number(sellForm.pickupPointId), note: sellForm.note,
    });
    notify("教材已发布");
    await router.push(`/listings/${data.id}`);
  } catch (e) { error.value = e instanceof Error ? e.message : "发布失败"; } finally { busy.value = false; }
}
async function submitWant() {
  error.value = "";
  const maxPrice = Number(wantForm.maxPrice);
  if (!wantForm.title.trim() || !wantForm.courseName.trim()) { error.value = "请填写求购教材和课程"; return; }
  if (!Number.isFinite(maxPrice) || maxPrice < 0) { error.value = "请填写正确的心理价"; return; }
  busy.value = true;
  try {
    await api.post("/api/wants", { ...wantForm, maxPriceCents: Math.round(maxPrice * 100) });
    notify("求购已发布");
    await router.push("/");
  } catch (e) { error.value = e instanceof Error ? e.message : "发布失败"; } finally { busy.value = false; }
}

onMounted(() => { void loadPoints(); });
</script>

<template>
  <div class="mx-auto max-w-3xl">
    <h1 class="serif text-3xl font-black">发布</h1>
    <div class="tabs-row mt-4" role="tablist" aria-label="发布类型">
      <button type="button" role="tab" class="tab-pill" :class="{ 'is-active': tab === 'sell' }" @click="tab = 'sell'; error = ''">卖一本旧书</button>
      <button type="button" role="tab" class="tab-pill" :class="{ 'is-active': tab === 'want' }" @click="tab = 'want'; error = ''">发布求购</button>
    </div>

    <form v-if="tab === 'sell'" class="card mt-4 space-y-4 p-5" @submit.prevent="submitSell">
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="block sm:col-span-2"><span class="mb-1 block text-sm font-bold">教材名称 *</span><input v-model="sellForm.title" class="field" maxlength="60" placeholder="如：西方经济学（微观部分）" required /></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">适用课程 *</span><input v-model="sellForm.courseName" class="field" maxlength="40" placeholder="如：西方经济学" required /></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">任课老师</span><input v-model="sellForm.teacher" class="field" maxlength="30" placeholder="如：高鸿业" /></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">版次</span><input v-model="sellForm.edition" class="field" maxlength="30" placeholder="如：第八版" /></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">分类 *</span><select v-model="sellForm.category" class="field"><option v-for="c in meta.categories" :key="c" :value="c">{{ c }}</option></select></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">成色 *</span><select v-model="sellForm.condition" class="field"><option v-for="c in meta.conditions" :key="c" :value="c">{{ c }}</option></select></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">售价（元）*</span><input v-model="sellForm.price" type="number" min="1" step="0.01" class="field" placeholder="如：26.00" required /></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">原价（元，可选）</span><input v-model="sellForm.originalPrice" type="number" min="0" step="0.01" class="field" placeholder="如：59.00" /></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">自提点 *</span><select v-model="sellForm.pickupPointId" class="field" required><option v-for="p in points" :key="p.id" :value="String(p.id)">{{ p.name }}（{{ p.hours }}）</option></select></label>
        <label class="flex items-center gap-2 pt-6 text-sm font-bold"><input v-model="sellForm.hasNotes" type="checkbox" class="size-4 accent-[var(--forest)]" /> 书里有课堂笔记 / 标注</label>
        <label class="block sm:col-span-2"><span class="mb-1 block text-sm font-bold">补充说明（可选）</span><textarea v-model="sellForm.note" class="field" rows="3" maxlength="200" placeholder="如：重点章节有铅笔批注，附课后题答案"></textarea></label>
      </div>
      <p v-if="error" class="rounded-lg border-2 border-[var(--brick)] bg-[#f7dfd8] px-3 py-2 text-sm font-bold text-[#8a2f1d]">{{ error }}</p>
      <button type="submit" class="btn btn-green btn-lg w-full" :disabled="busy">{{ busy ? "发布中…" : "发布旧书" }}</button>
      <p class="text-xs leading-5 text-[var(--muted)]">请勿发布盗版、复印版或代写代考资料；平台仅提供校内信息展示与预定，交易在校内自提点当面完成。</p>
    </form>

    <form v-else class="card mt-4 space-y-4 p-5" @submit.prevent="submitWant">
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="block sm:col-span-2"><span class="mb-1 block text-sm font-bold">求购教材 *</span><input v-model="wantForm.title" class="field" maxlength="60" placeholder="如：会计学原理 第六版" required /></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">适用课程 *</span><input v-model="wantForm.courseName" class="field" maxlength="40" placeholder="如：会计学原理" required /></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">任课老师</span><input v-model="wantForm.teacher" class="field" maxlength="30" placeholder="如：徐晔" /></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">版次</span><input v-model="wantForm.edition" class="field" maxlength="30" placeholder="如：第六版" /></label>
        <label class="block"><span class="mb-1 block text-sm font-bold">心理价（元）*</span><input v-model="wantForm.maxPrice" type="number" min="0" step="0.01" class="field" placeholder="如：18.00" required /></label>
        <label class="block sm:col-span-2"><span class="mb-1 block text-sm font-bold">备注（可选）</span><textarea v-model="wantForm.note" class="field" rows="3" maxlength="160" placeholder="如：无笔记也可以，周末在图书馆自提"></textarea></label>
      </div>
      <p v-if="error" class="rounded-lg border-2 border-[var(--brick)] bg-[#f7dfd8] px-3 py-2 text-sm font-bold text-[#8a2f1d]">{{ error }}</p>
      <button type="submit" class="btn btn-brick btn-lg w-full" :disabled="busy">{{ busy ? "发布中…" : "发布求购" }}</button>
    </form>
  </div>
</template>
