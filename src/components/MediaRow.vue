<script setup>
import MediaCard from './MediaCard.vue'

defineProps({
  title: { type: String, required: true },
  cards: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  to: { type: [String, Object], default: '' },
})
</script>

<template>
  <section>
    <div class="row-head">
      <h2 class="section-title">{{ title }}</h2>
      <RouterLink v-if="to" :to="to" class="see-all">See all →</RouterLink>
    </div>
    <div v-if="error" class="state error">{{ error }}</div>
    <div v-else-if="loading" class="row" aria-busy="true">
      <div v-for="n in 8" :key="n" class="skeleton" />
    </div>
    <div v-else class="row">
      <slot>
        <MediaCard v-for="card in cards" :key="`${card.type}-${card.id}`" :card="card" />
      </slot>
    </div>
  </section>
</template>

<style scoped>
.row-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
.see-all { color: var(--muted); font-size: 0.9rem; font-weight: 600; }
.see-all:hover { color: var(--accent); }
</style>
