<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { normalizePhone } from './phone'
import { FREE_FLATS } from './flats'
import darkWindow from './img/window-dark.webp'
import litWindow from './img/window-lit.webp'
import { chosen, chosenId } from './state'

const WEEKDAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba']
const HOURS = ['10:00', '12:00', '15:00', '18:00']

const today = new Date()
const days = Array.from({ length: 6 }, (_, index) => {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index + 1)
  return { number: date.getDate(), name: WEEKDAYS[date.getDay()] ?? '' }
})

const day = ref(days[0]?.number ?? 1)
const hour = ref('12:00')
const name = ref('')
const phone = ref('')
const errors = ref<{ name?: string; phone?: string }>({})
const isDone = ref(false)

const form = useTemplateRef<HTMLFormElement>('form')
const answer = useTemplateRef<HTMLElement>('answer')

const dayName = computed(() => days.find(({ number }) => number === day.value)?.name ?? '')

const submit = async (): Promise<void> => {
  errors.value = {
    name: name.value.trim().length < 2 ? 'Ismingizni yozing.' : undefined,
    phone: normalizePhone(phone.value)
      ? undefined
      : 'Raqamni to‘liq yozing: 9 ta raqam, masalan 90 123 45 67.',
  }
  await nextTick()
  if (errors.value.name ?? errors.value.phone) {
    form.value?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
    return
  }
  isDone.value = true
  await nextTick()
  answer.value?.focus()
}
</script>

<template>
  <section id="korish" class="visit" tabindex="-1">
    <div class="picture" :class="{ 'is-lit': isDone }" aria-hidden="true">
      <img :src="darkWindow" width="900" height="900" loading="lazy" alt="" />
      <img class="lit" :src="litWindow" width="900" height="900" loading="lazy" alt="" />
    </div>

    <div v-if="isDone" ref="answer" class="answer" tabindex="-1">
      <h2>Chiroq yondi, {{ name.trim() }}</h2>
      <p>
        Sizni {{ dayName.toLowerCase() }} kuni soat {{ hour }} da {{ chosen.floor }}-qavatdagi
        {{ chosen.id }}-kvartirada kutamiz.
      </p>
      <p>Bu konsept sayt: ma’lumot saqlanmadi va hech qayerga yuborilmadi.</p>
      <button type="button" @click="isDone = false">Vaqtni o‘zgartirish</button>
    </div>

    <form v-else ref="form" novalidate @submit.prevent="submit">
      <h2>Keling, chiroqni o‘zingiz yoqing</h2>

      <label class="line">
        Kvartira
        <select v-model.number="chosenId">
          <option v-for="flat in FREE_FLATS" :key="flat.id" :value="flat.id">
            {{ flat.id }}-kvartira, {{ flat.rooms }} xonali, {{ flat.floor }}-qavat
          </option>
        </select>
      </label>

      <fieldset>
        <legend>Kun</legend>
        <label v-for="item in days" :key="item.number">
          <input v-model="day" type="radio" name="kun" :value="item.number" />
          <span
            ><b>{{ item.number }}</b> {{ item.name }}</span
          >
        </label>
      </fieldset>

      <fieldset>
        <legend>Soat</legend>
        <label v-for="item in HOURS" :key="item">
          <input v-model="hour" type="radio" name="soat" :value="item" />
          <span class="hour">{{ item }}</span>
        </label>
      </fieldset>

      <div class="pair">
        <label class="line">
          Ismingiz
          <input
            v-model="name"
            type="text"
            autocomplete="name"
            :aria-invalid="Boolean(errors.name)"
            aria-describedby="ism-xato"
          />
          <small id="ism-xato">{{ errors.name }}</small>
        </label>
        <label class="line">
          Telefon
          <input
            v-model="phone"
            type="tel"
            autocomplete="tel"
            placeholder="90 123 45 67"
            :aria-invalid="Boolean(errors.phone)"
            aria-describedby="telefon-xato"
          />
          <small id="telefon-xato">{{ errors.phone }}</small>
        </label>
      </div>

      <button type="submit">Ko‘rishga yozilish</button>
    </form>
  </section>
