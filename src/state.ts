import { computed, ref } from 'vue'
import { FREE_FLATS, findFlat, freeWith } from './flats'
import { FIRST_SHARE, MONTHS, splitPrice } from './payment'

/** How many rooms the visitor is looking for. `null`: any number. */
export const rooms = ref<number | null>(null)
export const matching = computed(() => freeWith(rooms.value))

/** The flat whose lamp is on and whose panel is open. */
export const openId = ref<number | null>(null)

/** The part of the page to show once the open flat has closed. */
export const destination = ref<string | null>(null)

/** The flat the calculator and the visit form talk about: the last one looked at. */
export const chosenId = ref(FREE_FLATS[0]?.id ?? 1)
export const chosen = computed(() => findFlat(chosenId.value) ?? FREE_FLATS[0]!)

export const share = ref<number>(FIRST_SHARE.start)
export const months = ref<number>(MONTHS.start)
export const payment = computed(() => splitPrice(chosen.value.price, share.value, months.value))

const HASH = /^#kvartira-(\d+)$/

const flatInAddress = (): number | null => {
  const id = Number(HASH.exec(window.location.hash)?.[1] ?? 0)
  const flat = findFlat(id)
  return flat && !flat.sold ? id : null
}

const show = (id: number | null): void => {
  openId.value = id
  if (id !== null) chosenId.value = id
}

/** Opening a flat adds a step to the history, so the phone's back button closes it. */
export const openFlat = (id: number): void => {
  const url = `#kvartira-${id}`
  if (openId.value === null) window.history.pushState({ flat: id }, '', url)
  else window.history.replaceState(window.history.state, '', url)
  show(id)
}

export const closeFlat = (): void => {
  if (openId.value === null) return
  const state = window.history.state as { flat?: number } | null
  // Opened from a link: there is no earlier step of ours to go back to
  if (state?.flat === undefined) {
    window.history.replaceState(null, '', window.location.pathname)
    show(null)
  } else window.history.back()
}

/** Closes the flat and takes the visitor to another part of the page. */
export const leaveTo = (id: string): void => {
  window.history.replaceState(null, '', `#${id}`)
  destination.value = id
  show(null)
}

/** Follows the address: a shared link opens its flat, back and forward work. */
export const followAddress = (): (() => void) => {
  const sync = (): void => show(flatInAddress())
  if (flatInAddress() !== null) sync()
  window.addEventListener('popstate', sync)
  return () => window.removeEventListener('popstate', sync)
}
