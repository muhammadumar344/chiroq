<script setup lang="ts">
import { computed } from 'vue'
import { DAYLIGHT } from './day'
import type { Side } from './flats'
import { DAY_OF, clock, duration, isSunlit, sunAt, sunlitMinutes, sunlitSpans } from './sun'
import type { Season } from './sun'

const props = defineProps<{ minute: number }>()

const season = defineModel<Season>('season', { required: true })
const chosen = defineModel<number | null>('chosen', { required: true })

const SEASONS: { id: Season; name: string; date: string }[] = [
  { id: 'summer', name: 'Yozda', date: '21-iyun' },
  { id: 'winter', name: 'Qishda', date: '21-dekabr' },
]
const WALLS: { side: Side; name: string }[] = [
  { side: 'S', name: 'O‘ng devor' },
  { side: 'F', name: 'Chap devor' },
]

const light = computed(() => DAYLIGHT[season.value])
const shareOf = (minute: number): number =>
  ((minute - light.value.from) / (light.value.to - light.value.from)) * 100

const walls = computed(() =>
  WALLS.map(({ side, name }) => ({
    side,
    name,
    total: duration(sunlitMinutes([side], DAY_OF[season.value])),
    spans: sunlitSpans(side, DAY_OF[season.value]).map(({ from, to }) => ({
      left: `${shareOf(from)}%`,
      width: `${shareOf(to) - shareOf(from)}%`,
    })),
  })),
)

const sentence = computed(() => {
  const place = sunAt(DAY_OF[season.value], props.minute)
  const right = isSunlit('S', place)
  const left = isSunlit('F', place)
  if (right && left) return 'Quyosh ikkala devorga ham tushyapti.'
  if (right) return 'Quyosh o‘ng devordagi xonalarda.'
  if (left) return 'Quyosh chap devordagi xonalarda.'
  return place.azimuth < 180 ? 'Quyosh endi chiqyapti.' : 'Quyosh botyapti.'
})

const time = computed({
  get: () => Math.round(props.minute),
  set: (value) => (chosen.value = value),
})
</script>

<template>
  <div class="panel" data-above-house>
    <h2>Quyosh<br />qaysi xonaga<br />qachon kiradi</h2>
    <p class="now">
      <b>{{ clock(minute) }}</b> {{ sentence }}
    </p>

    <fieldset>
      <legend>Yil fasli</legend>
      <label v-for="item in SEASONS" :key="item.id">
        <input v-model="season" type="radio" name="fasl" :value="item.id" />
        <span>{{ item.name }}, {{ item.date }}</span>
      </label>
    </fieldset>

    <div class="clock" :style="{ '--at': shareOf(minute) }">
      <input
        v-model.number="time"
        type="range"
        :min="Math.ceil(light.from)"
        :max="Math.floor(light.to)"
        step="5"
        aria-label="Kun vaqti"
        :aria-valuetext="`${clock(minute)}. ${sentence}`"
      />
      <div class="ends" aria-hidden="true">
        <span>{{ clock(light.from) }}</span>
        <span>{{ clock(light.to) }}</span>
      </div>
      <div v-for="wall in walls" :key="wall.side" class="wall">
        <p>
          {{ wall.name }}<b>{{ wall.total }}</b>
        </p>
        <div class="track">
          <i v-for="span in wall.spans" :key="span.left" :style="span" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.panel {
  position: absolute;
  z-index: 1;
  top: clamp(5.4rem, 13vh, 8.5rem);
  left: var(--side);
  width: calc(var(--room) + 2rem);
}

h2 {
  margin: 0;
  font: 900 min(calc(var(--room) / 9.4), 10.5vh) / 0.95 var(--display);
  font-stretch: 122%;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.now {
  margin: 1.4rem 0 1.3rem;
  font-size: 1.15rem;
}

.now b {
  margin-right: 0.35rem;
  font-variant-numeric: tabular-nums;
}

fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 0 0 1.1rem;
  padding: 0;
  border: 0;
}

