<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { BookOpen, LogOut, PlusCircle, ShieldCheck, UserRound } from "@lucide/vue";
import { api } from "../services/api";
import { notify, setUser, user } from "../stores/state";

const route = useRoute();
const router = useRouter();
const links = [
  { to: "/", label: "找教材" },
  { to: "/publish", label: "发布" },
  { to: "/me", label: "我的书单" },
  { to: "/operator", label: "运营台" },
];
const isActive = (to: string) => (to === "/" ? route.path === "/" || route.path.startsWith("/listings/") : route.path === to);
const initial = computed(() => (user.value?.displayName || "书").slice(0, 1));
async function logout() {
  try {
    await api.post("/api/auth/logout");
    setUser(null);
    notify("已退出登录");
    if (route.meta.requiresAuth || route.meta.requiresOperator) await router.push("/");
  } catch (e) { notify(e instanceof Error ? e.message : "退出失败", "error"); }
}
</script>

<template>
  <header class="header">
    <div class="header-inner">
      <RouterLink to="/" class="brand">
        <span class="brand-mark"><BookOpen :size="19" :stroke-width="2.4" aria-hidden="true" /></span>
        <span class="serif brand-name">书回</span>
      </RouterLink>
      <nav class="nav" aria-label="主导航">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="nav-link" :class="{ 'is-active': isActive(l.to) }">
          <PlusCircle v-if="l.to === '/publish'" :size="14" aria-hidden="true" />
          <ShieldCheck v-else-if="l.to === '/operator'" :size="14" aria-hidden="true" />
          {{ l.label }}
        </RouterLink>
      </nav>
      <div class="header-right">
        <template v-if="user">
          <RouterLink to="/me" class="user-chip">
            <span class="avatar">{{ initial }}</span>
            <span class="hidden sm:inline">{{ user.displayName }}</span>
          </RouterLink>
          <button type="button" class="btn btn-ghost btn-sm" aria-label="退出登录" @click="logout"><LogOut :size="15" aria-hidden="true" /></button>
        </template>
        <RouterLink v-else to="/login" class="btn btn-green btn-sm"><UserRound :size="15" aria-hidden="true" /> 登录 / 注册</RouterLink>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header { position: sticky; top: 0; z-index: 40; background: rgba(255, 253, 247, 0.94); border-bottom: 2px solid var(--ink); backdrop-filter: blur(8px); }
.header-inner { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.4rem; max-width: 1180px; margin: 0 auto; padding: 0.65rem 1rem; }
@media (min-width: 768px) { .header-inner { padding: 0.7rem 1.5rem; } }
.brand { display: inline-flex; align-items: center; gap: 0.5rem; color: var(--ink); text-decoration: none; }
.brand-mark { display: inline-flex; align-items: center; justify-content: center; width: 2.2rem; height: 2.2rem; border: 2px solid var(--ink); border-radius: 0.55rem; background: var(--forest); color: #fff; }
.brand-name { font-size: 1.45rem; font-weight: 900; letter-spacing: 0.08em; }
.nav { order: 3; display: flex; flex: 1 1 100%; gap: 0.15rem; overflow-x: auto; }
@media (min-width: 768px) { .nav { order: 0; flex: 1 1 auto; overflow: visible; } }
.nav-link { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.42rem 0.7rem; border-radius: 0.5rem; color: var(--muted); font-size: 0.86rem; font-weight: 700; text-decoration: none; white-space: nowrap; }
.nav-link:hover { background: rgba(29, 77, 59, 0.08); color: var(--ink); }
.nav-link.is-active { background: var(--forest); color: #fff; }
.header-right { display: flex; align-items: center; gap: 0.4rem; margin-left: auto; }
.user-chip { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.25rem 0.55rem 0.25rem 0.3rem; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper-2); color: var(--ink); font-size: 0.8rem; font-weight: 700; text-decoration: none; }
.avatar { display: inline-flex; align-items: center; justify-content: center; width: 1.65rem; height: 1.65rem; border-radius: 999px; background: var(--forest); color: #fff; font-size: 0.76rem; font-weight: 800; }
</style>
