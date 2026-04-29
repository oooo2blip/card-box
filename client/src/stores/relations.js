import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export const useRelationsStore = defineStore('relations', () => {
  const relations = ref([])
  const loading = ref(false)
  const error = ref(null)

  const fetchRelations = async (cardId = null) => {
    loading.value = true
    error.value = null
    
    try {
      const params = {}
      if (cardId) params.cardId = cardId
      
      const response = await axios.get('/api/relations', { params })
      relations.value = response.data
    } catch (err) {
      error.value = err.message
      console.error('获取关系失败:', err)
    } finally {
      loading.value = false
    }
  }

  const createRelation = async (fromCardId, toCardId, relationType) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await axios.post('/api/relations', {
        from_card_id: fromCardId,
        to_card_id: toCardId,
        relation_type: relationType
      })
      relations.value.push(response.data)
      return response.data
    } catch (err) {
      error.value = err.message
      console.error('创建关系失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const deleteRelation = async (relationId) => {
    loading.value = true
    error.value = null
    
    try {
      await axios.delete(`/api/relations/${relationId}`)
      relations.value = relations.value.filter(rel => rel.id !== relationId)
    } catch (err) {
      error.value = err.message
      console.error('删除关系失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const getRelatedCards = (cardId) => {
    const related = []
    
    relations.value.forEach(rel => {
      if (rel.from_card_id === cardId) {
        related.push({
          cardId: rel.to_card_id,
          relationType: rel.relation_type,
          direction: 'from'
        })
      } else if (rel.to_card_id === cardId) {
        related.push({
          cardId: rel.from_card_id,
          relationType: rel.relation_type,
          direction: 'to'
        })
      }
    })
    
    return related
  }

  const relationExists = (fromCardId, toCardId, relationType) => {
    return relations.value.some(rel =>
      rel.from_card_id === fromCardId &&
      rel.to_card_id === toCardId &&
      rel.relation_type === relationType
    )
  }

  const deleteCardRelations = (cardId) => {
    relations.value = relations.value.filter(rel =>
      rel.from_card_id !== cardId && rel.to_card_id !== cardId
    )
  }

  return {
    relations,
    loading,
    error,
    fetchRelations,
    createRelation,
    deleteRelation,
    getRelatedCards,
    relationExists,
    deleteCardRelations
  }
})
