import { reactive } from 'vue'
import { serverOf } from '../lib/servers.js'

const SERVER_KEY = 'sinehan:server'

/** The last server the user picked, remembered in localStorage. */
export function createServerPref(storage) {
  let stored = null
  try {
    stored = storage?.getItem(SERVER_KEY) ?? null
  } catch {
    // Storage blocked: start from the default.
  }
  const state = reactive({ current: serverOf(stored) })

  function set(key) {
    state.current = serverOf(key)
    try {
      storage?.setItem(SERVER_KEY, state.current)
    } catch {
      // Storage full or blocked: keep working in memory.
    }
  }

  return { state, set }
}

export const serverPref = createServerPref(globalThis.localStorage)
