<template>
  <div>
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-gray-900">知识图谱</h1>
    </div>

    <!-- 筛选栏 -->
    <div class="bg-white rounded-lg shadow-sm p-4 mb-6">
      <div class="flex flex-wrap gap-4 items-center">
        <!-- 类型筛选 -->
        <div class="flex items-center space-x-2">
          <label class="text-sm text-gray-600">类型:</label>
          <select
            v-model="filters.type"
            @change="updateChart"
            class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">全部</option>
            <option v-for="type in cardTypes" :key="type" :value="type">
              {{ typeLabels[type] }}
            </option>
          </select>
        </div>

        <!-- 标签筛选 -->
        <div class="flex items-center space-x-2">
          <label class="text-sm text-gray-600">标签:</label>
          <select
            v-model="filters.tag"
            @change="updateChart"
            class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">全部</option>
            <option v-for="tag in allTags" :key="tag" :value="tag">
              {{ tag }}
            </option>
          </select>
        </div>

        <!-- 聚焦卡片 -->
        <div class="flex items-center space-x-2">
          <label class="text-sm text-gray-600">聚焦:</label>
          <select
            v-model="focusCardId"
            @change="updateChart"
            class="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">全部卡片</option>
            <option v-for="card in cards" :key="card.id" :value="card.id">
              {{ card.title }}
            </option>
          </select>
        </div>

        <!-- 重置按钮 -->
        <button
          @click="resetFilters"
          class="px-4 py-1.5 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          重置
        </button>
      </div>
    </div>

    <!-- 图例 -->
    <div class="bg-white rounded-lg shadow-sm p-4 mb-6">
      <div class="flex flex-wrap gap-6">
        <!-- 节点类型图例 -->
        <div class="flex items-center space-x-2">
          <span class="text-sm font-medium text-gray-700">节点类型:</span>
          <span
            v-for="type in cardTypes"
            :key="type"
            class="inline-flex items-center space-x-1"
          >
            <span
              class="w-3 h-3 rounded-full"
              :style="{ backgroundColor: typeColors[type] }"
            ></span>
            <span class="text-sm text-gray-600">{{ typeLabels[type] }}</span>
          </span>
        </div>

        <!-- 边类型图例 -->
        <div class="flex items-center space-x-2">
          <span class="text-sm font-medium text-gray-700">关系类型:</span>
          <span
            v-for="type in relationTypes"
            :key="type"
            class="inline-flex items-center space-x-1"
          >
            <span
              class="w-6 h-0.5"
              :style="{ backgroundColor: relationColors[type] }"
            ></span>
            <span class="text-sm text-gray-600">{{ relationLabels[type] }}</span>
          </span>
        </div>
      </div>
    </div>

    <!-- 图表容器 -->
    <div class="bg-white rounded-lg shadow-sm p-4">
      <div
        ref="chartRef"
        class="w-full h-[600px]"
      ></div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { useCardsStore } from '../stores/cards'
import { useRelationsStore } from '../stores/relations'

const router = useRouter()
const cardsStore = useCardsStore()
const relationsStore = useRelationsStore()

const chartRef = ref(null)
let chartInstance = null

const filters = ref({
  type: '',
  tag: ''
})
const focusCardId = ref('')

const cards = computed(() => cardsStore.cards)
const allTags = computed(() => cardsStore.allTags)
const cardTypes = computed(() => cardsStore.cardTypes)
const typeLabels = computed(() => cardsStore.typeLabels)
const relationTypes = computed(() => cardsStore.relationTypes)
const relationLabels = computed(() => cardsStore.relationLabels)

const typeColors = {
  concept: '#3B82F6',
  idea: '#22C55E',
  question: '#A855F7',
  conclusion: '#F97316'
}

const relationColors = {
  support: '#22C55E',
  oppose: '#EF4444',
  derive: '#3B82F6',
  similar: '#6B7280'
}

