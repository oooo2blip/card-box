<template>
  <div class="min-h-screen bg-gray-50">
    <!-- 导航栏 -->
    <nav class="bg-white shadow-sm border-b">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
          <div class="flex items-center">
            <router-link to="/" class="text-xl font-bold text-gray-800">
              📚 知识卡片盒
            </router-link>
          </div>
          <div class="flex items-center space-x-4">
            <router-link
              to="/cards"
              class="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium transition-colors"
              :class="{ 'bg-gray-100 text-gray-900': $route.path.startsWith('/cards') }"
            >
              卡片列表
            </router-link>
            <router-link
              to="/graph"
              class="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium transition-colors"
              :class="{ 'bg-gray-100 text-gray-900': $route.path === '/graph' }"
            >
              知识图谱
            </router-link>
            <router-link
              to="/timeline"
              class="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium transition-colors"
              :class="{ 'bg-gray-100 text-gray-900': $route.path === '/timeline' }"
            >
              时间轴
            </router-link>
            <router-link
              to="/data"
              class="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium transition-colors"
              :class="{ 'bg-gray-100 text-gray-900': $route.path === '/data' }"
            >
              数据管理
            </router-link>
          </div>
        </div>
      </div>
    </nav>

    <!-- 主内容区域 -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <router-view />
    </main>

    <!-- Toast 通知 -->
    <ToastContainer />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useCardsStore } from './stores/cards'
import { useRelationsStore } from './stores/relations'
import ToastContainer from './components/ToastContainer.vue'

const cardsStore = useCardsStore()
const relationsStore = useRelationsStore()

onMounted(async () => {
  await cardsStore.fetchCards()
  await relationsStore.fetchRelations()
})
</script>
