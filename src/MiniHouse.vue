<script setup lang="ts">
import { HOUSE_BOX, SHAPES } from './house'
import { PICTURE } from './view'

defineProps<{ id: number }>()

const path = (corners: number[]): string => {
  let text = ''
  for (let i = 0; i < corners.length; i += 2) {
    const x = Math.round((corners[i] ?? 0) * PICTURE.width)
    const y = Math.round((corners[i + 1] ?? 0) * PICTURE.height)
    text += `${i ? 'L' : 'M'}${x} ${y}`
  }
  return `${text}Z`
}

const flats = SHAPES.map((shape) => shape.cells.map(path).join(''))
const house = flats.join('')
const box = `${HOUSE_BOX.x} ${HOUSE_BOX.y + 90} ${HOUSE_BOX.width} ${HOUSE_BOX.height - 330}`
</script>

<template>
  <svg :viewBox="box" aria-hidden="true">
    <path :d="house" class="house" />
    <path :d="flats[id - 1]" class="flat" />
  </svg>
</template>

<style scoped>
.house {
  fill: currentcolor;
  stroke: var(--paper, #fff);
  stroke-width: 12;
}

.flat {
  fill: var(--sun);
  stroke: var(--sun);
  stroke-width: 6;
}
</style>
