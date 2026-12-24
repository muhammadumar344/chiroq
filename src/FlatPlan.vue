<script setup lang="ts">
import { computed } from 'vue'
import { PLANS, formatArea, type PlanId } from './flats'
import plan1 from './img/plan-1.webp'
import plan2 from './img/plan-2.webp'
import plan2c from './img/plan-2c.webp'
import plan3 from './img/plan-3.webp'
import plan4 from './img/plan-4.webp'
import labels from './labels.json'

const props = defineProps<{ plan: PlanId; isMirrored: boolean }>()

const PICTURES: Record<PlanId, string> = {
  '1': plan1,
  '2': plan2,
  '2c': plan2c,
  '3': plan3,
  '4': plan4,
}

const rooms = computed(() =>
  PLANS[props.plan].areas.map((room, index) => {
    const [x = 0.5, y = 0.5] = labels[props.plan][index] ?? []
    return {
      ...room,
      left: `${(props.isMirrored ? 1 - x : x) * 100}%`,
      top: `${y * 100}%`,
    }
  }),
)
</script>

<template>
  <figure>
    <div class="plan">
      <img
        :src="PICTURES[plan]"
        :class="{ 'is-mirrored': isMirrored }"
        width="1200"
        height="860"
        alt=""
      />
      <p
        v-for="(room, index) in rooms"
        :key="room.name"
        :style="{ left: room.left, top: room.top }"
      >
        <span class="number" aria-hidden="true">{{ index + 1 }}</span>
        <span class="name">
          {{ room.name }} <b>{{ formatArea(room.area) }}</b>
        </span>
      </p>
    </div>
    <ol>
      <li v-for="(room, index) in rooms" :key="room.name">
        <span class="number" aria-hidden="true">{{ index + 1 }}</span>
        {{ room.name }} <b>{{ formatArea(room.area) }}</b>
      </li>
    </ol>
  </figure>
</template>

<style scoped>
figure {
  margin: 0.6rem 0 0;
  container-type: inline-size;
}

.plan {
  position: relative;
}

img {
  display: block;
  width: 100%;
  height: auto;
}

.is-mirrored {
  transform: scaleX(-1);
}

p {
  position: absolute;
  margin: 0;
  font-size: 0.8rem;
  line-height: 1.25;
  white-space: nowrap;
  transform: translate(-50%, -50%);
}

.name {
  display: block;
  padding: 0.12rem 0.5rem 0.18rem;
  border-radius: 0.55rem;
  background: #fff;
}

b {
  font-weight: 650;
}

.number {
  display: grid;
  place-items: center;
  width: 1.45rem;
  height: 1.45rem;
  border-radius: 0.6rem;
  font-size: 0.85rem;
  font-weight: 650;
  background: #fff;
}

.plan .number,
ol {
  display: none;
}

/* Too narrow for the names: numbers on the plan, names in a list below it */
@container (width < 480px) {
  .plan .number {
    display: grid;
  }

  .name {
    display: none;
  }

  ol {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.45rem 1.2rem;
    margin: 0.6rem 0 0;
    padding: 0;
    font-size: 0.95rem;
    line-height: 1.25;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 0.5rem;
  }
}
</style>
