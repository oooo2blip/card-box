<template>
  <div>
    <!-- 顶部操作栏 -->
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-gray-900">卡片列表</h1>
      <button
        @click="openCreateModal"
        class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
      >
        <span>+</span>
        <span>新建卡片</span>
      </button>
    </div>

    <!-- 搜索和筛选栏 -->
    <div class="bg-white rounded-lg shadow-sm p-4 mb-6">
      <div class="flex flex-wrap gap-4">
        <!-- 搜索框 -->
        <div class="flex-1 min-w-64">
          <input
            v-model="filters.search"
            @input="debouncedSearch"
            type="text"
            placeholder="搜索卡片标题或内容..."
            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <!-- 类型筛选 -->
        <select
          v-model="filters.type"
          @change="applyFilters"
          class="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">全部类型</option>
          <option v-for="type in cardTypes" :key="type" :value="type">
            {{ typeLabels[type] }}
          </option>
        </select>

        <!-- 标签筛选 -->
        <select
          v-model="selectedTag"
          @change="toggleTag"
          class="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">选择标签...</option>
          <option v-for="tag in allTags" :key="tag" :value="tag">
            {{ tag }}
          </option>
        </select>

        <!-- 收藏筛选 -->
        <label class="flex items-center space-x-2 cursor-pointer">
          <input
            v-model="filters.favorite"
            type="checkbox"
            @change="applyFilters"
            class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
          />
          <span class="text-sm text-gray-700">仅收藏</span>
        </label>

        <!-- 置顶筛选 -->
        <label class="flex items-center space-x-2 cursor-pointer">
          <input
            v-model="filters.pinned"
            type="checkbox"
            @change="applyFilters"
            class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
          />
          <span class="text-sm text-gray-700">仅置顶</span>
        </label>
      </div>

      <!-- 已选标签 -->
      <div v-if="filters.tags.length > 0" class="flex flex-wrap gap-2 mt-3">
        <span class="text-sm text-gray-500">已选标签:</span>
        <span
          v-for="tag in filters.tags"
          :key="tag"
          class="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded"
        >
          {{ tag }}
          <button @click="removeTag(tag)" class="ml-1 hover:text-blue-600">×</button>
        </span>
        <button
          @click="clearTags"
          class="text-sm text-gray-500 hover:text-gray-700"
        >
          清除全部
        </button>
      </div>
    </div>

    <!-- 卡片列表 -->
    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
      <p class="mt-4 text-gray-500">加载中...</p>
    </div>

    <div v-else-if="cards.length === 0" class="text-center py-12 bg-white rounded-lg shadow-sm">
      <div class="text-6xl mb-4">📭</div>
      <h3 class="text-lg font-medium text-gray-900 mb-2">暂无卡片</h3>
      <p class="text-gray-500 mb-4">开始创建你的第一张知识卡片吧</p>
      <button
        @click="openCreateModal"
        class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
      >
        新建卡片
      </button>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div
        v-for="card in cards"
        :key="card.id"
        class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200"
      >
        <!-- 卡片头部 -->
        <div class="p-4 border-b border-gray-100">
          <div class="flex items-start justify-between">
            <div class="flex-1 min-w-0">
              <div class="flex items-center space-x-2 mb-2">
                <span
                  v-if="card.is_pinned"
                  class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800"
                >
                  📌 置顶
                </span>
                <span
                  :class="[
                    'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                    typeColorClasses[card.type]
                  ]"
                >
                  {{ typeLabels[card.type] }}
                </span>
              </div>
              <h3
                @click="viewCard(card)"
                class="text-lg font-semibold text-gray-900 cursor-pointer hover:text-blue-600 truncate"
              >
                {{ card.title }}
              </h3>
            </div>
            <div class="flex items-center space-x-1 ml-2">
              <button
                @click="toggleFavorite(card)"
                class="p-1 rounded hover:bg-gray-100 transition-colors"
                :title="card.is_favorite ? '取消收藏' : '收藏'"
              >
                <span :class="card.is_favorite ? 'text-yellow-500' : 'text-gray-400'">
                  {{ card.is_favorite ? '⭐' : '☆' }}
                </span>
              </button>
              <button
                @click="togglePinned(card)"
                class="p-1 rounded hover:bg-gray-100 transition-colors"
                :title="card.is_pinned ? '取消置顶' : '置顶'"
              >
                <span :class="card.is_pinned ? 'text-yellow-500' : 'text-gray-400'">
                  📌
                </span>
              </button>
            </div>
          </div>
        </div>

        <!-- 卡片内容预览 -->
        <div class="p-4">
          <p class="text-gray-600 text-sm line-clamp-3 mb-4" v-html="previewContent(card.content)">
          </p>

          <!-- 标签 -->
          <div v-if="card.tags && card.tags.length > 0" class="flex flex-wrap gap-1 mb-3">
            <span
              v-for="tag in card.tags"
              :key="tag"
              class="inline-flex items-center px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded"
            >
              #{{ tag }}
            </span>
          </div>

          <!-- 时间 -->
          <div class="text-xs text-gray-400">
            创建于 {{ formatDate(card.created_at) }}
          </div>
        </div>

        <!-- 卡片操作 -->
        <div class="px-4 py-2 bg-gray-50 rounded-b-lg flex justify-end space-x-2">
          <button
            @click="viewCard(card)"
            class="text-blue-600 hover:text-blue-700 text-sm"
          >
            查看
          </button>
          <button
            @click="openEditModal(card)"
            class="text-gray-600 hover:text-gray-900 text-sm"
          >
            编辑
          </button>
          <button
            @click="confirmDelete(card)"
            class="text-red-600 hover:text-red-700 text-sm"
          >
            删除
          </button>
        </div>
      </div>
    </div>

    <!-- 创建/编辑卡片模态框 -->
    <CardModal
      v-if="showModal"
      :card="editingCard"
      @close="closeModal"
      @save="handleSave"
    />

    <!-- 确认删除模态框 -->
    <div v-if="showDeleteConfirm" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold mb-4">确认删除</h3>
        <p class="text-gray-600 mb-6">
          确定要删除卡片「{{ cardToDelete?.title }}」吗？此操作无法撤销。
        </p>
        <div class="flex justify-end space-x-3">
          <button
            @click="cancelDelete"
            class="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            取消
          </button>
          <button
            @click="executeDelete"
            class="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            删除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCardsStore } from '../stores/cards'
