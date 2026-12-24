<script setup lang="ts">
import type { Shape } from './flats'

defineProps<{ shape: Shape }>()
</script>

<template>
  <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
    <path
      v-if="shape === 'wide'"
      d="M16 3.5c9.8 0 14 2.7 14 12.5s-4.2 12.5-14 12.5S2 25.8 2 16 6.2 3.5 16 3.5Z"
    />
    <template v-else-if="shape === 'pills'">
      <rect x="2.5" y="3.5" width="12" height="25" rx="6" />
      <rect x="17.5" y="3.5" width="12" height="25" rx="6" />
    </template>
    <circle v-else cx="16" cy="16" r="12.5" />
  </svg>
</template>
