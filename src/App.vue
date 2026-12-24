<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import FlatList from './FlatList.vue'
import PaymentSection from './PaymentSection.vue'
import VisitForm from './VisitForm.vue'
import WorldStage from './WorldStage.vue'
import YardSection from './YardSection.vue'
import { followAddress } from './state'

let stopFollowing: (() => void) | null = null
onMounted(() => (stopFollowing = followAddress()))
onUnmounted(() => stopFollowing?.())
</script>

<template>
  <a class="skip" href="#kvartiralar">Kvartiralar ro‘yxatiga o‘tish</a>
  <main>
    <WorldStage />
    <FlatList />
    <PaymentSection />
    <YardSection />
    <VisitForm />
  </main>
  <footer>
    <p>
      Chiroq o‘ylab topilgan uy. Bu sahifa konsept: narxlar, masofalar va kvartiralar namuna,
      yozilgan ma’lumot hech qayerga yuborilmaydi. Quyosh vaqtlari esa Toshkent uchun hisoblangan.
    </p>
    <a href="https://github.com/muhammadumar344/chiroq">Kodi GitHub’da</a>
  </footer>
</template>