import { useRelationsStore } from '../stores/relations'
import CardModal from '../components/CardModal.vue'
import { marked } from 'marked'

const router = useRouter()
const cardsStore = useCardsStore()
const relationsStore = useRelationsStore()

const cards = computed(() => cardsStore.cards)
const loading = computed(() => cardsStore.loading)
const allTags = computed(() => cardsStore.allTags)
const cardTypes = computed(() => cardsStore.cardTypes)
const typeLabels = computed(() => cardsStore.typeLabels)

const filters = ref({
  search: '',
  tags: [],
  type: '',
  favorite: false,
  pinned: false
})

const selectedTag = ref('')
const showModal = ref(false)
const editingCard = ref(null)
const showDeleteConfirm = ref(false)
const cardToDelete = ref(null)
let searchTimeout = null

const typeColorClasses = {
  concept: 'bg-blue-100 text-blue-800',
  idea: 'bg-green-100 text-green-800',
  question: 'bg-purple-100 text-purple-800',
  conclusion: 'bg-orange-100 text-orange-800'
}

const debouncedSearch = () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    applyFilters()
  }, 300)
}

const applyFilters = () => {
  const filterParams = {}
  if (filters.value.search) filterParams.search = filters.value.search
  if (filters.value.tags.length > 0) filterParams.tags = filters.value.tags
  if (filters.value.type) filterParams.type = filters.value.type
  if (filters.value.favorite) filterParams.favorite = filters.value.favorite
  if (filters.value.pinned) filterParams.pinned = filters.value.pinned
  
  cardsStore.fetchCards(filterParams)
}

const toggleTag = () => {
  if (selectedTag.value && !filters.value.tags.includes(selectedTag.value)) {
    filters.value.tags.push(selectedTag.value)
    applyFilters()
  }
  selectedTag.value = ''
}

const removeTag = (tag) => {
  filters.value.tags = filters.value.tags.filter(t => t !== tag)
  applyFilters()
}

const clearTags = () => {
  filters.value.tags = []
  applyFilters()
}

const openCreateModal = () => {
  editingCard.value = null
  showModal.value = true
}

const openEditModal = (card) => {
  editingCard.value = { ...card }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingCard.value = null
}

const handleSave = async (cardData) => {
  try {
    if (editingCard.value) {
      await cardsStore.updateCard(editingCard.value.id, cardData)
    } else {
      await cardsStore.createCard(cardData)
    }
    closeModal()
  } catch (error) {
    console.error('保存卡片失败:', error)
  }
}

const confirmDelete = (card) => {
  cardToDelete.value = card
  showDeleteConfirm.value = true
}

const cancelDelete = () => {
  showDeleteConfirm.value = false
  cardToDelete.value = null
}

const executeDelete = async () => {
  try {
    await cardsStore.deleteCard(cardToDelete.value.id)
    await relationsStore.fetchRelations()
    cancelDelete()
  } catch (error) {
    console.error('删除卡片失败:', error)
  }
}

const toggleFavorite = async (card) => {
  await cardsStore.toggleFavorite(card)
}

const togglePinned = async (card) => {
  await cardsStore.togglePinned(card)
}

const viewCard = (card) => {
  router.push(`/cards/${card.id}`)
}

const previewContent = (content) => {
  if (!content) return ''
  const html = marked(content)
  return html
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>
