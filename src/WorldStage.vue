<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import DayPanel from './DayPanel.vue'
import FlatDialog from './FlatDialog.vue'
import NightPanel from './NightPanel.vue'
import SiteHeader from './SiteHeader.vue'
import { DAYLIGHT, DayHouse } from './day'
import { FLATS, FREE_FLATS, findFlat, formatNumber, type Flat } from './flats'
import { HOUSE_BOX, NightHouse, SHAPES } from './house'
import { loadDetail, loadNight } from './pictures'
import { destination, openFlat, openId, rooms } from './state'
import type { Season } from './sun'
import { HOUSE_SHARE, PICTURE, fitInto, homeView, isWide, type Box, type View } from './view'

/** The night gives way to the day between these two points of the scroll. */
const DAWN = { from: 0.16, to: 0.66 }
const FIRST_LIGHT = 12
const LATE_MORNING = 10 * 60 + 40
const MILLION = 1_000_000
const HOUSE_MARGIN = 70
/** On a phone the light falls this far, in pixels, before it becomes the panel. */
const BEAM_LENGTH = 58
const TEXT_GAP = 18

const world = useTemplateRef<HTMLElement>('world')
const stage = useTemplateRef<HTMLElement>('stage')
const nightCanvas = useTemplateRef<HTMLCanvasElement>('nightCanvas')
const dayCanvas = useTemplateRef<HTMLCanvasElement>('dayCanvas')

let night: NightHouse | null = null
let day: DayHouse | null = null

const progress = ref(0)
const home = ref<View>({ x: 0, y: 0, scale: 0.5 })
const screen = ref({ width: 1440, height: 900 })
/** How wide the texts beside the house can be. */
const room = computed(
  () => home.value.x + (HOUSE_BOX.x + HOUSE_MARGIN) * home.value.scale - TEXT_GAP,
)
const isReady = ref(false)
const hasArrived = ref(false)
const lampBox = ref<Box | null>(null)
const pointed = ref<number | null>(null)

const season = ref<Season>('summer')
/** Set once the visitor moves the sun; until then the scroll moves it. */
const chosenMinute = ref<number | null>(null)

const reveal = computed(() =>
  Math.min(1, Math.max(0, (progress.value - DAWN.from) / (DAWN.to - DAWN.from))),
)
const isDay = computed(() => reveal.value > 0.5)

const minute = computed(() => {
  const { from, to } = DAYLIGHT[season.value]
  if (chosenMinute.value !== null) return Math.min(to, Math.max(from, chosenMinute.value))
  return from + FIRST_LIGHT + (LATE_MORNING - from - FIRST_LIGHT) * reveal.value
})

const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ------------------------------------------------------------------ lamps

const levelOf = (flat: Flat): number => {
  if (!flat.sold) return flat.id === openId.value ? 1 : 0
  if (openId.value !== null) return 0
  return rooms.value === null ? 1 : 0.12
}

const applyLights = (pace = 160): void => {
  if (!isReady.value) return
  for (const flat of FLATS) {
    // Its own switch lights the open flat
    if (flat.id !== openId.value) night?.light(flat.id, levelOf(flat), 'fade', pace)
  }
}

const timers: number[] = []

/** The evening begins: people come home one after another. */
const switchOnEvening = (): void => {
  const sold = FLATS.filter((flat) => flat.sold)
  if (isCalm) {
    isReady.value = true
    applyLights()
    return
  }
  sold.forEach((flat, index) => {
    const order = (index * 11) % sold.length
    timers.push(
      window.setTimeout(() => night?.light(flat.id, levelOf(flat), 'switch'), 150 + order * 75),
    )
  })
  timers.push(window.setTimeout(() => (isReady.value = true), 300 + sold.length * 75))
}

watch([rooms, isReady], () => applyLights())

// ------------------------------------------------------------------ camera

const panelWidth = (): number => Math.min(660, Math.max(460, screen.value.width * 0.45))

const closeUp = (id: number): View => {
  const { width, height } = screen.value
  const box = SHAPES[id - 1]?.box ?? HOUSE_BOX
  const frame = isWide(screen.value)
    ? { x: 40, y: 90, width: width - panelWidth() - 140, height: height - 180 }
    : { x: 20, y: 18, width: width - 40, height: height * HOUSE_SHARE - 18 - BEAM_LENGTH }
  return fitInto(box, frame, 2.3)
}

const onScreen = (box: Box, view: View): Box => ({
  x: view.x + box.x * view.scale,
  y: view.y + box.y * view.scale,
  width: box.width * view.scale,
  height: box.height * view.scale,
})

/** Where the page was before a flat was opened from further down. */
let returnTo: number | null = null

