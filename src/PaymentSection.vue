<script setup lang="ts">
import { computed } from 'vue'
import WindowIcon from './WindowIcon.vue'
import { FREE_FLATS, formatArea, formatNumber, type Shape } from './flats'
import { FIRST_SHARE, MONTHS } from './payment'
import { chosen, chosenId, months, payment, share } from './state'

const MILLION = 1_000_000
const PER_FLOOR = 6
const MONTH_NAMES = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
]
const FLOORS: Shape[][] = [
  ['wide', 'round', 'pills', 'wide', 'round', 'pills'],
  ['pills', 'wide', 'round', 'round', 'wide', 'pills'],
]

const today = new Date()

/** The month after `step` months from now, written out. */
const monthName = (step: number): string => {
  const date = new Date(today.getFullYear(), today.getMonth() + step, 1)
  return `${date.getFullYear()}-yil ${MONTH_NAMES[date.getMonth()] ?? ''}`
}

// The house grows from the ground up, so the last floor is written first
const floors = Array.from({ length: MONTHS.max / PER_FLOOR }, (_, level) =>
  Array.from({ length: PER_FLOOR }, (_unused, place) => ({
    month: level * PER_FLOOR + place + 1,
    shape: FLOORS[level % 2]?.[place] ?? 'wide',
  })),
).reverse()

const end = computed(() => monthName(payment.value.months))
</script>

<template>
  <section id="tolov" class="payment">
    <div class="text">
      <h2>Har oy bitta deraza</h2>
      <p class="lead">Bo‘lib to‘lash foizsiz: avval birinchi to‘lov, keyin har oy bir xil summa.</p>

      <label class="field">
        <span>Kvartira</span>
        <select v-model.number="chosenId">
          <option v-for="flat in FREE_FLATS" :key="flat.id" :value="flat.id">
            {{ flat.rooms }} xonali, {{ formatArea(flat.area) }} m², {{ flat.floor }}-qavat,
            {{ formatNumber(flat.price / MILLION) }} mln
          </option>
        </select>
      </label>

      <label class="field">
        <span
          >Birinchi to‘lov <output>{{ share }}%</output></span
        >
        <input
          v-model.number="share"
          type="range"
          :min="FIRST_SHARE.min"
          :max="FIRST_SHARE.max"
          :step="FIRST_SHARE.step"
          :aria-valuetext="`${share} foiz, ${formatNumber(payment.first)} so‘m`"
          :style="{
            '--share': `${((share - FIRST_SHARE.min) / (FIRST_SHARE.max - FIRST_SHARE.min)) * 100}%`,
          }"
        />
      </label>

      <label class="field">
        <span
          >Muddat <output>{{ months }} oy</output></span
        >
        <input
          v-model.number="months"
          type="range"
          :min="MONTHS.min"
          :max="MONTHS.max"
          :step="MONTHS.step"
          :aria-valuetext="`${months} oy, oyiga ${formatNumber(payment.monthly)} so‘m`"
          :style="{
            '--share': `${((months - MONTHS.min) / (MONTHS.max - MONTHS.min)) * 100}%`,
          }"
        />
      </label>

      <p class="result" aria-live="polite">
        oyiga
        <strong>{{ formatNumber(payment.monthly) }} so‘m</strong>
      </p>
      <p class="note">
        Oxirgi to‘lov {{ end }}da, {{ formatNumber(payment.last) }} so‘m. Jami
        {{ formatNumber(chosen.price) }} so‘m, ustiga hech narsa qo‘shilmaydi.
      </p>
    </div>

    <div class="house" aria-hidden="true">
      <div v-for="(floor, index) in floors" :key="index" class="floor">
        <span
          v-for="{ month, shape } in floor"
          :key="month"
          :class="[shape, { lit: month <= months }]"
          :style="{ transitionDelay: `${(month % 6) * 18}ms` }"
          :title="month <= months ? `${month}-oy, ${monthName(month)}` : undefined"
        >
          <WindowIcon :shape="shape" />
          <b>{{ month }}</b>
        </span>
      </div>
      <div class="ground" :style="{ '--size': share }">
        <p>
          Bugun <b>{{ formatNumber(payment.first / MILLION) }} mln so‘m</b>
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.payment {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: end;
  gap: clamp(2rem, 6vw, 6rem);
  padding: clamp(4rem, 9vw, 7.5rem) var(--side) 0;
  color: var(--cobalt);
  background: #fff;
}

