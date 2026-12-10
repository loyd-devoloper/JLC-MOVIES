<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { parseServerMessage } from '../lib/servers.js'
import { createVidRiftResume, VIDRIFT_ORIGIN } from '../lib/vidrift.js'
import { createBingeResume, BINGE_ORIGIN } from '../lib/bingeapi.js'

// Mount one per source (key it by source.url): the VidRift and BingeAPI resumes run once per load.
const props = defineProps({
  source: { type: Object, required: true },
  title: { type: String, default: 'Player' },
})
const emit = defineEmits(['player-event'])
const frame = ref(null)

const post = (origin) => (m) => frame.value?.contentWindow?.postMessage(m, origin)
const resume =
  props.source.server === 'vidrift'
    ? createVidRiftResume(props.source.resumeAt, post(VIDRIFT_ORIGIN))
    : props.source.server === 'binge'
      ? createBingeResume(props.source.resumeAt, post(BINGE_ORIGIN))
      : null
let timer = null

function stopResume() {
  clearInterval(timer)
  timer = null
}

// VidRift is asked for its state every second; BingeAPI's resume waits for its events instead.
function onLoad() {
  if (!resume?.active || !resume.tick || timer) return
  timer = setInterval(() => {
    if (!resume.tick()) stopResume()
  }, 1000)
}

function onMessage(event) {
  if (!frame.value || event.source !== frame.value.contentWindow) return
  resume?.onMessage(event.data)
  const parsed = parseServerMessage(event.data)
  if (parsed) emit('player-event', parsed)
}

onMounted(() => window.addEventListener('message', onMessage))
onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
  stopResume()
})
</script>

<template>
  <div class="player">
    <iframe
      ref="frame"
      :src="source.url"
      :title="title"
      width="100%"
      height="100%"
      frameborder="0"
      allowfullscreen
      allow="encrypted-media; autoplay *; fullscreen *"
      @load="onLoad"
    />
  </div>
</template>

<style scoped>
.player {
  width: 100%;
  aspect-ratio: 16 / 9;
  max-height: calc(100vh - 120px);
  background: #000;
  border-radius: var(--radius);
  overflow: hidden;
}
iframe { display: block; width: 100%; height: 100%; border: 0; }
</style>
