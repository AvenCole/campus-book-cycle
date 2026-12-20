<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { LogIn, UserPlus } from "@lucide/vue";
import { api } from "../services/api";
import { meta, notify, setUser, user } from "../stores/state";
import type { User } from "../types";

const route = useRoute();
const router = useRouter();
const mode = ref<"login" | "register">("login");
const busy = ref(false);
const error = ref("");
const loginForm = reactive({ username: "", password: "" });
const regForm = reactive({ username: "", displayName: "", contact: "", password: "" });
const redirectTarget = computed(() => {
  const t = typeof route.query.redirect === "string" ? route.query.redirect : "";
  return t.startsWith("/") && !t.startsWith("//") ? t : "";
});
function fillDemo(role: "student" | "operator", silent = false) {
  mode.value = "login"; error.value = "";
  const acc = role === "operator" ? meta.value.demo.operator : meta.value.demo.student;
  loginForm.username = acc.username;
  loginForm.password = acc.password || meta.value.demo.password;
  if (!silent) notify(role === "operator" ? "已填入运营账号" : "已填入学生账号");
}
async function submitLogin() {
  if (busy.value) return; error.value = ""; busy.value = true;
  try {
    const data = await api.post<{ user: User }>("/api/auth/login", loginForm);
    setUser(data.user); notify(`欢迎回来，${data.user.displayName}`);
    if (redirectTarget.value) await router.push(redirectTarget.value);
    else await router.push(data.user.role === "operator" ? "/operator" : "/");
  } catch (e) { error.value = e instanceof Error ? e.message : "登录失败"; } finally { busy.value = false; }
}
async function submitRegister() {
  if (busy.value) return; error.value = "";
  if (regForm.password.length < 6) { error.value = "密码至少 6 位"; return; }
  busy.value = true;
  try {
    const data = await api.post<{ user: User }>("/api/auth/register", regForm);
    setUser(data.user); notify("注册成功");
    await router.push(redirectTarget.value || "/");
  } catch (e) { error.value = e instanceof Error ? e.message : "注册失败"; } finally { busy.value = false; }
}
onMounted(() => { if (route.query.role === "operator") fillDemo("operator", true); });
</script>

<template>
  <div class="mx-auto max-w-xl">
    <h1 class="serif text-center text-3xl font-black">登录书回</h1>

    <div v-if="user" class="card mt-5 p-6 text-center">
      <p class="text-lg font-black">你已登录为 {{ user.displayName }}</p>
      <div class="mt-4 flex flex-wrap justify-center gap-2">
        <RouterLink to="/" class="btn btn-green">去找教材</RouterLink>
        <RouterLink v-if="user.role === 'operator'" to="/operator" class="btn btn-paper">进入运营台</RouterLink>
        <RouterLink v-else to="/me" class="btn btn-paper">我的书单</RouterLink>
      </div>
    </div>

    <template v-else>
      <section class="card mt-5 p-4 sm:p-5" aria-label="体验账号">
        <div class="flex items-center justify-between gap-2">
          <h2 class="serif text-lg font-black">体验账号</h2>
          <span class="font-num text-[11px] text-[var(--muted)]">密码 {{ meta.demo.password }}</span>
        </div>
        <div class="mt-3 grid gap-2.5 sm:grid-cols-2">
          <div class="demo-card">
            <span class="chip chip-green self-start">学生端</span>
            <p class="mt-2 text-sm font-extrabold">{{ meta.demo.student.displayName }} · <span class="font-num">{{ meta.demo.student.username }}</span></p>
            <button type="button" class="btn btn-green btn-sm mt-2.5 w-full" @click="fillDemo('student')">一键填入学生账号</button>
          </div>
          <div class="demo-card">
            <span class="chip chip-brick self-start">运营端</span>
            <p class="mt-2 text-sm font-extrabold">{{ meta.demo.operator.displayName }} · <span class="font-num">{{ meta.demo.operator.username }}</span></p>
            <button type="button" class="btn btn-paper btn-sm mt-2.5 w-full" @click="fillDemo('operator')">一键填入运营账号</button>
          </div>
        </div>
      </section>

      <section class="card mt-4 overflow-hidden">
        <div class="seg">
          <button type="button" class="seg-btn" :class="{ 'is-active': mode === 'login' }" @click="mode = 'login'; error = ''"><LogIn :size="15" aria-hidden="true" /> 登录</button>
          <button type="button" class="seg-btn" :class="{ 'is-active': mode === 'register' }" @click="mode = 'register'; error = ''"><UserPlus :size="15" aria-hidden="true" /> 注册</button>
        </div>
        <form v-if="mode === 'login'" class="space-y-3.5 p-5" @submit.prevent="submitLogin">
          <label class="block"><span class="mb-1 block text-sm font-bold">用户名</span><input v-model="loginForm.username" class="field" placeholder="如 linyue / suhe" autocomplete="username" required /></label>
          <label class="block"><span class="mb-1 block text-sm font-bold">密码</span><input v-model="loginForm.password" type="password" class="field" placeholder="请输入密码" autocomplete="current-password" required /></label>
          <p v-if="error" class="rounded-lg border-2 border-[var(--brick)] bg-[#f7dfd8] px-3 py-2 text-sm font-bold text-[#8a2f1d]">{{ error }}</p>
          <button type="submit" class="btn btn-green btn-lg w-full" :disabled="busy">{{ busy ? "登录中…" : "登录" }}</button>
        </form>
        <form v-else class="space-y-3.5 p-5" @submit.prevent="submitRegister">
          <label class="block"><span class="mb-1 block text-sm font-bold">用户名</span><input v-model="regForm.username" class="field" placeholder="字母开头，3—20 位字母数字下划线" required /></label>
          <label class="block"><span class="mb-1 block text-sm font-bold">昵称</span><input v-model="regForm.displayName" class="field" maxlength="20" placeholder="同学们怎么称呼你" required /></label>
          <label class="block"><span class="mb-1 block text-sm font-bold">联系方式（可选）</span><input v-model="regForm.contact" class="field" maxlength="40" placeholder="如：微信 xxx，仅卖家确认后可见" /></label>
          <label class="block"><span class="mb-1 block text-sm font-bold">密码</span><input v-model="regForm.password" type="password" class="field" minlength="6" placeholder="至少 6 位" autocomplete="new-password" required /></label>
          <p v-if="error" class="rounded-lg border-2 border-[var(--brick)] bg-[#f7dfd8] px-3 py-2 text-sm font-bold text-[#8a2f1d]">{{ error }}</p>
          <button type="submit" class="btn btn-brick btn-lg w-full" :disabled="busy">{{ busy ? "注册中…" : "注册" }}</button>
        </form>
      </section>
      <p class="mt-4 text-center text-xs"><RouterLink to="/" class="font-bold text-[var(--forest)] underline">先回首页逛逛</RouterLink></p>
    </template>
  </div>
</template>

<style scoped>
.demo-card { display: flex; flex-direction: column; padding: 0.8rem; border: 2px solid rgba(29, 42, 34, 0.2); border-radius: 0.8rem; background: #fbf7ec; }
.seg { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem; padding: 0.5rem; background: #eae4d3; border-bottom: 2px solid var(--ink); }
.seg-btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; height: 2.5rem; border: 2px solid transparent; border-radius: 0.6rem; background: transparent; color: var(--muted); font-size: 0.86rem; font-weight: 700; cursor: pointer; }
.seg-btn.is-active { background: var(--paper-2); color: var(--ink); border-color: var(--ink); box-shadow: 2px 2px 0 0 var(--ink); }
</style>
