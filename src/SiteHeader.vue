<script setup lang="ts">
defineProps<{ isDay?: boolean }>()
</script>

<template>
  <header :class="{ 'is-day': isDay }">
    <a class="brand" href="#">Chiroq</a>
    <nav :aria-label="isDay ? 'Asosiy, kunduzgi' : 'Asosiy'">
      <a href="#kvartiralar">Kvartiralar</a>
      <a href="#tolov">Bo‘lib to‘lash</a>
      <a href="#hovli">Hovli</a>
    </nav>
    <a class="visit" href="#korish">Ko‘rishga yozilish</a>
  </header>
</template>

<style scoped>
header {
  position: absolute;
  z-index: 3;
  inset: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 2.2rem;
  padding: 1.25rem var(--side);
}

.brand {
  margin-right: auto;
  font: 900 1.55rem/1 var(--display);
  font-stretch: 140%;
  letter-spacing: -0.03em;
}

nav {
  display: flex;
  gap: 1.9rem;
}

a {
  color: inherit;
  text-decoration: none;
}

nav a {
  padding-block: 0.4rem;
  background: linear-gradient(currentcolor, currentcolor) 0 100% / 0 2px no-repeat;
  transition: background-size 0.25s;
}

nav a:hover {
  background-size: 100% 2px;
}

.visit {
  padding: 0.72rem 1.25rem 0.78rem;
  border-radius: 999px;
  color: var(--cobalt);
  font-weight: 600;
  background: var(--sun);
}

.is-day .visit {
  color: var(--sun);
  background: var(--cobalt);
}

@media (width < 900px) {
  nav {
    display: none;
  }

  header {
    padding-block: 0.9rem;
  }

  .visit {
    padding: 0.6rem 1rem 0.66rem;
    font-size: 0.95rem;
  }
}
</style>
