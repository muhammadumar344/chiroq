<script setup lang="ts">
import { computed } from 'vue'
import RoomFilter from './RoomFilter.vue'
import WindowIcon from './WindowIcon.vue'
import { FLATS, FREE_FLATS, formatNumber } from './flats'
import { matching, rooms } from './state'

const MILLION = 1_000_000

const summary = computed(() => {
  const cheapest = matching.value[0]
  if (!cheapest) return ''
  const kind = rooms.value === null ? '' : `${rooms.value} xonali `
  return `${matching.value.length} ta bo‘sh ${kind}kvartira, ${formatNumber(cheapest.price / MILLION)} mln so‘mdan`
})
</script>

<template>
  <div class="panel" data-above-house>
    <h1>Qorong‘i derazalar hali bo‘sh</h1>
    <p class="lead">
      {{ FLATS.length }} kvartiradan {{ FREE_FLATS.length }} tasi egasini kutyapti. Derazani bosing,
      chirog‘i yonadi.
    </p>
    <RoomFilter v-model="rooms" name="tun-xona" />
    <p class="summary" aria-live="polite">{{ summary }}</p>
  </div>

  <ul class="legend" aria-label="Deraza shakli xonani bildiradi">
    <li><WindowIcon shape="wide" /> Mehmonxona</li>
    <li><WindowIcon shape="pills" /> Yotoqxona</li>
    <li><WindowIcon shape="round" /> Oshxona</li>
  </ul>
</template>

<style scoped>
.panel {
  position: absolute;
  z-index: 1;
  top: clamp(5.4rem, 13vh, 8.5rem);
  left: var(--side);
  width: calc(var(--room) + 2rem);
  pointer-events: none;
}

.panel > :deep(*) {
  pointer-events: auto;
}

h1 {
  margin: 0;
  /* The longest word is 7.25 letters-heights wide and has to end before the house */
  font: 900 min(calc(var(--room) / 7.25), 13.5vh) / 0.93 var(--display);
  font-stretch: 122%;
  letter-spacing: -0.035em;
  text-wrap: balance;
  pointer-events: none;
}

.lead {
  max-width: 27rem;
  margin: 1.6rem 0 1.5rem;
  font-size: 1.15rem;
  line-height: 1.45;
}

.summary {
  min-height: 1.5em;
  margin: 0.8rem 0 0;
  font-weight: 600;
}

.legend {
  position: absolute;
  bottom: 1.6rem;
  left: var(--side);
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem 1.7rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.legend li {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.legend svg {
  width: 1.7rem;
  height: 1.7rem;
  color: var(--sun);
}

@media (max-aspect-ratio: 145/100) {
  .panel {
    top: 4.4rem;
    right: var(--side);
    width: auto;
  }

  h1 {
    font-size: clamp(2.05rem, 10.4vw, 5rem);
  }

  .lead {
    margin: 0.8rem 0 0.9rem;
    font-size: 1rem;
    line-height: 1.4;
  }

  .summary {
    margin-top: 0.5rem;
  }

  .legend {
    display: none;
  }
}

/* A short phone: less text above, so the house keeps its size */
@media (max-aspect-ratio: 145/100) and (height < 700px) {
  h1 {
    font-size: min(10.4vw, 5.4vh);
  }

  .lead {
    margin: 0.6rem 0 0.7rem;
  }

  .panel :deep(legend) {
    position: absolute;
    opacity: 0;
  }
}
</style>
