import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export const useCardsStore = defineStore('cards', () => {
  const cards = ref([])
  const loading = ref(false)
  const error = ref(null)
  const searchResults = ref([])
  const searchLoading = ref(false)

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

  const WIKILINK_REGEX = /\[\[([^\]]+)\]\]/g

  const parseWikiLinks = (content) => {
    const links = []
    if (!content) return links

    let match
    const regex = new RegExp(WIKILINK_REGEX)

    while ((match = regex.exec(content)) !== null) {
      const linkTitle = match[1].trim()
      if (linkTitle) {
        links.push(linkTitle)
      }
    }

    return [...new Set(links)]
  }

  const renderWikiLinks = (content, cardsList = null) => {
    if (!content) return content

    const cardMap = {}
    const list = cardsList || cards.value
    list.forEach(card => {
      cardMap[card.title] = card
    })

    return content.replace(WIKILINK_REGEX, (match, title) => {
      const card = cardMap[title.trim()]
      if (card) {
        return `<a href="#/cards/${card.id}" class="wikilink text-blue-600 hover:text-blue-800 underline">[[${title}]]</a>`
      }
      return `<span class="wikilink-missing text-red-500">[[${title}]]</span>`
    })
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

  const searchCards = async (query, limit = 20) => {
    if (!query || !query.trim()) {
      searchResults.value = []
      return []
    }

    searchLoading.value = true
    try {
      const response = await axios.get('/api/search', {
        params: { q: query, limit }
      })
      searchResults.value = response.data.results || []
      return response.data
    } catch (err) {
      console.error('搜索失败:', err)
      searchResults.value = []
      throw err
    } finally {
      searchLoading.value = false
    }
  }

  const autocompleteCards = async (query, limit = 10) => {
    try {
      const response = await axios.get('/api/cards/autocomplete', {
        params: { q: query, limit }
      })
      return response.data
    } catch (err) {
      console.error('自动补全失败:', err)
      return []
    }
  }

  const checkDuplicateTitle = async (title, excludeId = null) => {
    if (!title || !title.trim()) {
      return { hasDuplicate: false, duplicates: [], count: 0 }
    }
    try {
      const params = { title: title.trim() }
      if (excludeId) {
        params.excludeId = excludeId
      }
      const response = await axios.get('/api/cards/check-title', { params })
      return response.data
    } catch (err) {
      console.error('检查标题重复失败:', err)
      return { hasDuplicate: false, duplicates: [], count: 0 }
    }
  }

  const getCardById = (id) => {
    return cards.value.find(card => card.id === id)
  }

  const getCardByTitle = (title) => {
    return cards.value.find(card => card.title === title)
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

  const getReferences = async (cardId) => {
    try {
      const response = await axios.get(`/api/cards/${cardId}/references`)
      return response.data
    } catch (err) {
      console.error('获取引用失败:', err)
      throw err
    }
  }

  const getBacklinks = async (cardId) => {
    try {
      const response = await axios.get(`/api/cards/${cardId}/backlinks`)
      return response.data
    } catch (err) {
      console.error('获取反向链接失败:', err)
      throw err
    }
  }

  const getRecommendations = async (cardId, limit = 5) => {
    try {
      const response = await axios.get(`/api/cards/${cardId}/recommendations`, {
        params: { limit }
      })
      return response.data
    } catch (err) {
      console.error('获取推荐卡片失败:', err)
      throw err
    }
  }

  return {
    cards,
    loading,
    error,
    searchResults,
    searchLoading,
    allTags,
    cardTypes,
    typeLabels,
    relationTypes,
    relationLabels,
    WIKILINK_REGEX,
    parseWikiLinks,
    renderWikiLinks,
    fetchCards,
    searchCards,
    autocompleteCards,
    checkDuplicateTitle,
    getCardById,
    getCardByTitle,
    createCard,
    updateCard,
    deleteCard,
    toggleFavorite,
    togglePinned,
    getReferences,
    getBacklinks,
    getRecommendations
  }
})
