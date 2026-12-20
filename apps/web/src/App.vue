<script setup lang="ts">
import { RouterView } from "vue-router";
import AppHeader from "./components/AppHeader.vue";
import { message, messageType } from "./stores/state";
</script>

<template>
  <div class="min-h-dvh">
    <a class="skip-link" href="#main">跳到主要内容</a>
    <AppHeader />
    <main id="main" class="wrap">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
    <div v-if="message" class="toast-wrap" role="status" aria-live="polite">
      <div class="toast-card" :class="{ 'toast-error': messageType === 'error' }">{{ message }}</div>
    </div>
  </div>
</template>

<style>
.page-enter-active, .page-leave-active { transition: opacity 0.15s ease; }
.page-enter-from, .page-leave-to { opacity: 0; }
</style>
