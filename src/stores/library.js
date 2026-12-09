import { reactive } from 'vue'

const PROGRESS_KEY = 'sinehan:progress'
const LIST_KEY = 'sinehan:list'
const MAX_PROGRESS = 50
const FINISHED_RATIO = 0.95

const keyOf = (type, id) => `${type}-${id}`

function readArray(storage, key) {
  try {
    const value = JSON.parse(storage?.getItem(key) ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function write(storage, key, value) {
  try {
    storage?.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or blocked: keep working in memory.
  }
}

/**
 * Continue Watching + My List, kept in localStorage.
 */
export function createLibrary(storage) {
  const state = reactive({
    progress: readArray(storage, PROGRESS_KEY),
    list: readArray(storage, LIST_KEY),
  })

  const saveProgress = () => write(storage, PROGRESS_KEY, state.progress)
  const saveList = () => write(storage, LIST_KEY, state.list)

  function getProgress(type, id) {
    return state.progress.find((e) => e.key === keyOf(type, id))
  }

  function removeProgress(type, id) {
    state.progress = state.progress.filter((e) => e.key !== keyOf(type, id))
    saveProgress()
  }

  function store(entry) {
    const key = keyOf(entry.type, entry.id)
    const others = state.progress.filter((e) => e.key !== key)
    state.progress = [{ ...entry, key, updatedAt: Date.now() }, ...others].slice(0, MAX_PROGRESS)
    saveProgress()
  }

  function finish(entry, next = null) {
    if (next) store({ ...entry, ...next, currentTime: 0, duration: 0 })
    else removeProgress(entry.type, entry.id)
  }

  function updateProgress(entry, next = null) {
    if (entry.duration > 0 && entry.currentTime / entry.duration >= FINISHED_RATIO) {
      finish(entry, next)
    } else {
      store(entry)
    }
  }

  function inList(type, id) {
    return state.list.some((c) => c.type === type && c.id === id)
  }

  function toggleList(card) {
    if (inList(card.type, card.id)) {
      state.list = state.list.filter((c) => !(c.type === card.type && c.id === card.id))
    } else {
      state.list = [card, ...state.list]
    }
    saveList()
  }

  return { state, getProgress, updateProgress, finish, removeProgress, inList, toggleList }
}

export const library = createLibrary(globalThis.localStorage)
