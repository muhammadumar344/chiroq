<script setup lang="ts">
import yard from './img/yard.webp'

/** On foot from the front door, in minutes. Invented, like the house. */
const PLACES = [
  { name: 'Bog‘cha', minutes: 2 },
  { name: 'Maktab', minutes: 5 },
  { name: 'Bekat', minutes: 6 },
  { name: 'Bozor', minutes: 9 },
  { name: 'Metro', minutes: 12 },
]
const FARTHEST = 13.6
</script>

<template>
  <section id="hovli" class="yard" :style="{ '--picture': `url(${yard})` }">
    <div class="text">
      <h2>Mashinalar yer ostida, hovli bolalarniki</h2>
      <p>
        Hovliga mashina kirmaydi: 60 ta joyli to‘xtash joyi uyning tagida. Yuqorida bir kilometrlik
        yugurish yo‘lagi, soyali daraxtlar va choy ichsa bo‘ladigan tapchan.
      </p>
    </div>

    <div class="walk">
      <h3>Eshikdan piyoda</h3>
      <ol>
        <li v-for="place in PLACES" :key="place.name" :style="{ '--at': place.minutes / FARTHEST }">
          <b>{{ place.minutes }}</b>
          <span class="unit">daqiqa</span>
          <span>{{ place.name }}</span>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.yard {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: max(100vh, 58vw);
  padding: clamp(4rem, 8vw, 7rem) var(--side) clamp(2.4rem, 4vw, 3.6rem);
  box-sizing: border-box;
  color: #fff;
  background: var(--night) var(--picture) 50% 100% / cover no-repeat;
}

h2 {
  max-width: 9.5em;
}

.text p {
  max-width: 28rem;
  margin: 1.5rem 0 0;
  font-size: 1.15rem;
  line-height: 1.45;
}

h3 {
  margin: 0 0 0.9rem;
  font: 600 1.15rem/1.3 var(--text);
}

/* One long street: every place stands as far along it as it takes to walk there */
ol {
  position: relative;
  height: 6.8rem;
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 4px solid var(--sun);
}

li {
  position: absolute;
  left: calc(var(--at) * 100%);
  padding-top: 0.9rem;
  line-height: 1.3;
}

li::before {
  position: absolute;
  top: -0.7rem;
  left: 0;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 45%;
  background: var(--sun);
  content: '';
}

li b {
  font: 900 2.7rem/1 var(--display);
  font-stretch: 116%;
  letter-spacing: -0.03em;
}

.unit {
  margin-left: 0.35rem;
}

li span:last-child {
  display: block;
  font-weight: 600;
}

@media (width < 900px) {
  .yard {
    min-height: 0;
    padding-bottom: 2.6rem;
    background-position: 50% 0;
    background-size: auto 0;
  }

  .text::after {
    display: block;
    height: 72vw;
    margin: 1.8rem calc(var(--side) * -1) 2rem;
    background: var(--picture) 62% 50% / cover no-repeat;
    content: '';
  }

  ol {
    height: auto;
    border-top: 0;
    border-left: 4px solid var(--sun);
  }

  li {
    position: relative;
    left: 0;
    display: flex;
    align-items: baseline;
    padding: 0 0 1.1rem 1.6rem;
  }

  li::before {
    top: 0.75rem;
    left: -0.75rem;
  }

  li b {
    min-width: 3.6rem;
  }

  .unit {
    margin: 0 0.6rem 0 0;
  }
}
</style>
