import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export const useCardsStore = defineStore('cards', () => {
  const cards = ref([])
  const loading = ref(false)
  const error = ref(null)

  const allTags = computed(() => {
    const tagSet = new Set()
    cards.value.forEach(card => {
      if (card.tags && Array.isArray(card.tags)) {
        card.tags.forEach(tag => tagSet.add(tag))
      }
    })
    return Array.from(tagSet).sort()
  })

  const cardTypes = ['concept', 'idea', 'question', 'conclusion']

  const typeLabels = {
    concept: '概念',
    idea: '想法',
    question: '问题',
    conclusion: '结论'
  }

  const relationTypes = ['support', 'oppose', 'derive', 'similar']

  const relationLabels = {
    support: '支持',
    oppose: '反对',
    derive: '衍生',
    similar: '相似'
  }

  const fetchCards = async (filters = {}) => {
    loading.value = true
    error.value = null
    
    try {
      const params = {}
      if (filters.search) params.search = filters.search
      if (filters.tags && filters.tags.length > 0) params.tags = filters.tags.join(',')
      if (filters.type) params.type = filters.type
      if (filters.favorite !== undefined) params.favorite = filters.favorite
      if (filters.pinned !== undefined) params.pinned = filters.pinned

      const response = await axios.get('/api/cards', { params })
      cards.value = response.data
    } catch (err) {
      error.value = err.message
      console.error('获取卡片失败:', err)
    } finally {
      loading.value = false
    }
  }

  const getCardById = (id) => {
    return cards.value.find(card => card.id === id)
  }

  const createCard = async (cardData) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await axios.post('/api/cards', cardData)
      cards.value.unshift(response.data)
      return response.data
    } catch (err) {
      error.value = err.message
      console.error('创建卡片失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const updateCard = async (id, cardData) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await axios.put(`/api/cards/${id}`, cardData)
      const index = cards.value.findIndex(card => card.id === id)
      if (index !== -1) {
        cards.value[index] = { ...cards.value[index], ...response.data }
      }
      return response.data
    } catch (err) {
      error.value = err.message
      console.error('更新卡片失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const deleteCard = async (id) => {
    loading.value = true
    error.value = null
    
    try {
      await axios.delete(`/api/cards/${id}`)
      cards.value = cards.value.filter(card => card.id !== id)
    } catch (err) {
      error.value = err.message
      console.error('删除卡片失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const toggleFavorite = async (card) => {
    await updateCard(card.id, {
      ...card,
      is_favorite: !card.is_favorite
    })
  }

  const togglePinned = async (card) => {
    await updateCard(card.id, {
      ...card,
      is_pinned: !card.is_pinned
    })
  }

  return {
    cards,
    loading,
    error,
    allTags,
    cardTypes,
    typeLabels,
    relationTypes,
    relationLabels,
    fetchCards,
    getCardById,
    createCard,
    updateCard,
    deleteCard,
    toggleFavorite,
    togglePinned
  }
})