const getChartData = () => {
  let filteredCards = [...cards.value]
  const relations = [...relationsStore.relations]

  if (filters.value.type) {
    filteredCards = filteredCards.filter(c => c.type === filters.value.type)
  }

  if (filters.value.tag) {
    filteredCards = filteredCards.filter(c => c.tags && c.tags.includes(filters.value.tag))
  }

  if (focusCardId.value) {
    const relatedCardIds = new Set([focusCardId.value])
    relations.forEach(rel => {
      if (rel.from_card_id === focusCardId.value) {
        relatedCardIds.add(rel.to_card_id)
      } else if (rel.to_card_id === focusCardId.value) {
        relatedCardIds.add(rel.from_card_id)
      }
    })
    filteredCards = filteredCards.filter(c => relatedCardIds.has(c.id))
  }

  const cardIdSet = new Set(filteredCards.map(c => c.id))
  const filteredRelations = relations.filter(rel =>
    cardIdSet.has(rel.from_card_id) && cardIdSet.has(rel.to_card_id)
  )

  const nodes = filteredCards.map(card => ({
    id: card.id,
    name: card.title,
    category: card.type,
    symbolSize: card.is_favorite ? 50 : 35,
    itemStyle: {
      color: typeColors[card.type]
    },
    label: {
      show: true,
      fontSize: 12
    }
  }))

  const links = filteredRelations.map(rel => ({
    source: rel.from_card_id,
    target: rel.to_card_id,
    lineStyle: {
      color: relationColors[rel.relation_type],
      width: 2,
      curveness: 0.2
    },
    label: {
      show: true,
      formatter: relationLabels[rel.relation_type],
      fontSize: 10,
      color: '#666'
    }
  }))

  const categories = cardTypes.value.map(type => ({
    name: typeLabels[type]
  }))

  return {
    nodes,
    links,
    categories
  }
}

const initChart = () => {
  if (!chartRef.value) return

  chartInstance = echarts.init(chartRef.value)

  chartInstance.on('click', (params) => {
    if (params.dataType === 'node') {
      router.push(`/cards/${params.data.id}`)
    }
  })

  updateChart()
}

const updateChart = () => {
  if (!chartInstance) return

  const { nodes, links, categories } = getChartData()

  const option = {
    title: {
      text: '卡片关系网络',
      subtext: '点击节点查看卡片详情',
      left: 'center'
    },
    tooltip: {
      trigger: 'item',
      formatter: (params) => {
        if (params.dataType === 'node') {
          const card = cards.value.find(c => c.id === params.data.id)
          if (card) {
            return `<div><strong>${card.title}</strong></div>
                    <div>类型: ${typeLabels[card.type]}</div>
                    <div>标签: ${card.tags?.join(', ') || '无'}</div>
                    ${card.is_favorite ? '<div>⭐ 已收藏</div>' : ''}`
          }
        }
        return params.name
      }
    },
    legend: [{
      data: categories.map(c => c.name),
      left: 'left',
      orient: 'vertical'
    }],
    series: [{
      type: 'graph',
      layout: 'force',
      animation: true,
      roam: true,
      label: {
        position: 'right',
        formatter: '{b}'
      },
      draggable: true,
      data: nodes,
      categories: categories,
      force: {
        edgeLength: 120,
        repulsion: 400,
        gravity: 0.1
      },
      edges: links,
      lineStyle: {
        opacity: 0.9,
        width: 2,
        curveness: 0.2
      },
      emphasis: {
        focus: 'adjacency',
        lineStyle: {
          width: 4
        }
      }
    }]
  }

  chartInstance.setOption(option)
}

const resetFilters = () => {
  filters.value = {
    type: '',
    tag: ''
  }
  focusCardId.value = ''
  updateChart()
}

const handleResize = () => {
  if (chartInstance) {
    chartInstance.resize()
  }
}

onMounted(async () => {
  await cardsStore.fetchCards()
  await relationsStore.fetchRelations()
  await nextTick()
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  if (chartInstance) {
    chartInstance.dispose()
    chartInstance = null
  }
})

watch(() => [cards.value, relationsStore.relations], () => {
  updateChart()
}, { deep: true })
</script>
