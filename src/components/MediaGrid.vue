<script setup>
import MediaCard from './MediaCard.vue'

defineProps({
  cards: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
})
</script>

<template>
  <div class="grid" :aria-busy="loading">
    <template v-if="loading">
      <div v-for="n in 12" :key="n" class="skeleton" />
    </template>
    <MediaCard v-for="card in cards" v-else :key="`${card.type}-${card.id}`" :card="card" />
  </div>
</template>