legend,
fieldset input {
  position: absolute;
  opacity: 0;
}

fieldset label {
  cursor: pointer;
}

fieldset span {
  display: block;
  padding: 0.65rem 1.15rem 0.7rem;
  border-radius: 1.05rem;
  font-weight: 600;
  background: rgb(255 255 255 / 42%);
}

fieldset input:checked + span {
  color: #fff;
  background: var(--cobalt);
}

fieldset input:focus-visible + span {
  outline: 3px solid var(--cobalt);
  outline-offset: 3px;
}

.clock {
  position: relative;
  max-width: 31rem;
  padding: 0.5rem 1.7rem 1.5rem;
  border-radius: 1.9rem;
  background: rgb(255 255 255 / 30%);
  backdrop-filter: blur(18px);
}

input[type='range'] {
  position: relative;
  z-index: 1;
  display: block;
  width: calc(100% + 2.6rem);
  height: 2.6rem;
  margin: 0 -1.3rem;
  appearance: none;
  background: none;
  cursor: grab;
}

input[type='range']:active {
  cursor: grabbing;
}

input[type='range']::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 2px;
  background: linear-gradient(var(--cobalt), var(--cobalt)) 50% / calc(100% - 2.6rem) 100% no-repeat;
}

input[type='range']::-moz-range-track {
  height: 4px;
  background: linear-gradient(var(--cobalt), var(--cobalt)) 50% / calc(100% - 2.6rem) 100% no-repeat;
}

input[type='range']::-webkit-slider-thumb {
  width: 2.6rem;
  height: 2.6rem;
  margin-top: calc(2px - 1.3rem);
  border: 0.5rem solid #fff;
  border-radius: 50%;
  appearance: none;
  background: var(--cobalt);
}

input[type='range']::-moz-range-thumb {
  box-sizing: border-box;
  width: 2.6rem;
  height: 2.6rem;
  border: 0.5rem solid #fff;
  border-radius: 50%;
  background: var(--cobalt);
}

input[type='range']:focus-visible {
  outline: 3px solid var(--cobalt);
  outline-offset: 2px;
  border-radius: 1.3rem;
}

.ends {
  display: flex;
  justify-content: space-between;
  font-size: 0.95rem;
  font-variant-numeric: tabular-nums;
}

.wall {
  margin-top: 0.8rem;
}

.wall p {
  display: flex;
  justify-content: space-between;
  margin: 0 0 0.35rem;
}

.wall b {
  font-weight: 600;
}

.track {
  position: relative;
  height: 1.35rem;
  overflow: hidden;
  border-radius: 0.5rem;
  background: rgb(255 255 255 / 34%);
}

/* The hand of the clock */
.track::after {
  position: absolute;
  inset-block: 0;
  left: calc(var(--at) * 1%);
  width: 4px;
  margin-left: -2px;
  background: var(--cobalt);
  content: '';
}

.track i {
  position: absolute;
  inset-block: 0;
  border-radius: 0.5rem;
  background: #fff;
}

@media (max-aspect-ratio: 145/100) {
  .panel {
    top: 4.4rem;
    right: var(--side);
    width: auto;
  }

  h2 {
    font-size: clamp(1.7rem, 7.6vw, 3.6rem);
  }

  .now {
    margin: 0.6rem 0 0.7rem;
    font-size: 1rem;
  }

  fieldset {
    margin-bottom: 0.7rem;
  }

  fieldset span {
    padding: 0.5rem 0.9rem 0.55rem;
  }

  .wall {
    margin-top: 0.35rem;
  }

  .track {
    height: 0.9rem;
  }
}

@media (max-aspect-ratio: 145/100) and (height < 700px) {
  h2 {
    font-size: min(7.6vw, 4.3vh);
  }

  .now {
    margin: 0.45rem 0 0.5rem;
  }

  .ends {
    display: none;
  }

  .clock {
    padding-bottom: 1.1rem;
  }
}
</style>
