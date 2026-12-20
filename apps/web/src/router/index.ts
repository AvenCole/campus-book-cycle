import { createRouter, createWebHashHistory } from "vue-router";
import { notify, user } from "../stores/state";

const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: "/", name: "home", component: () => import("../pages/HomePage.vue"), meta: { title: "首页" } },
    { path: "/listings/:id", name: "listing", component: () => import("../pages/ListingPage.vue"), meta: { title: "教材详情" } },
    { path: "/publish", name: "publish", component: () => import("../pages/PublishPage.vue"), meta: { title: "发布", requiresAuth: true } },
    { path: "/me", name: "me", component: () => import("../pages/MyPage.vue"), meta: { title: "我的书单", requiresAuth: true } },
    { path: "/login", name: "login", component: () => import("../pages/LoginPage.vue"), meta: { title: "登录 / 注册" } },
    { path: "/operator", name: "operator", component: () => import("../pages/OperatorPage.vue"), meta: { title: "运营台", requiresAuth: true, requiresOperator: true } },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});
router.beforeEach((to) => {
  if (to.meta.title) document.title = `${to.meta.title} · 书回`;
  if (to.meta.requiresAuth && !user.value) return { path: "/login", query: { redirect: to.fullPath } };
  if (to.meta.requiresOperator && user.value?.role !== "operator") {
    if (user.value) { notify("运营台需要用运营账号登录", "error"); return { path: "/" }; }
    return { path: "/login", query: { redirect: to.fullPath, role: "operator" } };
  }
  return true;
});
export default router;
