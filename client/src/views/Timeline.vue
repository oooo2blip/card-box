<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-gray-900">时间轴</h1>
    </div>

    <!-- 筛选栏 -->
    <div class="bg-white rounded-lg shadow-sm p-4 mb-6">
      <div class="flex flex-wrap gap-4 items-center">
        <!-- 时间排序方式 -->
        <div class="flex items-center space-x-2">
          <label class="text-sm text-gray-600">排序方式:</label>
          <select
            v-model="sortBy"
            @change="applySort"
            class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="created_at">按创建时间</option>
            <option value="updated_at">按更新时间</option>
          </select>
          <select
            v-model="sortOrder"
            @change="applySort"
            class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="desc">降序（新在前）</option>
            <option value="asc">升序（旧在前）</option>
          </select>
        </div>

        <!-- 类型筛选 -->
        <div class="flex items-center space-x-2">
          <label class="text-sm text-gray-600">类型:</label>
          <select
            v-model="filters.type"
            @change="applyFilters"
            class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">全部类型</option>
            <option v-for="type in cardTypes" :key="type" :value="type">
              {{ typeLabels[type] }}
            </option>
          </select>
        </div>

        <!-- 标签筛选 -->
        <div class="flex items-center space-x-2">
          <label class="text-sm text-gray-600">标签:</label>
          <select
            v-model="selectedTag"
            @change="toggleTag"
            class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">选择标签...</option>
            <option v-for="tag in allTags" :key="tag" :value="tag">
              {{ tag }}
            </option>
          </select>
        </div>

        <!-- 已选标签 -->
        <div v-if="filters.tags.length > 0" class="flex flex-wrap gap-2">
          <span
            v-for="tag in filters.tags"
            :key="tag"
            class="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded"
          >
            #{{ tag }}
            <button @click="removeTag(tag)" class="ml-1 hover:text-blue-600">×</button>
          </span>
        </div>
      </div>
    </div>

    <!-- 时间轴 -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
      <p class="mt-4 text-gray-500">加载中...</p>
    </div>

    <div v-else-if="groupedCards.length === 0" class="text-center py-12 bg-white rounded-lg shadow-sm">
      <div class="text-6xl mb-4">📅</div>
      <h3 class="text-lg font-medium text-gray-900 mb-2">暂无卡片</h3>
      <p class="text-gray-500">时间轴上将显示卡片的创建和更新历史</p>
    </div>

    <div v-else class="relative">
      <!-- 中心时间线 -->
      <div class="absolute left-1/2 transform -translate-x-1/2 w-1 bg-gray-200 h-full rounded-full"></div>

      <!-- 时间轴项目 -->
      <div
        v-for="(group, dateKey, index) in groupedCards"
        :key="dateKey"
        class="relative mb-12"
      >
        <!-- 日期标记 -->
        <div class="flex justify-center mb-6">
          <div class="bg-white px-6 py-2 rounded-full shadow-sm border border-gray-200 z-10">
            <span class="text-sm font-medium text-gray-700">{{ formatDateKey(dateKey) }}</span>
            <span class="ml-2 text-xs text-gray-400">({{ group.length }} 张卡片)</span>
          </div>
        </div>

        <!-- 卡片组 -->
        <div
          v-for="(card, cardIndex) in group"
          :key="card.id"
          :class="[
            'flex items-center mb-6',
            cardIndex % 2 === 0 ? 'justify-end' : 'justify-start'
          ]"
        >
          <!-- 左侧卡片 -->
          <div
            v-if="cardIndex % 2 === 1"
            class="w-5/12"
          >
            <div
              @click="viewCard(card)"
              class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer border border-gray-200"
            >
              <div class="p-4">
                <div class="flex items-center space-x-2 mb-2">
                  <span
                    :class="[
                      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                      typeColorClasses[card.type]
                    ]"
                  >
                    {{ typeLabels[card.type] }}
                  </span>
                  <span v-if="card.is_favorite" class="text-yellow-500 text-xs">⭐</span>
                  <span v-if="card.is_pinned" class="text-yellow-500 text-xs">📌</span>
                </div>
                <h3 class="font-semibold text-gray-900 mb-2">{{ card.title }}</h3>
                <p class="text-sm text-gray-500 line-clamp-2" v-html="previewContent(card.content)"></p>
              </div>
              <div class="px-4 py-2 bg-gray-50 rounded-b-lg text-xs text-gray-400">
                <span v-if="sortBy === 'created_at'">创建于</span>
                <span v-else>更新于</span>
                {{ formatTime(getCardTime(card)) }}
              </div>
            </div>
          </div>

          <!-- 时间节点 -->
          <div class="w-2/12 flex justify-center">
            <div
              class="w-4 h-4 rounded-full border-4 border-white shadow-sm z-10"
              :style="{ backgroundColor: typeColors[card.type] }"
            ></div>
          </div>

          <!-- 右侧卡片 -->
          <div
            v-if="cardIndex % 2 === 0"
            class="w-5/12"
          >
            <div
              @click="viewCard(card)"
              class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer border border-gray-200"
            >
              <div class="p-4">
                <div class="flex items-center space-x-2 mb-2">
                  <span
                    :class="[
                      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                      typeColorClasses[card.type]
                    ]"
                  >
                    {{ typeLabels[card.type] }}
                  </span>
                  <span v-if="card.is_favorite" class="text-yellow-500 text-xs">⭐</span>
                  <span v-if="card.is_pinned" class="text-yellow-500 text-xs">📌</span>
                </div>
                <h3 class="font-semibold text-gray-900 mb-2">{{ card.title }}</h3>
                <p class="text-sm text-gray-500 line-clamp-2" v-html="previewContent(card.content)"></p>
              </div>
              <div class="px-4 py-2 bg-gray-50 rounded-b-lg text-xs text-gray-400">
                <span v-if="sortBy === 'created_at'">创建于</span>
                <span v-else>更新于</span>
                {{ formatTime(getCardTime(card)) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCardsStore } from '../stores/cards'
import { marked } from 'marked'

const router = useRouter()
const cardsStore = useCardsStore()

const sortBy = ref('created_at')
const sortOrder = ref('desc')
const selectedTag = ref('')
const filters = ref({
  type: '',
  tags: []
})

const cards = computed(() => cardsStore.cards)
const loading = computed(() => cardsStore.loading)
const allTags = computed(() => cardsStore.allTags)
const cardTypes = computed(() => cardsStore.cardTypes)
const typeLabels = computed(() => cardsStore.typeLabels)

const typeColors = {
  concept: '#3B82F6',
  idea: '#22C55E',
  question: '#A855F7',
  conclusion: '#F97316'
}

const typeColorClasses = {
  concept: 'bg-blue-100 text-blue-800',
  idea: 'bg-green-100 text-green-800',
  question: 'bg-purple-100 text-purple-800',
  conclusion: 'bg-orange-100 text-orange-800'
}

const filteredCards = computed(() => {
  let result = [...cards.value]

  if (filters.value.type) {
    result = result.filter(c => c.type === filters.value.type)
  }

  if (filters.value.tags.length > 0) {
    result = result.filter(c => {
      if (!c.tags) return false
      return filters.value.tags.some(tag => c.tags.includes(tag))
    })
  }

  return result
})

const sortedCards = computed(() => {
  return [...filteredCards.value].sort((a, b) => {
    const timeA = getCardTime(a)
    const timeB = getCardTime(b)
    
    if (sortOrder.value === 'desc') {
      return new Date(timeB) - new Date(timeA)
    } else {
      return new Date(timeA) - new Date(timeB)
    }
  })
})

const groupedCards = computed(() => {
  const groups = {}
  
  sortedCards.value.forEach(card => {
    const dateKey = getDateKey(getCardTime(card))
    if (!groups[dateKey]) {
      groups[dateKey] = []
    }
    groups[dateKey].push(card)
  })

  if (sortOrder.value === 'asc') {
    const sortedKeys = Object.keys(groups).sort((a, b) => new Date(a) - new Date(b))
    const sortedGroups = {}
    sortedKeys.forEach(key => {
      sortedGroups[key] = groups[key]
    })
    return sortedGroups
  }

  return groups
})

const getCardTime = (card) => {
  return sortBy.value === 'created_at' ? card.created_at : card.updated_at
}

const getDateKey = (dateString) => {
  const date = new Date(dateString)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const formatDateKey = (dateKey) => {
  const date = new Date(dateKey)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  const todayStr = getDateKey(today.toISOString())
  const yesterdayStr = getDateKey(yesterday.toISOString())

  if (dateKey === todayStr) {
    return '今天'
  } else if (dateKey === yesterdayStr) {
    return '昨天'
  }

  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  })
}

const formatTime = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

const applySort = () => {
  // computed 会自动处理
}

const applyFilters = () => {
  // computed 会自动处理
}

const toggleTag = () => {
  if (selectedTag.value && !filters.value.tags.includes(selectedTag.value)) {
    filters.value.tags.push(selectedTag.value)
  }
  selectedTag.value = ''
}

const removeTag = (tag) => {
  filters.value.tags = filters.value.tags.filter(t => t !== tag)
}

const previewContent = (content) => {
  if (!content) return ''
  const html = marked(content)
  return html.replace(/<[^>]*>/g, ' ').trim()
}

const viewCard = (card) => {
  router.push(`/cards/${card.id}`)
}

onMounted(async () => {
  await cardsStore.fetchCards()
})
</script>
