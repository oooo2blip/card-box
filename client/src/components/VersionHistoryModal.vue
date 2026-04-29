<template>
  <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
    <div class="bg-white rounded-lg max-w-5xl w-full max-h-[90vh] flex flex-col">
      <div class="p-4 border-b border-gray-200 flex justify-between items-center">
        <h2 class="text-xl font-semibold text-gray-900 flex items-center space-x-2">
          <span>📋</span>
          <span>版本历史</span>
          <span v-if="card?.title" class="text-sm text-gray-500 font-normal">
            - {{ card.title }}
          </span>
        </h2>
        <button
          @click="$emit('close')"
          class="text-gray-400 hover:text-gray-600 text-2xl"
        >
          ×
        </button>
      </div>

      <div class="flex-1 overflow-hidden flex">
        <div class="w-1/3 border-r border-gray-200 overflow-y-auto">
          <div v-if="versions.length === 0" class="p-6 text-center text-gray-500">
            <div class="text-4xl mb-2">📭</div>
            <p>暂无版本历史</p>
            <p class="text-xs mt-1">每次保存卡片时会自动生成版本</p>
          </div>
          
          <div v-else>
            <div
              v-for="(version, index) in versions"
              :key="version.id"
              @click="selectedVersion = version"
              :class="[
                'p-4 border-b border-gray-100 cursor-pointer transition-colors',
                selectedVersion?.id === version.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : 'hover:bg-gray-50'
              ]"
            >
              <div class="flex items-center justify-between mb-1">
                <span class="text-sm font-medium text-gray-900">
                  版本 {{ version.version }}
                </span>
                <span v-if="index === 0" class="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded">
                  当前
                </span>
              </div>
              <div class="text-xs text-gray-500 mb-2">
                {{ formatDate(version.created_at) }}
              </div>
              <div class="text-sm text-gray-700 truncate" :title="version.title">
                {{ version.title }}
              </div>
              <div v-if="version.tags && version.tags.length > 0" class="flex items-center gap-1 mt-2">
                <span
                  v-for="tag in version.tags.slice(0, 2)"
                  :key="tag"
                  class="inline-flex items-center px-1.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded"
                >
                  #{{ tag }}
                </span>
                <span v-if="version.tags.length > 2" class="text-xs text-gray-400">
                  +{{ version.tags.length - 2 }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="w-2/3 overflow-y-auto p-6">
          <div v-if="!selectedVersion" class="text-center py-12 text-gray-500">
            <div class="text-4xl mb-2">👈</div>
            <p>请选择一个版本查看详情</p>
          </div>
          
          <div v-else>
            <div class="mb-4 p-4 bg-gray-50 rounded-lg">
              <div class="flex items-center justify-between mb-2">
                <h3 class="text-lg font-semibold text-gray-900">
                  {{ selectedVersion.title }}
                </h3>
                <button
                  v-if="selectedVersion.version > 1"
                  @click="confirmRestore(selectedVersion)"
                  class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                >
                  恢复此版本
                </button>
              </div>
              
              <div class="flex items-center space-x-4 text-sm text-gray-500">
                <span>版本 {{ selectedVersion.version }}</span>
                <span>·</span>
                <span>{{ formatDate(selectedVersion.created_at) }}</span>
              </div>
              
              <div v-if="selectedVersion.tags && selectedVersion.tags.length > 0" class="flex items-center gap-2 mt-3">
                <span class="text-sm text-gray-500">标签:</span>
                <span
                  v-for="tag in selectedVersion.tags"
                  :key="tag"
                  class="inline-flex items-center px-2 py-1 bg-gray-200 text-gray-700 text-sm rounded"
                >
                  #{{ tag }}
                </span>
              </div>
            </div>

            <div class="border-t border-gray-200 pt-4">
              <h4 class="text-sm font-medium text-gray-700 mb-3">内容预览</h4>
              <div
                class="markdown-content p-4 bg-white border border-gray-200 rounded-lg max-h-96 overflow-y-auto"
                v-html="renderedVersionContent"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <div class="p-4 border-t border-gray-200 flex justify-end space-x-3">
        <button
          type="button"
          @click="$emit('close')"
          class="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 transition-colors"
        >
          关闭
        </button>
      </div>
    </div>

    <div v-if="showRestoreConfirm" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold mb-4">确认恢复版本</h3>
        <p class="text-gray-600 mb-2">
          确定要恢复到版本 <span class="font-medium">{{ versionToRestore?.version }}</span> 吗？
        </p>
        <p class="text-sm text-gray-500 mb-6">
          当前内容将被保存为新的版本历史，您可以随时回滚。
        </p>
        <div class="flex justify-end space-x-3">
          <button
            @click="showRestoreConfirm = false"
            class="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 transition-colors"
          >
            取消
          </button>
          <button
            @click="executeRestore"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            确认恢复
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { marked } from 'marked'

const props = defineProps({
  card: {
    type: Object,
    default: null
  },
  versions: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['close', 'restore'])

const selectedVersion = ref(null)
const showRestoreConfirm = ref(false)
const versionToRestore = ref(null)

watch(() => props.versions, (newVersions) => {
  if (newVersions && newVersions.length > 0 && !selectedVersion.value) {
    selectedVersion.value = newVersions[0]
  }
}, { immediate: true })

const renderedVersionContent = computed(() => {
  if (!selectedVersion.value || !selectedVersion.value.content) {
    return '<p class="text-gray-400 italic">暂无内容</p>'
  }
  return marked(selectedVersion.value.content)
})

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

const confirmRestore = (version) => {
  versionToRestore.value = version
  showRestoreConfirm.value = true
}

const executeRestore = () => {
  if (versionToRestore.value) {
    emit('restore', versionToRestore.value.id)
    showRestoreConfirm.value = false
    versionToRestore.value = null
  }
}
</script>