</template>

<style scoped>
.visit {
  --ring: var(--cobalt);

  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
  color: var(--cobalt);
  background: var(--sun);
  outline: none;
}

.picture {
  position: relative;
  min-height: 34rem;
  background: var(--night);
}

.picture img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.lit {
  opacity: 0;
}

.is-lit .lit {
  opacity: 1;
  animation: switch-on 0.5s linear;
}

@keyframes switch-on {
  0%,
  35%,
  60% {
    opacity: 0;
  }

  12%,
  50% {
    opacity: 0.8;
  }

  80%,
  100% {
    opacity: 1;
  }
}

form,
.answer {
  align-self: center;
  padding: clamp(3.5rem, 7vw, 6.5rem) var(--side) clamp(3.5rem, 7vw, 6.5rem)
    clamp(1.25rem, 5vw, 5rem);
}

.answer {
  outline: none;
}

.answer p {
  max-width: 30rem;
  margin: 1.3rem 0 0;
  font-size: 1.15rem;
  line-height: 1.45;
}

.answer button {
  margin-top: 2rem;
}

h2 {
  max-width: 9em;
  margin-bottom: 2rem;
}

.line {
  display: block;
  margin-top: 1.2rem;
}

.line input,
select {
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 3.3rem;
  margin-top: 0.4rem;
  padding: 0 1.1rem;
  border: 0;
  border-radius: 1.1rem;
  color: inherit;
  font: 600 1.05rem/1 var(--text);
  background: #fff;
}

.line input::placeholder {
  color: color-mix(in srgb, var(--cobalt) 55%, #fff);
  font-weight: 500;
}

select {
  padding-right: 2.8rem;
  appearance: none;
  text-overflow: ellipsis;
  background: #fff
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8' fill='none' stroke='%231a22e6' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1.5 1.5 4.5 4.5 4.5-4.5'/%3E%3C/svg%3E")
    calc(100% - 1.1rem) 50% / 0.8rem no-repeat;
}

[aria-invalid='true'] {
  box-shadow: 0 0 0 3px #d6180b;
}

small {
  display: block;
  min-height: 1.4em;
  margin-top: 0.35rem;
  color: #a30f04;
  font-size: 0.95rem;
  font-weight: 600;
}

fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 1.3rem 0 0;
  padding: 0;
  border: 0;
}

legend {
  margin-bottom: 0.4rem;
  padding: 0;
}

fieldset label {
  cursor: pointer;
}

fieldset input {
  position: absolute;
  opacity: 0;
}

fieldset span {
  display: block;
  min-width: 5.6rem;
  box-sizing: border-box;
  padding: 0.6rem 0.9rem 0.7rem;
  border-radius: 1.1rem;
  font-size: 0.95rem;
  line-height: 1.25;
  background: rgb(255 255 255 / 42%);
}

fieldset .hour {
  min-width: 0;
  padding-inline: 1.1rem;
  font-size: 1.05rem;
  font-weight: 600;
}

fieldset b {
  display: block;
  font: 850 1.7rem/1.1 var(--display);
}

input:checked + span {
  color: #fff;
  background: var(--cobalt);
}

input:focus-visible + span,
.line input:focus-visible,
select:focus-visible,
button:focus-visible {
  outline: 3px solid var(--cobalt);
  outline-offset: 3px;
}

.pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

button {
  margin-top: 0.9rem;
  padding: 1rem 1.7rem 1.08rem;
  border: 0;
  border-radius: 999px;
  color: var(--sun);
  font: 600 1.1rem/1.2 var(--text);
  background: var(--cobalt);
  cursor: pointer;
}

button:hover {
  background: var(--deep);
}

@media (width < 900px) {
  .visit {
    grid-template-columns: minmax(0, 1fr);
  }

  .picture {
    min-height: 0;
    aspect-ratio: 5 / 4;
  }

  form,
  .answer {
    padding: 3rem var(--side) 3.5rem;
  }

  .pair {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .is-lit .lit {
    animation: none;
  }
}
</style>
