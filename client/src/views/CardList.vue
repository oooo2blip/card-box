<template>
  <div>
    <WelcomePage
      v-if="showWelcomePage"
      @create="openCreateModal"
      @loadSample="loadSampleData"
    />

    <template v-else>
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold text-gray-900">卡片列表</h1>
        <div class="flex items-center space-x-3">
          <button
            @click="loadSampleData"
            class="text-gray-600 hover:text-gray-900 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            📖 加载示例
          </button>
          <button
            @click="openCreateModal"
            class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
          >
            <span>+</span>
            <span>新建卡片</span>
          </button>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div class="flex flex-wrap gap-4">
          <div class="flex-1 min-w-64">
            <div class="relative">
              <input
                v-model="filters.search"
                @input="handleSearchInput"
                type="text"
                placeholder="搜索卡片标题或内容..."
                class="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <div
                v-if="searchLoading"
                class="absolute right-3 top-1/2 transform -translate-y-1/2"
              >
                <div class="inline-block animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
              </div>
              <button
                v-if="filters.search && !searchLoading"
                @click="clearSearch"
                class="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>
          </div>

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

          <label class="flex items-center space-x-2 cursor-pointer">
            <input
              v-model="filters.favorite"
              type="checkbox"
              @change="applyFilters"
              class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
            <span class="text-sm text-gray-700">仅收藏</span>
          </label>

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

      <div v-if="filters.search && searchResults.length > 0">
        <div class="mb-4 text-sm text-gray-500">
          找到 <span class="font-medium text-gray-900">{{ searchResults.length }}</span> 个匹配结果
        </div>
        <div class="space-y-3">
          <div
            v-for="card in searchResults"
            :key="card.id"
            class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 p-4"
          >
            <div class="flex items-start justify-between">
              <div class="flex-1 min-w-0">
                <div class="flex items-center space-x-2 mb-2">
                  <span v-if="card.is_pinned" class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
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
                  <span v-if="card.is_favorite" class="text-yellow-500">⭐</span>
                </div>
                <h3
                  @click="viewCard(card)"
                  class="text-lg font-semibold text-gray-900 cursor-pointer hover:text-blue-600 mb-2"
                  v-html="card.title_highlighted || card.title"
                ></h3>
                <div
                  v-if="card.snippet"
                  class="text-gray-600 text-sm line-clamp-2 mb-3"
                  v-html="card.snippet_highlighted || card.snippet"
                ></div>
                <div v-if="card.tags && card.tags.length > 0" class="flex flex-wrap gap-1">
                  <span
                    v-for="tag in card.tags"
                    :key="tag"
                    class="inline-flex items-center px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded"
                  >
                    #{{ tag }}
                  </span>
                </div>
              </div>
              <div class="flex items-center space-x-1 ml-4">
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
            <div class="mt-3 pt-3 border-t border-gray-100 flex justify-between items-center">
              <span class="text-xs text-gray-400">
                {{ formatDate(card.created_at) }}
              </span>
              <div class="flex items-center space-x-2">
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
        </div>
      </div>

      <div v-else-if="loading">
        <div class="text-center py-12">
          <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
          <p class="mt-4 text-gray-500">加载中...</p>
        </div>
      </div>

      <div v-else-if="cards.length === 0">
        <div class="text-center py-12 bg-white rounded-lg shadow-sm">
          <div class="text-6xl mb-4">🔍</div>
          <h3 class="text-lg font-medium text-gray-900 mb-2">没有找到匹配的卡片</h3>
          <p class="text-gray-500 mb-4">请尝试调整筛选条件</p>
          <button
            @click="resetFilters"
            class="text-blue-600 hover:text-blue-700"
          >
            清除所有筛选
          </button>
        </div>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="card in cards"
          :key="card.id"
          class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200"
        >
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

          <div class="p-4">
            <p class="text-gray-600 text-sm line-clamp-3 mb-4" v-html="previewContent(card.content)">
            </p>

            <div v-if="card.tags && card.tags.length > 0" class="flex flex-wrap gap-1 mb-3">
              <span
                v-for="tag in card.tags"
                :key="tag"
                class="inline-flex items-center px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded"
              >
                #{{ tag }}
              </span>
            </div>

            <div class="text-xs text-gray-400">
              创建于 {{ formatDate(card.created_at) }}
            </div>
          </div>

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
    </template>

    <CardModal
      v-if="showModal"
      :card="editingCard"
      @close="closeModal"
      @save="handleSave"
    />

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
import { useToastStore } from '../stores/toast'
import CardModal from '../components/CardModal.vue'
import WelcomePage from '../components/WelcomePage.vue'
import { marked } from 'marked'
import { v4 as uuidv4 } from 'uuid'

const router = useRouter()
const cardsStore = useCardsStore()
const relationsStore = useRelationsStore()
const toastStore = useToastStore()

const allCards = computed(() => cardsStore.cards)
const cards = computed(() => cardsStore.cards)
const loading = computed(() => cardsStore.loading)
const searchLoading = computed(() => cardsStore.searchLoading)
const searchResults = computed(() => cardsStore.searchResults)
const allTags = computed(() => cardsStore.allTags)
const cardTypes = computed(() => cardsStore.cardTypes)
const typeLabels = computed(() => cardsStore.typeLabels)

const showWelcomePage = computed(() => {
  const hasFilters = filters.value.search || filters.value.tags.length > 0 || filters.value.type || filters.value.favorite || filters.value.pinned
  return allCards.value.length === 0 && !hasFilters
})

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

