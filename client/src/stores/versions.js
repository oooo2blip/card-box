import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export const useVersionsStore = defineStore('versions', () => {
  const versions = ref([])
  const loading = ref(false)
  const error = ref(null)

  const fetchVersions = async (cardId) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await axios.get(`/api/cards/${cardId}/versions`)
      versions.value = response.data
      return response.data
    } catch (err) {
      error.value = err.message
      console.error('获取版本历史失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const getVersion = async (versionId) => {
    try {
      const response = await axios.get(`/api/versions/${versionId}`)
      return response.data
    } catch (err) {
      console.error('获取版本详情失败:', err)
      throw err
    }
  }

  const restoreVersion = async (cardId, versionId) => {
    loading.value = true
    error.value = null
    
    try {
      const response = await axios.post(`/api/cards/${cardId}/restore/${versionId}`)
      return response.data
    } catch (err) {
      error.value = err.message
      console.error('恢复版本失败:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    versions,
    loading,
    error,
    fetchVersions,
    getVersion,
    restoreVersion
  }
})
