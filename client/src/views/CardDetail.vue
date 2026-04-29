<template>
  <div>
    <div class="flex items-center space-x-2 mb-6">
      <router-link to="/cards" class="text-blue-600 hover:text-blue-700">卡片列表</router-link>
      <span class="text-gray-400">/</span>
      <span class="text-gray-700">{{ card?.title || '加载中...' }}</span>
    </div>

    <div v-if="loading" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent"></div>
      <p class="mt-4 text-gray-500">加载中...</p>
    </div>

    <div v-else-if="!card" class="text-center py-12 bg-white rounded-lg shadow-sm">
      <div class="text-6xl mb-4">❓</div>
      <h3 class="text-lg font-medium text-gray-900 mb-2">卡片不存在</h3>
      <p class="text-gray-500 mb-4">该卡片可能已被删除</p>
      <router-link to="/cards" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors">
        返回列表
      </router-link>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2 space-y-6">
        <div class="bg-white rounded-lg shadow-sm">
          <div class="p-6 border-b border-gray-100">
            <div class="flex items-start justify-between">
              <div class="flex-1">
                <div class="flex items-center space-x-2 mb-3 flex-wrap gap-1">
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
                  <span
                    v-if="card.is_favorite"
                    class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800"
                  >
                    ⭐ 收藏
                  </span>
                </div>
                <h1 class="text-2xl font-bold text-gray-900">{{ card.title }}</h1>
              </div>
            </div>
          </div>

          <div class="p-6">
            <div
              class="markdown-content text-gray-700"
              v-html="renderedContent"
            ></div>

            <div v-if="card.tags && card.tags.length > 0" class="mt-6 pt-6 border-t border-gray-100">
              <div class="flex items-center space-x-2 flex-wrap gap-1">
                <span class="text-sm text-gray-500">标签:</span>
                <span
                  v-for="tag in card.tags"
                  :key="tag"
                  class="inline-flex items-center px-2 py-1 bg-gray-100 text-gray-700 text-sm rounded"
                >
                  #{{ tag }}
                </span>
              </div>
            </div>

            <div class="mt-6 pt-6 border-t border-gray-100 text-sm text-gray-500 space-y-1">
              <p>创建时间: {{ formatDate(card.created_at) }}</p>
              <p>更新时间: {{ formatDate(card.updated_at) }}</p>
            </div>
          </div>

          <div class="p-4 bg-gray-50 rounded-b-lg flex justify-between items-center">
            <div class="flex items-center space-x-2">
              <button
                @click="showVersionHistory = true"
                class="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm flex items-center space-x-1"
              >
                <span>📋</span>
                <span>版本历史</span>
                <span v-if="versions.length > 0" class="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full text-xs">
                  {{ versions.length }}
                </span>
              </button>
            </div>
            <div class="flex items-center space-x-3">
              <button
                @click="toggleFavorite"
                class="px-4 py-2 rounded-lg transition-colors"
                :class="card.is_favorite ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'"
              >
                {{ card.is_favorite ? '⭐ 取消收藏' : '☆ 收藏' }}
              </button>
              <button
                @click="togglePinned"
                class="px-4 py-2 rounded-lg transition-colors"
                :class="card.is_pinned ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'"
              >
                {{ card.is_pinned ? '📌 取消置顶' : '📌 置顶' }}
              </button>
              <button
                @click="openEditModal"
                class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                编辑
              </button>
            </div>
          </div>
        </div>

        <div v-if="backlinks.length > 0" class="bg-white rounded-lg shadow-sm p-6">
          <h2 class="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
            <span class="text-blue-600">🔗</span>
            <span>反向链接 (被引用)</span>
          </h2>
          <p class="text-sm text-gray-500 mb-4">
            以下卡片引用了本卡片：
          </p>
          <div class="space-y-3">
            <div
              v-for="item in backlinks"
              :key="item.id"
              class="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div class="flex items-center space-x-2 min-w-0">
                <span
                  :class="[
                    'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                    typeColorClasses[item.from_card?.type]
                  ]"
                >
                  {{ typeLabels[item.from_card?.type] || '未知' }}
                </span>
                <router-link
                  :to="`/cards/${item.from_card_id}`"
                  class="text-blue-600 hover:text-blue-800 text-sm font-medium truncate"
                >
                  {{ item.from_card?.title || item.referenced_title }}
                </router-link>
              </div>
              <div class="flex items-center space-x-2">
                <span class="text-xs text-gray-400">
                  引用于 {{ formatDate(item.created_at) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="lg:col-span-1 space-y-6">
        <div class="bg-white rounded-lg shadow-sm p-6">
          <h2 class="text-lg font-semibold text-gray-900 mb-4">卡片关系</h2>

          <div class="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 class="text-sm font-medium text-gray-700 mb-3">添加关系</h3>
            <div class="space-y-3">
              <select
                v-model="newRelation.targetCardId"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">选择目标卡片...</option>
                <option
                  v-for="c in availableCards"
                  :key="c.id"
                  :value="c.id"
                >
                  {{ c.title }}
                </option>
              </select>

              <select
                v-model="newRelation.relationType"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option v-for="type in relationTypes" :key="type" :value="type">
                  {{ relationLabels[type] }}
                </option>
              </select>

              <button
                @click="addRelation"
                :disabled="!newRelation.targetCardId || !newRelation.relationType"
                class="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg text-sm transition-colors"
              >
                添加关系
              </button>
            </div>
          </div>

          <div>
            <h3 class="text-sm font-medium text-gray-700 mb-3">现有关系</h3>
            <div v-if="relatedCards.length === 0" class="text-center py-6 text-gray-500 text-sm">
              暂无关系
            </div>
            <div v-else class="space-y-3">
              <div
                v-for="item in relatedCards"
                :key="item.cardId + '-' + item.relationType"
                class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div class="flex items-center space-x-2 min-w-0">
                  <span
                    :class="[
                      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                      relationColorClasses[item.relationType]
                    ]"
                  >
                    {{ item.direction === 'from' ? '→' : '←' }} {{ relationLabels[item.relationType] }}
                  </span>
                  <router-link
                    :to="`/cards/${item.cardId}`"
                    class="text-blue-600 hover:text-blue-700 text-sm truncate"
                  >
                    {{ getCardTitle(item.cardId) }}
                  </router-link>
                </div>
                <button
                  @click="removeRelation(item.relationId)"
                  class="text-red-500 hover:text-red-700 text-sm ml-2"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-lg shadow-sm p-6">
          <h2 class="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
            <span class="text-green-600">💡</span>
            <span>推荐关联</span>
          </h2>
          <p class="text-sm text-gray-500 mb-4">
            基于标签和内容相似度，为您推荐以下相关卡片
          </p>
          
          <div v-if="loadingRecommendations" class="text-center py-4">
            <div class="inline-block animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
          </div>
          
          <div v-else-if="recommendations.length === 0" class="text-center py-6 text-gray-500 text-sm">
            暂无推荐卡片
          </div>
          
          <div v-else class="space-y-3">
            <div
              v-for="item in recommendations"
              :key="item.id"
              class="p-3 bg-green-50 rounded-lg border border-green-100"
            >
              <div class="flex items-start justify-between">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center space-x-2 mb-1">
                    <span
                      :class="[
                        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                        typeColorClasses[item.type]
                      ]"
                    >
                      {{ typeLabels[item.type] }}
                    </span>
                    <span class="text-xs text-green-600 font-medium">
                      相似度 {{ item.score }}%
                    </span>
                  </div>
                  <router-link
                    :to="`/cards/${item.id}`"
                    class="text-gray-900 hover:text-blue-600 text-sm font-medium truncate block"
                  >
                    {{ item.title }}
                  </router-link>
                  <div v-if="item.commonTags && item.commonTags.length > 0" class="flex items-center gap-1 mt-2">
                    <span class="text-xs text-gray-500">共同标签:</span>
                    <span
                      v-for="tag in item.commonTags"
                      :key="tag"
                      class="inline-flex items-center px-1.5 py-0.5 bg-green-100 text-green-700 text-xs rounded"
                    >
                      #{{ tag }}
                    </span>
                  </div>
                </div>
                <button
                  @click="quickRelate(item)"
                  class="ml-2 px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded transition-colors flex-shrink-0"
                  :disabled="relatingCardId === item.id"
                >
                  {{ relatingCardId === item.id ? '添加中...' : '+ 关联' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <CardModal
      v-if="showEditModal"
      :card="card"
      @close="closeEditModal"
      @save="handleEditSave"
    />

    <VersionHistoryModal
      v-if="showVersionHistory"
      :card="card"
      :versions="versions"
      @close="showVersionHistory = false"
      @restore="handleRestoreVersion"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCardsStore } from '../stores/cards'
import { useRelationsStore } from '../stores/relations'
import { useVersionsStore } from '../stores/versions'
import { useToastStore } from '../stores/toast'
import CardModal from '../components/CardModal.vue'
import VersionHistoryModal from '../components/VersionHistoryModal.vue'
import { marked } from 'marked'

const route = useRoute()
const router = useRouter()
const cardsStore = useCardsStore()
const relationsStore = useRelationsStore()
const versionsStore = useVersionsStore()
const toastStore = useToastStore()

const allCards = computed(() => cardsStore.cards)
const loading = computed(() => cardsStore.loading)
const allTags = computed(() => cardsStore.allTags)
const cardTypes = computed(() => cardsStore.cardTypes)
const typeLabels = computed(() => cardsStore.typeLabels)
const relationTypes = computed(() => cardsStore.relationTypes)
const relationLabels = computed(() => cardsStore.relationLabels)

const showEditModal = ref(false)
const showVersionHistory = ref(false)
const newRelation = ref({
  targetCardId: '',
  relationType: ''
})

const backlinks = ref([])
const recommendations = ref([])
const loadingRecommendations = ref(false)
const relatingCardId = ref(null)
const versions = ref([])

const typeColorClasses = {
  concept: 'bg-blue-100 text-blue-800',
  idea: 'bg-green-100 text-green-800',
  question: 'bg-purple-100 text-purple-800',
  conclusion: 'bg-orange-100 text-orange-800'
}

const relationColorClasses = {
  support: 'bg-green-100 text-green-800',
  oppose: 'bg-red-100 text-red-800',
  derive: 'bg-blue-100 text-blue-800',
  similar: 'bg-gray-100 text-gray-800'
}

const card = computed(() => {
  return cardsStore.getCardById(route.params.id)
})

const availableCards = computed(() => {
  return cardsStore.cards.filter(c => c.id !== route.params.id)
})

const relatedCards = computed(() => {
  if (!card.value) return []
  
  const related = relationsStore.getRelatedCards(card.value.id)
  return related.map(item => {
    const relation = relationsStore.relations.find(r =>
      (r.from_card_id === card.value.id && r.to_card_id === item.cardId) ||
      (r.from_card_id === item.cardId && r.to_card_id === card.value.id)
    )
    return {
      ...item,
      relationId: relation?.id
    }
  }).filter(item => item.relationId)
})

const renderedContent = computed(() => {
  if (!card.value || !card.value.content) {
    return '<p class="text-gray-400 italic">暂无内容</p>'
  }
  
  let content = card.value.content
  content = cardsStore.renderWikiLinks(content, allCards.value)
  return marked(content)
})

const getCardTitle = (cardId) => {
  const c = cardsStore.getCardById(cardId)
  return c ? c.title : '未知卡片'
}

const loadCard = async () => {
  loading.value = true
  try {
    await cardsStore.fetchCards()
    await relationsStore.fetchRelations()
    
    if (card.value) {
      backlinks.value = await cardsStore.getBacklinks(card.value.id)
      
      loadingRecommendations.value = true
      try {
        recommendations.value = await cardsStore.getRecommendations(card.value.id, 5)
      } finally {
        loadingRecommendations.value = false
      }
      
      versions.value = await versionsStore.fetchVersions(card.value.id)
    }
  } finally {
    loading.value = false
  }
}

const toggleFavorite = async () => {
  if (card.value) {
    await cardsStore.toggleFavorite(card.value)
    toastStore.success(card.value.is_favorite ? '已取消收藏' : '已收藏')
  }
}

const togglePinned = async () => {
  if (card.value) {
    await cardsStore.togglePinned(card.value)
    toastStore.success(card.value.is_pinned ? '已取消置顶' : '已置顶')
  }
}

const openEditModal = () => {
  showEditModal.value = true
}

const closeEditModal = () => {
  showEditModal.value = false
}

const handleEditSave = async (cardData) => {
  try {
    await cardsStore.updateCard(card.value.id, cardData)
    closeEditModal()
    toastStore.success('编辑保存成功！')
    
    backlinks.value = await cardsStore.getBacklinks(card.value.id)
    versions.value = await versionsStore.fetchVersions(card.value.id)
  } catch (error) {
    console.error('更新卡片失败:', error)
    toastStore.error('保存失败，请重试')
  }
}

const addRelation = async () => {
  if (!newRelation.value.targetCardId || !newRelation.value.relationType) return
  
  try {
    await relationsStore.createRelation(
      card.value.id,
      newRelation.value.targetCardId,
      newRelation.value.relationType
    )
    newRelation.value.targetCardId = ''
    newRelation.value.relationType = ''
    toastStore.success('关系添加成功！')
    
    loadingRecommendations.value = true
    try {
      recommendations.value = await cardsStore.getRecommendations(card.value.id, 5)
    } finally {
      loadingRecommendations.value = false
    }
  } catch (error) {
    console.error('创建关系失败:', error)
    toastStore.error('添加关系失败，请重试')
  }
}

const quickRelate = async (targetCard) => {
  relatingCardId.value = targetCard.id
  try {
    await relationsStore.createRelation(
      card.value.id,
      targetCard.id,
      'similar'
    )
    toastStore.success(`已与「${targetCard.title}」建立相似关系`)
    
    loadingRecommendations.value = true
    try {
      recommendations.value = await cardsStore.getRecommendations(card.value.id, 5)
    } finally {
      loadingRecommendations.value = false
    }
  } catch (error) {
    console.error('快速关联失败:', error)
    toastStore.error('关联失败，请重试')
  } finally {
    relatingCardId.value = null
  }
}

const removeRelation = async (relationId) => {
  try {
    await relationsStore.deleteRelation(relationId)
    toastStore.success('关系已删除')
  } catch (error) {
    console.error('删除关系失败:', error)
    toastStore.error('删除失败，请重试')
  }
}

const handleRestoreVersion = async (versionId) => {
  try {
    const result = await versionsStore.restoreVersion(card.value.id, versionId)
    
    await cardsStore.fetchCards()
    await relationsStore.fetchRelations()
    
    backlinks.value = await cardsStore.getBacklinks(card.value.id)
    versions.value = await versionsStore.fetchVersions(card.value.id)
    
    showVersionHistory.value = false
    toastStore.success('版本已恢复')
  } catch (error) {
    console.error('恢复版本失败:', error)
    toastStore.error('恢复失败，请重试')
  }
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

onMounted(loadCard)
watch(() => route.params.id, loadCard)
</script>
