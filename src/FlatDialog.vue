<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import FlatPlan from './FlatPlan.vue'
import { findFlat, formatArea, formatNumber, neighbour, sidesOf } from './flats'
import { closeFlat, destination, leaveTo, openFlat, openId, payment, share } from './state'
import { DAY_OF, duration, sunlitMinutes } from './sun'
import { HOUSE_SHARE, type Box, type Size } from './view'

const props = defineProps<{
  /** The lit window on the screen, once the camera has arrived. */
  lamp: Box | null
  screen: Size
  /** Width of the panel beside the house, or null when it lies below it. */
  panel: number | null
}>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const sheet = useTemplateRef<HTMLElement>('sheet')
const isOpen = ref(false)

// Keeps the last flat while the panel closes, so its text does not vanish first
const flat = ref(findFlat(openId.value))
/** What the visitor pressed to open the flat; it takes the focus back afterwards. */
let opener: HTMLElement | SVGElement | null = null

watch(openId, (id, before) => {
  if (before === null) {
    const pressed = document.activeElement
    opener = pressed instanceof HTMLElement || pressed instanceof SVGElement ? pressed : null
  }
  if (id !== null) {
    flat.value = findFlat(id)
    sheet.value?.scrollTo({ top: 0 })
  }
})

watch(
  () => [openId.value, props.lamp] as const,
  async ([id, lamp]) => {
    if (id !== null && lamp && !isOpen.value) {
      isOpen.value = true
      dialog.value?.showModal()
      return
    }
    if (id === null && isOpen.value) {
      isOpen.value = false
      // The page behind has to be usable again before it can take the focus back
      await nextTick()
      dialog.value?.close()
      if (destination.value === null) opener?.focus({ preventScroll: true })
    }
  },
)

const beam = computed(() => {
  const { lamp, panel, screen } = props
  if (!lamp) return ''
  const right = lamp.x + lamp.width
  const bottom = lamp.y + lamp.height
  if (panel !== null) {
    const edge = screen.width - panel + 1
    return `${right},${lamp.y} ${edge},0 ${edge},${screen.height} ${right},${bottom}`
  }
  const edge = screen.height * HOUSE_SHARE + 1
  return `${lamp.x},${bottom} ${right},${bottom} ${screen.width},${edge} 0,${edge}`
})

const LOOKS = { F: 'janubi-g‘arb', S: 'janubi-sharq' } as const

const view = computed(() => {
  const sides = flat.value ? sidesOf(flat.value) : []
  return sides.length === 2 ? `${LOOKS.S} va ${LOOKS.F}ga` : `${LOOKS[sides[0] ?? 'F']}ga`
})

const sunIn = (season: keyof typeof DAY_OF): string =>
  flat.value ? duration(sunlitMinutes(sidesOf(flat.value), DAY_OF[season])) : ''

const next = (step: 1 | -1): void => {
  if (flat.value) openFlat(neighbour(flat.value.id, step).id)
}
</script>

<template>
  <dialog
    ref="dialog"
    :class="{ 'is-below': panel === null }"
    :style="{ '--panel': `${panel ?? 0}px`, '--house': HOUSE_SHARE }"
    aria-labelledby="kvartira-nomi"
    @cancel.prevent="closeFlat"
    @click.self="closeFlat"
  >
    <svg v-if="lamp" class="beam" :width="screen.width" :height="screen.height" aria-hidden="true">
      <polygon :points="beam" />
    </svg>

    <article v-if="flat" ref="sheet" class="sheet">
      <button class="close" type="button" autofocus @click="closeFlat">Yopish</button>
      <h2 id="kvartira-nomi">{{ flat.rooms }} xonali,<br />{{ formatArea(flat.area) }} m²</h2>
      <p class="where">
        {{ flat.id }}-kvartira, {{ flat.floor }}-qavat. Derazalari {{ view }} qaragan.
      </p>

      <FlatPlan :plan="flat.plan" :is-mirrored="flat.mirrored" />

      <dl>
        <div>
          <dt>Yozda quyosh</dt>
          <dd>{{ sunIn('summer') }}</dd>
        </div>
        <div>
          <dt>Qishda quyosh</dt>
          <dd>{{ sunIn('winter') }}</dd>
        </div>
      </dl>

      <p class="price">{{ formatNumber(flat.price) }} so‘m</p>
      <p class="monthly">
        yoki {{ share }}% boshlang‘ich to‘lov va {{ payment.months }} oy davomida oyiga
        {{ formatNumber(payment.monthly) }} so‘m
      </p>

      <div class="actions">
        <button class="main" type="button" @click="leaveTo('korish')">Ko‘rishga yozilish</button>
        <button type="button" @click="next(1)">Keyingi bo‘sh kvartira</button>
      </div>
    </article>
  </dialog>
</template>

<style scoped>
dialog {
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 0;
  color: var(--cobalt);
  background: none;
}

dialog::backdrop {
  background: none;
}

.beam {
  position: absolute;
  inset: 0;
  pointer-events: none;
  animation: pour 0.34s cubic-bezier(0.5, 0, 0.9, 0.6) both;
}

.beam polygon {
  fill: var(--sun);
}

.sheet {
  position: absolute;
  inset: 0 0 0 auto;
  box-sizing: border-box;
  width: var(--panel);
  padding: 1.6rem 2.6rem 2rem;
  overflow-y: auto;
  background: var(--sun);
  animation: pour 0.42s 0.3s cubic-bezier(0.1, 0.5, 0.2, 1) both;
}

.is-below .beam {
  animation-name: pour-down;
}

.is-below .sheet {
  inset: calc(var(--house) * 100%) 0 0;
  width: auto;
  padding: 1rem var(--side) 1.6rem;
  animation-name: pour-down;
}

@keyframes pour {
  from {
    clip-path: inset(0 100% 0 0);
  }

  to {
    clip-path: inset(0);
  }
}

@keyframes pour-down {
  from {
    clip-path: inset(0 0 100%);
  }

  to {
    clip-path: inset(0);
  }
}

.close {
  float: right;
}

button {
  padding: 0.75rem 1.2rem 0.82rem;
  border: 0;
  border-radius: 999px;
  color: inherit;
  font: 600 1rem/1.2 var(--text);
  background: rgb(255 255 255 / 45%);
  cursor: pointer;
}

button:hover {
  background: #fff;
}

button.main {
  color: var(--sun);
  background: var(--cobalt);
}

button.main:hover {
  background: var(--deep);
}

button:focus-visible {
  outline: 3px solid var(--cobalt);
  outline-offset: 3px;
}

h2 {
  margin: 0;
  font: 900 clamp(2rem, 3.3vw, 3.3rem) / 0.98 var(--display);
  font-stretch: 122%;
  letter-spacing: -0.03em;
}

.where {
  margin: 0.9rem 0 0;
}

dl {
  display: flex;
  gap: 2.4rem;
  margin: 1rem 0 1.4rem;
}

dt {
  font-size: 0.95rem;
}

dd {
  margin: 0;
  font-weight: 650;
}

.price {
  margin: 0;
  font: 800 clamp(1.5rem, 2.2vw, 2.2rem) / 1.1 var(--display);
  font-stretch: 110%;
  letter-spacing: -0.02em;
}

.monthly {
  max-width: 29rem;
  margin: 0.4rem 0 1.4rem;
  line-height: 1.4;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

@media (prefers-reduced-motion: reduce) {
  .beam,
  .sheet {
    animation: none;
  }
}
</style>
