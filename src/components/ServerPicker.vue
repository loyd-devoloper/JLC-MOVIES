<script setup>
import { computed } from 'vue'
import { serverChoices } from '../lib/servers.js'

const props = defineProps({
  type: { type: String, required: true },
  current: { type: String, required: true },
})
const emit = defineEmits(['pick'])
const choices = computed(() => serverChoices(props.type))

function pick(key) {
  if (key !== props.current) emit('pick', key)
}
</script>

<template>
  <div class="servers" role="group" aria-label="Server">
    <span class="label">Server</span>
    <button
      v-for="s in choices"
      :key="s.key"
      type="button"
      :class="['chip', { active: s.key === current }]"
      :aria-pressed="s.key === current"
      @click="pick(s.key)"
    >{{ s.label }}</button>
  </div>
</template>

<style scoped>
.servers { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.label { color: var(--muted); font-size: 0.9rem; margin-right: 2px; }
.chip {
  padding: 5px 14px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface-2);
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 600;
}
.chip:hover { border-color: var(--accent); }
.chip.active { background: var(--accent); border-color: var(--accent); color: #fff; cursor: default; }
</style>
