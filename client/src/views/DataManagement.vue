<template>
  <div>
    <h1 class="text-2xl font-bold text-gray-900 mb-6">数据管理</h1>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- 数据统计 -->
      <div class="bg-white rounded-lg shadow-sm p-6">
        <h2 class="text-lg font-semibold text-gray-900 mb-4">数据统计</h2>
        <div class="grid grid-cols-2 gap-4">
          <div class="bg-blue-50 rounded-lg p-4">
            <div class="text-3xl font-bold text-blue-600">{{ cards.length }}</div>
            <div class="text-sm text-gray-600 mt-1">卡片总数</div>
          </div>
          <div class="bg-green-50 rounded-lg p-4">
            <div class="text-3xl font-bold text-green-600">{{ relations.length }}</div>
            <div class="text-sm text-gray-600 mt-1">关系总数</div>
          </div>
          <div class="bg-yellow-50 rounded-lg p-4">
            <div class="text-3xl font-bold text-yellow-600">{{ favoriteCount }}</div>
            <div class="text-sm text-gray-600 mt-1">收藏卡片</div>
          </div>
          <div class="bg-purple-50 rounded-lg p-4">
            <div class="text-3xl font-bold text-purple-600">{{ allTags.length }}</div>
            <div class="text-sm text-gray-600 mt-1">标签总数</div>
          </div>
        </div>

        <!-- 类型分布 -->
        <div class="mt-6">
          <h3 class="text-sm font-medium text-gray-700 mb-3">类型分布</h3>
          <div class="space-y-2">
            <div
              v-for="type in cardTypes"
              :key="type"
              class="flex items-center"
            >
              <span class="w-20 text-sm text-gray-600">{{ typeLabels[type] }}</span>
              <div class="flex-1 bg-gray-100 rounded-full h-4 mx-3 overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-300"
                  :style="{
                    width: `${getTypePercentage(type)}%`,
                    backgroundColor: typeColors[type]
                  }"
                ></div>
              </div>
              <span class="w-8 text-sm text-gray-600 text-right">{{ getTypeCount(type) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 数据操作 -->
      <div class="bg-white rounded-lg shadow-sm p-6">
        <h2 class="text-lg font-semibold text-gray-900 mb-4">数据操作</h2>

        <!-- 导出数据 -->
        <div class="mb-6 p-4 border border-gray-200 rounded-lg">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-medium text-gray-900">📤 导出数据</h3>
              <p class="text-sm text-gray-500 mt-1">将所有卡片和关系导出为 JSON 文件</p>
            </div>
            <button
              @click="exportData"
              :disabled="exporting"
              class="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {{ exporting ? '导出中...' : '导出' }}
            </button>
          </div>
        </div>

        <!-- 导入数据 -->
        <div class="mb-6 p-4 border border-gray-200 rounded-lg">
          <h3 class="font-medium text-gray-900">📥 导入数据</h3>
          <p class="text-sm text-gray-500 mt-1 mb-3">
            从 JSON 文件导入数据（<strong class="text-red-500">将覆盖现有数据</strong>）
          </p>
          <div class="flex items-center space-x-3">
            <input
              type="file"
              ref="fileInput"
              @change="handleFileSelect"
              accept=".json"
              class="hidden"
            />
            <button
              @click="selectFile"
              :disabled="importing"
              class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              选择文件
            </button>
            <span
              v-if="selectedFile"
              class="text-sm text-gray-600"
            >
              已选择: {{ selectedFile.name }}
            </span>
          </div>
          <div v-if="selectedFile" class="mt-3">
            <button
              @click="importData"
              :disabled="importing"
              class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {{ importing ? '导入中...' : '确认导入' }}
            </button>
          </div>
        </div>

        <!-- 清空数据 -->
        <div class="p-4 border border-red-200 rounded-lg bg-red-50">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-medium text-red-900">🗑️ 清空数据</h3>
              <p class="text-sm text-red-600 mt-1">删除所有卡片和关系数据</p>
            </div>
            <button
              @click="confirmClear"
              :disabled="clearing"
              class="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              清空
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 确认清空模态框 -->
    <div v-if="showClearConfirm" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold mb-4 text-red-600">⚠️ 确认清空数据</h3>
        <p class="text-gray-600 mb-4">
          此操作将删除所有卡片和关系数据，且无法恢复。确定要继续吗？
        </p>
        <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
          <p class="text-sm text-yellow-800">
            💡 建议先导出数据备份后再执行此操作。
          </p>
        </div>
        <div class="flex justify-end space-x-3">
          <button
            @click="cancelClear"
            class="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            取消
          </button>
          <button
            @click="executeClear"
            class="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            确认清空
          </button>
        </div>
      </div>
    </div>

    <!-- 导入确认模态框 -->
    <div v-if="showImportConfirm" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold mb-4">确认导入数据</h3>
        <p class="text-gray-600 mb-4">
          导入将覆盖现有数据。确定要导入吗？
        </p>
        <div v-if="importDataPreview" class="bg-gray-50 rounded-lg p-4 mb-4">
          <p class="text-sm text-gray-600">
            卡片数量: <span class="font-medium">{{ importDataPreview.cards }}</span>
          </p>
          <p class="text-sm text-gray-600">
            关系数量: <span class="font-medium">{{ importDataPreview.relations }}</span>
          </p>
        </div>
        <div class="flex justify-end space-x-3">
          <button
            @click="cancelImport"
            class="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            取消
          </button>
          <button
            @click="executeImport"
            class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            确认导入
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { useCardsStore } from '../stores/cards'
import { useRelationsStore } from '../stores/relations'
import { useToastStore } from '../stores/toast'

const cardsStore = useCardsStore()
const relationsStore = useRelationsStore()
const toastStore = useToastStore()

const fileInput = ref(null)
const selectedFile = ref(null)
const exporting = ref(false)
const importing = ref(false)
const clearing = ref(false)
const showClearConfirm = ref(false)
const showImportConfirm = ref(false)
const importDataPreview = ref(null)
let importFileContent = null

const cards = computed(() => cardsStore.cards)
const relations = computed(() => relationsStore.relations)
const allTags = computed(() => cardsStore.allTags)
const cardTypes = computed(() => cardsStore.cardTypes)
const typeLabels = computed(() => cardsStore.typeLabels)

const typeColors = {
  concept: '#3B82F6',
  idea: '#22C55E',
  question: '#A855F7',
  conclusion: '#F97316'
}

const favoriteCount = computed(() => {
  return cards.value.filter(c => c.is_favorite).length
})

const getTypeCount = (type) => {
  return cards.value.filter(c => c.type === type).length
}

const getTypePercentage = (type) => {
  if (cards.value.length === 0) return 0
  return Math.round((getTypeCount(type) / cards.value.length) * 100)
}

const exportData = async () => {
  exporting.value = true
  try {
    const response = await axios.get('/api/export')
    const dataStr = JSON.stringify(response.data, null, 2)
    const blob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = `card-box-export-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toastStore.success('数据导出成功！')
  } catch (error) {
    console.error('导出失败:', error)
    toastStore.error('导出失败，请重试')
  } finally {
    exporting.value = false
  }
}

const selectFile = () => {
  fileInput.value?.click()
}

const handleFileSelect = (event) => {
  const file = event.target.files?.[0]
  if (file) {
    selectedFile.value = file
  }
}

const importData = async () => {
  if (!selectedFile.value) return

  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      const content = e.target?.result
      importFileContent = JSON.parse(content)
      
      importDataPreview.value = {
        cards: importFileContent.cards?.length || 0,
        relations: importFileContent.relations?.length || 0
      }
      
      showImportConfirm.value = true
    } catch (error) {
      console.error('解析文件失败:', error)
      toastStore.error('文件格式错误，请选择有效的 JSON 文件')
    }
  }
  reader.readAsText(selectedFile.value)
}

const executeImport = async () => {
  if (!importFileContent) return

  importing.value = true
  showImportConfirm.value = false
  
  try {
    await axios.post('/api/import', importFileContent)
    await cardsStore.fetchCards()
    await relationsStore.fetchRelations()
    toastStore.success('数据导入成功！')
    selectedFile.value = null
    importFileContent = null
    importDataPreview.value = null
  } catch (error) {
    console.error('导入失败:', error)
    toastStore.error('导入失败，请重试')
  } finally {
    importing.value = false
  }
}

const cancelImport = () => {
  showImportConfirm.value = false
  importDataPreview.value = null
  importFileContent = null
}

const confirmClear = () => {
  showClearConfirm.value = true
}

const cancelClear = () => {
  showClearConfirm.value = false
}

const executeClear = async () => {
  clearing.value = true
  showClearConfirm.value = false
  
  try {
    await axios.post('/api/clear')
    await cardsStore.fetchCards()
    await relationsStore.fetchRelations()
    toastStore.success('数据已清空！')
  } catch (error) {
    console.error('清空失败:', error)
    toastStore.error('清空失败，请重试')
  } finally {
    clearing.value = false
  }
}

onMounted(async () => {
  await cardsStore.fetchCards()
  await relationsStore.fetchRelations()
})
</script>
