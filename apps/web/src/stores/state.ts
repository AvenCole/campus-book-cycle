import { computed, ref } from "vue";
import { api } from "../services/api";
import type { Meta, Stats, User } from "../types";

export const user = ref<User | null>(null);
export const meta = ref<Meta>({ appName: "书回", demo: { student: { username: "linyue", displayName: "林悦", password: "" }, operator: { username: "suhe", displayName: "苏禾", password: "" }, password: "" }, categories: [], conditions: [] });
export const stats = ref<Stats | null>(null);
export const ready = ref(false);
export const message = ref("");
export const messageType = ref<"success" | "error">("success");
export const isOperator = computed(() => user.value?.role === "operator");
let timer: number | undefined;

export function notify(text: string, type: "success" | "error" = "success") {
  message.value = text; messageType.value = type;
  if (timer) window.clearTimeout(timer);
  timer = window.setTimeout(() => { if (message.value === text) message.value = ""; }, 4000);
}
export async function refreshStats() { try { stats.value = await api.get<Stats>("/api/stats"); } catch {} }
export async function initialize() {
  try { meta.value = await api.get<Meta>("/api/meta"); } catch (e) { notify(e instanceof Error ? e.message : "初始化失败", "error"); }
  try { const me = await api.get<{ user: User | null }>("/api/auth/me"); user.value = me.user; } catch { user.value = null; }
  await refreshStats(); ready.value = true;
}
export function setUser(next: User | null) { user.value = next; void refreshStats(); }
export function yuan(cents: number | null | undefined) { return `¥${(Number(cents || 0) / 100).toFixed(2)}`; }
export function moneyInput(cents: number | null | undefined) { return ((Number(cents || 0)) / 100).toFixed(2); }
export function formatTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return "—";
  const s = new Date(d.getTime() + 8 * 3600 * 1000).toISOString();
  return `${s.slice(5, 7)}-${s.slice(8, 10)} ${s.slice(11, 16)}`;
}
export function statusLabel(status: string) {
  const map: Record<string, string> = { available: "在售", reserved: "已预定", sold: "已售出", off: "已下架", open: "求购中", closed: "已关闭", pending: "待卖家确认", confirmed: "待自提", completed: "已完成", cancelled: "已取消" };
  return map[status] || status;
}
export function statusChip(status: string) {
  if (["available", "open", "completed"].includes(status)) return "chip-green";
  if (["pending", "reserved", "confirmed"].includes(status)) return "chip-gold";
  if (["off", "closed", "cancelled"].includes(status)) return "chip-muted";
  return "chip-brick";
}