const sampleData = {
  cards: [
    {
      id: uuidv4(),
      title: '什么是知识卡片？',
      content: '# 知识卡片的定义\n\n知识卡片是一种将信息碎片化整理的工具，每个卡片包含一个独立的知识点。\n\n## 特点\n\n- **原子化**：每个卡片只包含一个核心概念\n- **可连接**：卡片之间可以建立关系\n- **可追溯**：记录创建和修改时间\n\n> 知识卡片是构建个人知识管理系统的基础单元。\n\n你可以使用 [[如何有效使用标签系统？]] 来了解更多标签技巧。',
      tags: ['知识管理', '卡片盒笔记法'],
      type: 'concept',
      is_favorite: true,
      is_pinned: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: uuidv4(),
      title: '如何有效使用标签系统？',
      content: '# 标签使用技巧\n\n标签系统是知识管理中的重要工具，但使用不当反而会增加负担。\n\n## 最佳实践\n\n1. **少即是多**：不要为每个卡片都加太多标签\n2. **层次清晰**：使用命名空间如 `项目/XXX`\n3. **定期清理**：定期审查并合并重复标签\n\n```\n// 好的标签示例\n- 知识管理\n- 项目/2024年度计划\n- 待复习\n```\n\n参考 [[什么是知识卡片？]] 了解基础知识。',
      tags: ['知识管理', '标签', '效率'],
      type: 'idea',
      is_favorite: false,
      is_pinned: false,
      created_at: new Date(Date.now() - 86400000).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: uuidv4(),
      title: '数字笔记 vs 纸质笔记：哪个更好？',
      content: '# 数字笔记 vs 纸质笔记\n\n这是一个常见的问题，但答案其实取决于**使用场景**。\n\n## 数字笔记的优势\n\n- 搜索方便\n- 易于备份同步\n- 可以嵌入多媒体\n\n## 纸质笔记的优势\n\n- 书写过程促进记忆\n- 可以自由涂鸦\n- 无屏幕干扰\n\n> 最佳实践：结合使用！用纸质笔记思考，用数字笔记归档。',
      tags: ['笔记方法', '效率'],
      type: 'question',
      is_favorite: true,
      is_pinned: false,
      created_at: new Date(Date.now() - 172800000).toISOString(),
      updated_at: new Date(Date.now() - 172800000).toISOString()
    },
    {
      id: uuidv4(),
      title: '知识管理的核心原则',
      content: '# 知识管理的核心原则\n\n经过多年实践，我总结出以下几个核心原则：\n\n## 1. 输出导向\n\n知识管理不是为了收集，而是为了**输出**。\n\n## 2. 定期回顾\n\n不回顾的知识等于没有管理。建议每周回顾一次。\n\n## 3. 建立连接\n\n知识不是孤立的，建立卡片之间的关系是关键。\n\n## 结论\n\n> 好的知识管理系统应该像第二大脑，随时可以调用。',
      tags: ['知识管理', '原则'],
      type: 'conclusion',
      is_favorite: false,
      is_pinned: false,
      created_at: new Date(Date.now() - 259200000).toISOString(),
      updated_at: new Date(Date.now() - 259200000).toISOString()
    }
  ],
  relations: []
}

const setupSampleRelations = () => {
  const cards = sampleData.cards
  
  sampleData.relations = [
    {
      id: uuidv4(),
      from_card_id: cards[0].id,
      to_card_id: cards[1].id,
      relation_type: 'derive',
      created_at: new Date().toISOString()
    },
    {
      id: uuidv4(),
      from_card_id: cards[0].id,
      to_card_id: cards[3].id,
      relation_type: 'support',
      created_at: new Date().toISOString()
    },
    {
      id: uuidv4(),
      from_card_id: cards[2].id,
      to_card_id: cards[3].id,
      relation_type: 'similar',
      created_at: new Date().toISOString()
    }
  ]
}

setupSampleRelations()

const loadSampleData = async () => {
  try {
    const { default: axios } = await import('axios')
    await axios.post('/api/import', sampleData)
    await cardsStore.fetchCards()
    await relationsStore.fetchRelations()
    toastStore.success('示例数据加载成功！')
  } catch (error) {
    console.error('加载示例数据失败:', error)
    toastStore.error('加载示例数据失败')
  }
}

const handleSearchInput = () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(async () => {
    if (filters.value.search.trim()) {
      await cardsStore.searchCards(filters.value.search, 20)
    } else {
      applyFilters()
    }
  }, 300)
}

const clearSearch = () => {
  filters.value.search = ''
  cardsStore.searchResults = []
  applyFilters()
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

const resetFilters = () => {
  filters.value = {
    search: '',
    tags: [],
    type: '',
    favorite: false,
    pinned: false
  }
  selectedTag.value = ''
  cardsStore.searchResults = []
  cardsStore.fetchCards()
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
      toastStore.success('编辑保存成功！')
    } else {
      await cardsStore.createCard(cardData)
      toastStore.success('创建内容成功！')
    }
    closeModal()
  } catch (error) {
    console.error('保存卡片失败:', error)
    toastStore.error('保存失败，请重试')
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
    toastStore.success('删除成功！')
  } catch (error) {
    console.error('删除卡片失败:', error)
    toastStore.error('删除失败，请重试')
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
  let processedContent = content
  processedContent = cardsStore.renderWikiLinks(processedContent, allCards.value)
  const html = marked(processedContent)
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
