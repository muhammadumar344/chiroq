<script setup lang="ts">
import { ROOM_COUNTS } from './flats'

defineProps<{ name: string }>()

const model = defineModel<number | null>({ required: true })
</script>

<template>
  <fieldset>
    <legend>Nechta xona?</legend>
    <label v-for="count in ROOM_COUNTS" :key="count">
      <input v-model="model" type="radio" :name="name" :value="count" />
      <span>{{ count }}</span>
    </label>
    <label class="any">
      <input v-model="model" type="radio" :name="name" :value="null" />
      <span>Farqi yo‘q</span>
    </label>
  </fieldset>
</template>

<style scoped>
fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 0;
  padding: 0;
  border: 0;
}

legend {
  float: left;
  margin-right: 0.8rem;
  padding: 0;
  line-height: 2.9rem;
}

label {
  cursor: pointer;
}

input {
  position: absolute;
  opacity: 0;
}

span {
  display: grid;
  place-items: center;
  min-width: 2.9rem;
  height: 2.9rem;
  border-radius: 1.05rem;
  font-weight: 600;
  background: color-mix(in srgb, currentcolor 17%, transparent);
  transition: background-color 0.15s;
}

label:hover span {
  background: color-mix(in srgb, currentcolor 30%, transparent);
}

.any span {
  padding-inline: 1.05rem;
}

input:checked + span {
  color: var(--cobalt);
  background: var(--sun);
}

input:focus-visible + span {
  outline: 3px solid currentcolor;
  outline-offset: 3px;
}

input:checked:focus-visible + span {
  outline-color: var(--ring, #fff);
}

@media (width < 480px) {
  legend {
    float: none;
    width: 100%;
    margin-bottom: 0.2rem;
    line-height: 1.5;
  }
}
</style>