watch(openId, async (id, before) => {
  if (!night) return
  hasArrived.value = false
  pointed.value = null

  if (id === null) {
    applyLights(260)
    const next = destination.value
    if (next !== null || returnTo !== null) {
      await night.flyTo(home.value, 0)
      if (next !== null) {
        const part = document.getElementById(next)
        part?.scrollIntoView({ behavior: 'instant' })
        part?.focus({ preventScroll: true })
      } else window.scrollTo({ top: returnTo ?? 0, behavior: 'instant' })
      destination.value = null
      returnTo = null
    } else await night.flyTo(home.value, 700)
    return
  }

  if (before === null && window.scrollY > 0) {
    returnTo = window.scrollY
    window.scrollTo({ top: world.value?.offsetTop ?? 0, behavior: 'instant' })
  }
  night.light(id, 1, 'switch')
  applyLights(220)
  const view = closeUp(id)
  const box = SHAPES[id - 1]?.box ?? HOUSE_BOX
  const arrived = await night.flyTo(view, before === null ? 950 : 750)
  if (!arrived) return
  lampBox.value = onScreen(box, view)
  hasArrived.value = true
})

// ------------------------------------------------------------------ size and scroll

const measure = (): void => {
  const node = stage.value
  if (!node || !night || !day) return
  const { clientWidth: width, clientHeight: height } = node
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  screen.value = { width, height }

  const texts = [...node.querySelectorAll<HTMLElement>('[data-above-house]')]
  const top = Math.max(...texts.map((text) => text.offsetTop + text.offsetHeight), 0) + 18
  home.value = homeView(screen.value, HOUSE_BOX, top)

  night.resize(width, height, ratio)
  day.resize(width, height, ratio)
  day.view = home.value
  day.show(minute.value)

  if (openId.value === null) void night.flyTo(home.value, 0)
  else {
    const view = closeUp(openId.value)
    void night.flyTo(view, 0)
    lampBox.value = onScreen(SHAPES[openId.value - 1]?.box ?? HOUSE_BOX, view)
  }
}

const readScroll = (): void => {
  const node = world.value
  if (!node) return
  const length = node.offsetHeight - window.innerHeight
  progress.value = Math.min(1, Math.max(0, (window.scrollY - node.offsetTop) / length))
}

watch(minute, (value) => day?.show(value))
watch(season, (value) => {
  day?.load(value).catch((error: unknown) => console.warn('A picture of the day is missing', error))
})
let watcher: ResizeObserver | null = null

onMounted(async () => {
  if (!nightCanvas.value || !dayCanvas.value || !stage.value) return
  const isSmall = window.innerWidth < 700
  night = new NightHouse(nightCanvas.value, { calm: isCalm })
  day = new DayHouse(dayCanvas.value, { small: isSmall })
  readScroll()
  watcher = new ResizeObserver(measure)
  watcher.observe(stage.value)
  window.addEventListener('scroll', readScroll, { passive: true })
  await document.fonts.ready
  measure()

  const density = home.value.scale * Math.min(window.devicePixelRatio, 2)
  // The page works without the pictures: the list below has every flat
  const warn = (error: unknown): void => console.warn('A picture of the house is missing', error)

  try {
    night.setPicture(await loadNight(density))
    switchOnEvening()
    if (openId.value !== null) void openFromLink(openId.value)
  } catch (error) {
    warn(error)
  }
  void loadDetail().then((layer) => night?.setDetail(layer), warn)
  void day.load(season.value).catch(warn)
})

const openFromLink = async (id: number): Promise<void> => {
  applyLights()
  night?.light(id, 1, 'switch')
  const view = closeUp(id)
  if (!(await night?.flyTo(view, 1100))) return
  lampBox.value = onScreen(SHAPES[id - 1]?.box ?? HOUSE_BOX, view)
  hasArrived.value = true
}

onUnmounted(() => {
  watcher?.disconnect()
  window.removeEventListener('scroll', readScroll)
  timers.forEach((timer) => window.clearTimeout(timer))
  night?.stop()
  day?.stop()
})

// ------------------------------------------------------------------ windows to point at

const points = (corners: number[]): string => {
  const pairs: string[] = []
  for (let i = 0; i < corners.length; i += 2) {
    pairs.push(
      `${((corners[i] ?? 0) * PICTURE.width).toFixed(1)},${((corners[i + 1] ?? 0) * PICTURE.height).toFixed(1)}`,
    )
  }
  return pairs.join(' ')
}

const outlines = SHAPES.map((shape) => shape.outlines.map(points))
const outlinesOf = (id: number): string[] => outlines[id - 1] ?? []
const soldFlats = FLATS.filter((flat) => flat.sold)

const describe = (flat: Flat): string =>
  `${flat.id}-kvartira, ${flat.rooms} xonali, ${flat.floor}-qavat, ${formatNumber(flat.price / MILLION)} million so‘m`

const soldPointed = ref<number | null>(null)

const tag = computed(() => {
  const id = pointed.value ?? soldPointed.value
  const flat = findFlat(id)
  const shape = SHAPES[(id ?? 0) - 1]
  if (!flat || !shape || openId.value !== null) return null
  const box = onScreen(shape.box, home.value)
  const middle = box.x + box.width / 2
  return {
    flat,
    left: Math.min(screen.value.width - 130, Math.max(130, middle)),
    top: box.y,
  }
})
</script>

