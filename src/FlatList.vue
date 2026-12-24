<script setup lang="ts">
import { computed, ref } from 'vue'
import MiniHouse from './MiniHouse.vue'
import RoomFilter from './RoomFilter.vue'
import { formatArea, formatNumber, sidesOf, type Flat } from './flats'
import { matching, openFlat, rooms } from './state'
import { DAY_OF, duration, sunlitMinutes } from './sun'

const MILLION = 1_000_000

const winterSun = (flat: Flat): number => sunlitMinutes(sidesOf(flat), DAY_OF.winter)

const ORDERS = [
  { id: 'price', name: 'Arzoni oldin', by: (flat: Flat) => flat.price },
  { id: 'area', name: 'Kattasi oldin', by: (flat: Flat) => -flat.area },
  { id: 'floor', name: 'Yuqorisi oldin', by: (flat: Flat) => -flat.floor },
  { id: 'sun', name: 'Quyoshlisi oldin', by: (flat: Flat) => -winterSun(flat) },
] as const

const order = ref<(typeof ORDERS)[number]['id']>('price')

const rows = computed(() => {
  const by = ORDERS.find(({ id }) => id === order.value)?.by ?? ORDERS[0].by
  return [...matching.value].sort((a, b) => by(a) - by(b) || a.price - b.price)
})
</script>

<template>
  <section id="kvartiralar" class="list">
    <div class="head">
      <h2>{{ rows.length }} ta bo‘sh kvartira</h2>
      <div class="tools">
        <RoomFilter v-model="rooms" name="royxat-xona" />
        <label class="order">
          Tartib
          <select v-model="order">
            <option v-for="item in ORDERS" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select>
        </label>
      </div>
    </div>

    <TransitionGroup tag="ul" name="row">
      <li v-for="flat in rows" :key="flat.id">
        <button type="button" @click="openFlat(flat.id)">
          <MiniHouse :id="flat.id" />
          <span class="area">{{ formatArea(flat.area) }} m²</span>
          <span class="rooms">{{ flat.rooms }} xonali</span>
          <span class="floor">{{ flat.floor }}-qavat</span>
          <span class="sun">qishda {{ duration(winterSun(flat)) }} quyosh</span>
          <span class="price">{{ formatNumber(flat.price / MILLION) }} mln so‘m</span>
        </button>
      </li>
    </TransitionGroup>
  </section>
</template>

<style scoped>
.list {
  --ring: var(--cobalt);

  padding: clamp(4rem, 8vw, 7rem) var(--side) clamp(3rem, 6vw, 5rem);
  color: var(--cobalt);
  background: #fff;
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 1.8rem 3rem;
  margin-bottom: 2.4rem;
}

.tools {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 2rem;
}

.order {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}

select {
  height: 2.9rem;
  padding: 0 2.6rem 0 1.05rem;
  border: 0;
  border-radius: 1.05rem;
  appearance: none;
  color: inherit;
  font: 600 1rem/1 var(--text);
  background: color-mix(in srgb, currentcolor 17%, transparent)
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8' fill='none' stroke='%231a22e6' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1.5 1.5 4.5 4.5 4.5-4.5'/%3E%3C/svg%3E")
    calc(100% - 1rem) 50% / 0.8rem no-repeat;
}

select:focus-visible {
  outline: 3px solid var(--cobalt);
  outline-offset: 3px;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

button {
  display: grid;
  grid-template-columns: 4.6rem 1.5fr 1fr 1fr 1.7fr auto;
  align-items: center;
  gap: 1.6rem;
  width: 100%;
  padding: 0.75rem 1.4rem 0.75rem 0.9rem;
  border: 0;
  border-radius: 1.5rem;
  color: inherit;
  font: 500 1.05rem/1.3 var(--text);
  text-align: left;
  background: none;
  cursor: pointer;
}

button svg {
  width: 4.6rem;
  height: 4.9rem;
}

.area {
  font: 850 clamp(1.7rem, 3vw, 2.7rem) / 1 var(--display);
  font-stretch: 116%;
  letter-spacing: -0.03em;
}

.price {
  min-width: 9.5rem;
  font-weight: 650;
  text-align: right;
}

button:hover,
button:focus-visible {
  --paper: var(--sun);

  background: var(--sun);
  outline: none;
}

button:hover :deep(.flat),
button:focus-visible :deep(.flat) {
  fill: #fff;
  stroke: #fff;
}

button:focus-visible {
  box-shadow: 0 0 0 3px var(--cobalt);
}

.row-move {
  transition: transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
}

@media (width < 900px) {
  button {
    grid-template-columns: 4.2rem 1fr auto;
    gap: 0.1rem 1rem;
    padding: 0.8rem 0.6rem;
  }

  button svg {
    grid-row: 1 / 4;
    width: 4.2rem;
  }

  .area {
    grid-column: 2;
  }

  .rooms {
    grid-row: 2;
    grid-column: 2;
  }

  .floor {
    grid-row: 2;
    grid-column: 3;
    text-align: right;
  }

  .sun {
    grid-row: 3;
    grid-column: 2 / 4;
    font-size: 0.95rem;
  }

  .price {
    grid-row: 1;
    grid-column: 3;
    min-width: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .row-move {
    transition: none;
  }
}
</style>
