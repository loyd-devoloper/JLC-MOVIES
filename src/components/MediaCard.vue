<script setup>
import { computed } from 'vue'

const props = defineProps({
  card: { type: Object, required: true },
  subtitle: { type: String, default: '' },
  to: { type: String, default: '' },
  progress: { type: Number, default: 0 },
})

const link = computed(() => props.to || `/${props.card.type}/${props.card.id}`)
const meta = computed(() => props.subtitle || [props.card.year, props.card.rating ? `★ ${props.card.rating}` : ''].filter(Boolean).join(' · '))
</script>

<template>
  <RouterLink :to="link" class="card" :title="card.title">
    <div class="poster">
      <img v-if="card.poster" :src="card.poster" :alt="card.title" loading="lazy" />
      <div v-else class="placeholder">{{ card.title }}</div>
      <div v-if="progress > 0" class="bar"><span :style="{ width: `${Math.min(100, progress * 100)}%` }" /></div>
    </div>
    <div class="title">{{ card.title }}</div>
    <div v-if="meta" class="meta">{{ meta }}</div>
  </RouterLink>
</template>

<style scoped>
.card { display: block; min-width: 0; }
.poster {
  position: relative;
  aspect-ratio: 2 / 3;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--surface);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.card:hover .poster, .card:focus-visible .poster {
  transform: translateY(-3px);
  box-shadow: 0 0 0 2px var(--accent);
}
.poster img { width: 100%; height: 100%; object-fit: cover; }
.placeholder {
  display: grid;
  place-items: center;
  height: 100%;
  padding: 12px;
  text-align: center;
  color: var(--muted);
  font-size: 0.9rem;
}
.bar { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: rgba(0, 0, 0, 0.6); }
.bar span { display: block; height: 100%; background: var(--accent); }
.title {
  margin-top: 8px;
  font-size: 0.92rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.meta { font-size: 0.8rem; color: var(--muted); }
@media (prefers-reduced-motion: reduce) { .poster { transition: none; } }
</style>