<template>
  <section ref="world" class="world" aria-label="Uy">
    <div
      ref="stage"
      class="stage"
      :class="{ 'is-open': openId !== null }"
      :style="{ '--room': `calc(${room.toFixed(0)}px - var(--side))` }"
    >
      <div class="night" :inert="isDay || openId !== null">
        <canvas ref="nightCanvas" aria-hidden="true" />

        <svg
          class="windows"
          :viewBox="`0 0 ${PICTURE.width} ${PICTURE.height}`"
          :width="PICTURE.width"
          :height="PICTURE.height"
          :style="{ transform: `translate(${home.x}px, ${home.y}px) scale(${home.scale})` }"
          role="group"
          aria-label="Bo‘sh kvartiralar derazalari"
        >
          <g
            v-for="flat in soldFlats"
            :key="flat.id"
            class="sold"
            aria-hidden="true"
            @pointerenter="soldPointed = flat.id"
            @pointerleave="soldPointed = null"
          >
            <polygon v-for="shape in outlinesOf(flat.id)" :key="shape" :points="shape" />
          </g>
          <g
            v-for="flat in FREE_FLATS"
            :key="flat.id"
            class="free"
            :class="{ wanted: rooms === flat.rooms }"
            role="button"
            tabindex="0"
            :aria-label="describe(flat)"
            @pointerenter="pointed = flat.id"
            @pointerleave="pointed = null"
            @focus="pointed = flat.id"
            @blur="pointed = null"
            @click="openFlat(flat.id)"
            @keydown.enter.prevent="openFlat(flat.id)"
            @keydown.space.prevent="openFlat(flat.id)"
          >
            <polygon v-for="shape in outlinesOf(flat.id)" :key="shape" :points="shape" />
          </g>
        </svg>

        <p
          v-if="tag"
          class="tag"
          :class="{ dull: tag.flat.sold }"
          :style="{ left: `${tag.left}px`, top: `${tag.top}px` }"
          aria-hidden="true"
        >
          <template v-if="tag.flat.sold">Sotilgan</template>
          <template v-else>
            <b>{{ tag.flat.rooms }} xonali, {{ tag.flat.floor }}-qavat</b>
            {{ formatNumber(tag.flat.price / MILLION) }} mln so‘m
          </template>
        </p>

        <div class="front">
          <SiteHeader />
          <NightPanel />
        </div>
      </div>

      <div
        class="day"
        :class="{ 'is-hidden': reveal === 0, 'is-whole': reveal === 1 }"
        :style="{ '--reveal': reveal }"
        :inert="!isDay || openId !== null"
      >
        <canvas ref="dayCanvas" aria-hidden="true" />
        <SiteHeader is-day />
        <DayPanel v-model:season="season" v-model:chosen="chosenMinute" :minute="minute" />
      </div>

      <FlatDialog
        :lamp="hasArrived ? lampBox : null"
        :screen="screen"
        :panel="isWide(screen) ? panelWidth() : null"
      />
    </div>
  </section>
</template>

<style scoped>
.world {
  height: 280vh;
  height: 280svh;
}

.stage {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100svh;
  min-height: 560px;
  overflow: hidden;
  background: var(--night);
}

.night,
.day {
  position: absolute;
  inset: 0;
  isolation: isolate;
}

.night {
  color: #fff;
}

.day {
  color: var(--cobalt);
  background: var(--sun);
  /* Not a circular clip-path: with a very large one Chromium leaves the canvas below undrawn */
  mask-image: radial-gradient(
    circle at 86% 14%,
    #000 calc(var(--reveal) * 160vmax - 1px),
    transparent calc(var(--reveal) * 160vmax)
  );
}

.is-hidden {
  visibility: hidden;
}

.is-whole {
  mask-image: none;
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.windows {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
  overflow: visible;
}

.windows polygon {
  fill: transparent;
  stroke: transparent;
  stroke-width: 7;
  stroke-linejoin: round;
}

.windows g {
  outline: none;
}

.free {
  cursor: pointer;
}

.free.wanted polygon,
.free:hover polygon {
  stroke: var(--sun);
}

.free:focus-visible polygon {
  stroke: #fff;
}

.is-open .windows,
.is-open .tag {
  visibility: hidden;
}

.front {
  position: relative;
  z-index: 1;
  transition: opacity 0.35s;
}

.is-open .front {
  opacity: 0;
}

.tag {
  position: absolute;
  z-index: 2;
  display: grid;
  width: max-content;
  margin: 0;
  padding: 0.6rem 0.95rem 0.7rem;
  border-radius: 0.9rem 0.9rem 0.9rem 0.2rem;
  color: var(--cobalt);
  font-size: 0.95rem;
  line-height: 1.3;
  background: var(--sun);
  transform: translate(-1.2rem, calc(-100% - 0.5rem));
  pointer-events: none;
}

.tag b {
  font-weight: 650;
}

.tag.dull {
  background: #fff;
}

@media (prefers-reduced-motion: reduce) {
  .front {
    transition: none;
  }
}
</style>