.text {
  align-self: center;
  padding-bottom: clamp(3rem, 7vw, 6rem);
}

.lead {
  max-width: 28rem;
  margin: 1.3rem 0 2.2rem;
  font-size: 1.15rem;
  line-height: 1.45;
}

.field {
  display: block;
  max-width: 30rem;
  margin-top: 1.5rem;
}

.field > span {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.45rem;
}

output {
  font-weight: 650;
}

select {
  width: 100%;
  height: 3.3rem;
  padding: 0 2.8rem 0 1.1rem;
  border: 0;
  border-radius: 1.1rem;
  appearance: none;
  color: inherit;
  font: 600 1.02rem/1 var(--text);
  text-overflow: ellipsis;
  background: color-mix(in srgb, currentcolor 11%, transparent)
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8' fill='none' stroke='%231a22e6' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1.5 1.5 4.5 4.5 4.5-4.5'/%3E%3C/svg%3E")
    calc(100% - 1.1rem) 50% / 0.8rem no-repeat;
}

input {
  display: block;
  width: 100%;
  height: 2.4rem;
  margin: 0;
  appearance: none;
  background: none;
  cursor: grab;
}

input::-webkit-slider-runnable-track {
  height: 1.5rem;
  border-radius: 0.6rem;
  background: linear-gradient(
    90deg,
    var(--cobalt) calc(var(--share) + 0.6rem),
    color-mix(in srgb, var(--cobalt) 14%, transparent) 0
  );
}

input::-moz-range-track {
  height: 1.5rem;
  border-radius: 0.6rem;
  background: linear-gradient(
    90deg,
    var(--cobalt) calc(var(--share) + 0.6rem),
    color-mix(in srgb, var(--cobalt) 14%, transparent) 0
  );
}

input::-webkit-slider-thumb {
  width: 2.4rem;
  height: 2.4rem;
  margin-top: -0.45rem;
  border: 3px solid var(--cobalt);
  border-radius: 0.9rem;
  appearance: none;
  background: var(--sun);
}

input::-moz-range-thumb {
  box-sizing: border-box;
  width: 2.4rem;
  height: 2.4rem;
  border: 3px solid var(--cobalt);
  border-radius: 0.9rem;
  background: var(--sun);
}

select:focus-visible,
input:focus-visible {
  outline: 3px solid var(--cobalt);
  outline-offset: 4px;
  border-radius: 1.1rem;
}

.result {
  margin: 2.4rem 0 0;
}

strong {
  display: block;
  font: 900 clamp(2.1rem, 4.3vw, 4rem) / 1 var(--display);
  font-stretch: 116%;
  letter-spacing: -0.035em;
}

.note {
  max-width: 30rem;
  margin: 0.9rem 0 0;
  line-height: 1.45;
}

.house {
  display: grid;
  gap: 0.5rem;
  padding: clamp(0.9rem, 1.6vw, 1.6rem) clamp(0.9rem, 1.6vw, 1.6rem) 0;
  border-radius: 1.6rem 1.6rem 0 0;
  background: var(--night);
}

.floor {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.5rem;
}

.floor span {
  position: relative;
  display: grid;
  place-items: center;
  color: #2a38f4;
  transition: color 0.2s;
}

.floor svg {
  display: block;
  width: 100%;
}

.floor b {
  position: absolute;
  font-size: 0.95rem;
  font-weight: 650;
  opacity: 0;
}

/* Two narrow windows have a wall between them: the number goes into the first one */
.floor .pills b {
  left: 27%;
  transform: translateX(-50%);
}

.floor .lit {
  color: var(--sun);
}

.floor .lit b {
  color: var(--cobalt);
  opacity: 1;
}

.ground {
  display: grid;
  align-items: end;
  height: calc(2.6rem + var(--size) * 0.11rem);
  margin-inline: calc(clamp(0.9rem, 1.6vw, 1.6rem) * -1);
  color: var(--cobalt);
  background: var(--sun);
  transition: height 0.25s;
}

.ground p {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin: 0;
  padding: 0.7rem 1.4rem 0.8rem;
}

.ground b {
  font-weight: 650;
}

@media (width < 900px) {
  .payment {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }

  .floor b {
    font-size: 0.85rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .floor span,
  .ground {
    transition: none;
  }
}
</style>
