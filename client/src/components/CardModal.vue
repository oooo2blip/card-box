<template>
  <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
    <div class="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] flex flex-col">
      <div class="p-4 border-b border-gray-200 flex justify-between items-center">
        <h2 class="text-xl font-semibold text-gray-900">
          {{ isEdit ? '编辑卡片' : '新建卡片' }}
        </h2>
        <button
          @click="$emit('close')"
          class="text-gray-400 hover:text-gray-600 text-2xl"
        >
          ×
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="flex-1 overflow-y-auto p-4">
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              标题 <span class="text-red-500">*</span>
            </label>
            <input
              v-model="formData.title"
              type="text"
              required
              class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              :class="[
                duplicateCheckResult?.hasDuplicate 
                  ? 'border-orange-400 bg-orange-50' 
                  : 'border-gray-300'
              ]"
              placeholder="请输入卡片标题"
              @input="checkTitleDuplicate"
            />
            
            <div v-if="checkingDuplicate" class="mt-2 flex items-center text-sm text-gray-500">
              <svg class="animate-spin h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              正在检查标题...
            </div>
            
            <div v-else-if="duplicateCheckResult?.hasDuplicate" class="mt-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
              <div class="flex items-start">
                <span class="text-orange-500 mr-2 mt-0.5">⚠️</span>
                <div class="flex-1">
                  <p class="text-sm font-medium text-orange-800 mb-2">
                    已有 {{ duplicateCheckResult.count }} 张卡片使用相同标题：
                  </p>
                  <div class="space-y-2">
                    <div
                      v-for="card in duplicateCheckResult.duplicates"
                      :key="card.id"
                      class="flex items-center justify-between p-2 bg-white rounded border border-orange-100"
                    >
                      <div class="flex items-center space-x-2">
                        <span
                          :class="[
                            'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                            typeColorClasses[card.type]
                          ]"
                        >
                          {{ typeLabels[card.type] }}
                        </span>
                        <span class="text-sm text-gray-900 font-medium">{{ card.title }}</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <span
                          v-for="tag in card.tags?.slice(0, 3)"
                          :key="tag"
                          class="text-xs text-gray-500"
                        >
                          #{{ tag }}
                        </span>
                        <span class="text-xs text-gray-400">
                          {{ formatDate(card.created_at) }}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p class="text-xs text-orange-600 mt-2">
                    提示：您可以继续创建，建议添加不同的标签或内容来区分它们。
                  </p>
                </div>
              </div>
            </div>
            
            <div v-else-if="formData.title.trim() && !checkingDuplicate" class="mt-2 flex items-center text-sm text-green-600">
              <span class="mr-1">✓</span>
              标题可用
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              类型
            </label>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="type in cardTypes"
                :key="type"
                type="button"
                @click="formData.type = type"
                class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                :class="[
                  formData.type === type ? typeActiveClasses[type] : typeInactiveClasses[type]
                ]"
              >
                {{ typeLabels[type] }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              标签
            </label>
            <div class="flex flex-wrap gap-2 mb-2">
              <span
                v-for="tag in formData.tags"
                :key="tag"
                class="inline-flex items-center px-2 py-1 bg-gray-100 text-gray-700 text-sm rounded"
              >
                #{{ tag }}
                <button
                  type="button"
                  @click="removeTag(tag)"
                  class="ml-1 text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </span>
            </div>
            <div class="flex gap-2">
              <input
                v-model="newTag"
                @keyup.enter="addTag"
                type="text"
                class="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="输入标签后按回车添加"
              />
              <button
                type="button"
                @click="addTag"
                class="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 transition-colors"
              >
                添加
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              内容 (Markdown)
              <span class="text-xs text-gray-500 ml-2">使用 [[卡片标题]] 链接其他卡片</span>
            </label>
            
            <div class="bg-gray-50 border border-gray-200 border-b-0 rounded-t-lg p-2 flex flex-wrap gap-1">
              <div class="flex items-center gap-0.5">
                <button
                  type="button"
                  @click="insertFormat('bold')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="加粗 (Ctrl+B)"
                >
                  <span class="font-bold text-gray-700">B</span>
                </button>
                <button
                  type="button"
                  @click="insertFormat('italic')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="斜体 (Ctrl+I)"
                >
                  <span class="italic text-gray-700">I</span>
                </button>
                <button
                  type="button"
                  @click="insertFormat('strikethrough')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="删除线"
                >
                  <span class="line-through text-gray-700">S</span>
                </button>
              </div>

              <div class="w-px h-6 bg-gray-300 self-center mx-1"></div>

              <div class="flex items-center gap-0.5">
                <button
                  type="button"
                  @click="insertFormat('h1')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="一级标题"
                >
                  <span class="font-bold text-gray-700">H1</span>
                </button>
                <button
                  type="button"
                  @click="insertFormat('h2')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="二级标题"
                >
                  <span class="font-bold text-gray-700">H2</span>
                </button>
                <button
                  type="button"
                  @click="insertFormat('h3')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="三级标题"
                >
                  <span class="font-bold text-gray-700">H3</span>
                </button>
              </div>

              <div class="w-px h-6 bg-gray-300 self-center mx-1"></div>

              <div class="flex items-center gap-0.5">
                <button
                  type="button"
                  @click="insertFormat('ul')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="无序列表"
                >
                  <span class="text-gray-700">•</span>
                </button>
                <button
                  type="button"
                  @click="insertFormat('ol')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="有序列表"
                >
                  <span class="text-gray-700">1.</span>
                </button>
              </div>

              <div class="w-px h-6 bg-gray-300 self-center mx-1"></div>

              <div class="flex items-center gap-0.5">
                <button
                  type="button"
                  @click="insertFormat('quote')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="引用"
                >
                  <span class="text-gray-700">"</span>
                </button>
                <button
                  type="button"
                  @click="insertFormat('code')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="行内代码"
                >
                  <span class="text-gray-700">{'<>'}</span>
                </button>
                <button
                  type="button"
                  @click="insertFormat('codeBlock')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="代码块"
                >
                  <span class="text-gray-700">{'{}'}</span>
                </button>
              </div>

              <div class="w-px h-6 bg-gray-300 self-center mx-1"></div>

              <div class="flex items-center gap-0.5">
                <button
                  type="button"
                  @click="insertFormat('link')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="链接"
                >
                  <span class="text-gray-700">🔗</span>
                </button>
                <button
                  type="button"
                  @click="insertFormat('wikilink')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors bg-blue-50"
                  title="双链引用 [[卡片标题]]"
                >
                  <span class="text-blue-600">[[]]</span>
                </button>
                <button
                  type="button"
                  @click="insertFormat('image')"
                  class="p-2 hover:bg-gray-200 rounded transition-colors"
                  title="图片"
                >
                  <span class="text-gray-700">🖼️</span>
                </button>
              </div>

              <div class="w-px h-6 bg-gray-300 self-center mx-1"></div>
              <button
                type="button"
                @click="insertFormat('hr')"
                class="p-2 hover:bg-gray-200 rounded transition-colors"
                title="分隔线"
              >
                <span class="text-gray-700">—</span>
              </button>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div class="relative">
                <div class="text-xs text-gray-500 mb-1">编辑</div>
                <div class="relative">
                  <textarea
                    ref="contentTextarea"
                    v-model="formData.content"
                    rows="14"
                    class="w-full px-4 py-2 border border-gray-300 rounded-b-lg rounded-t-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm resize-none"
                    placeholder="支持 Markdown 语法...
使用 [[卡片标题]] 链接其他卡片"
                    @keydown="handleKeydown"
                    @input="handleInput"
                    @blur="hideAutocomplete"
                  ></textarea>
                  
                  <div
                    v-if="showAutocomplete && autocompleteSuggestions.length > 0"
                    class="absolute left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10 max-h-64 overflow-y-auto"
                  >
                    <div
                      v-for="(card, index) in autocompleteSuggestions"
                      :key="card.id"
                      @mousedown.prevent="selectSuggestion(card)"
                      :class="[
                        'px-3 py-2.5 cursor-pointer border-b border-gray-100 last:border-b-0',
                        autocompleteHighlightIndex === index ? 'bg-blue-50' : 'hover:bg-gray-50'
                      ]"
                    >
                      <div class="flex items-start justify-between">
                        <div class="flex-1 min-w-0">
                          <div class="flex items-center space-x-2">
                            <span
                              :class="[
                                'inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium shrink-0',
                                typeColorClasses[card.type]
                              ]"
                            >
                              {{ typeLabels[card.type] }}
                            </span>
                            <span class="text-sm font-medium text-gray-900 truncate">{{ card.title }}</span>
                          </div>
                          <div class="mt-1 flex items-center gap-2">
                            <div class="flex items-center gap-1">
                              <span
                                v-for="tag in card.tags?.slice(0, 3)"
                                :key="tag"
                                class="inline-flex items-center px-1.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded"
                              >
                                #{{ tag }}
                              </span>
                              <span
                                v-if="(card.tags?.length || 0) > 3"
                                class="text-xs text-gray-400"
                              >
                                +{{ card.tags.length - 3 }}
                              </span>
                            </div>
                          </div>
                          <p
                            v-if="card.snippet"
                            class="mt-1 text-xs text-gray-500 truncate"
                          >
                            {{ card.snippet }}
                          </p>
                        </div>
                        <div
                          v-if="hasDuplicateTitleInSuggestions(card.title)"
                          class="ml-2 shrink-0"
                        >
                          <span
                            class="inline-flex items-center px-1.5 py-0.5 bg-orange-100 text-orange-700 text-xs rounded"
                            title="存在重名卡片，请注意区分"
                          >
                            重名
                          </span>
                        </div>
                      </div>
                    </div>
                    <div
                      v-if="autocompleteSuggestions.length === 0 && autocompleteQuery"
                      class="px-3 py-2 text-sm text-gray-500"
                    >
                      未找到匹配的卡片
                    </div>
                  </div>
                </div>
                
                <div class="mt-2 text-xs text-gray-500">
                  <span class="inline-flex items-center px-2 py-0.5 bg-blue-100 text-blue-800 rounded mr-2">提示</span>
                  输入 [[ 会自动显示卡片标题补全建议
                </div>
              </div>
              <div>
                <div class="text-xs text-gray-500 mb-1">预览</div>
                <div
                  class="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 h-64 overflow-y-auto markdown-content"
                  v-html="renderedContent"
                ></div>
              </div>
            </div>
          </div>

          <div class="flex items-center space-x-6">
            <label class="flex items-center space-x-2 cursor-pointer">
              <input
                v-model="formData.is_favorite"
                type="checkbox"
                class="w-4 h-4 text-yellow-600 rounded focus:ring-yellow-500"
              />
              <span class="text-sm text-gray-700">⭐ 收藏</span>
            </label>
            <label class="flex items-center space-x-2 cursor-pointer">
              <input
                v-model="formData.is_pinned"
                type="checkbox"
                class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span class="text-sm text-gray-700">📌 置顶</span>
            </label>
          </div>
        </div>
      </form>

      <div class="p-4 border-t border-gray-200 flex justify-end space-x-3">
        <button
          type="button"
          @click="$emit('close')"
          class="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 transition-colors"
        >
          取消
        </button>
        <button
          @click="handleSubmit"
          class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          {{ isEdit ? '保存修改' : '创建卡片' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, watch } from 'vue'
import { useCardsStore } from '../stores/cards'
import { marked } from 'marked'

const props = defineProps({
  card: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close', 'save'])

const cardsStore = useCardsStore()
const cardTypes = computed(() => cardsStore.cardTypes)
const typeLabels = computed(() => cardsStore.typeLabels)

const contentTextarea = ref(null)

const isEdit = computed(() => !!props.card)
const newTag = ref('')

const formData = ref({
  title: '',
  content: '',
  tags: [],
  type: 'concept',
  is_favorite: false,
  is_pinned: false
})

const showAutocomplete = ref(false)
const autocompleteSuggestions = ref([])
const autocompleteHighlightIndex = ref(0)
const autocompleteQuery = ref('')
const autocompleteStartPos = ref(0)
let autocompleteTimeout = null

const checkingDuplicate = ref(false)
const duplicateCheckResult = ref(null)
let titleCheckTimeout = null

const typeColorClasses = {
  concept: 'bg-blue-100 text-blue-800',
  idea: 'bg-green-100 text-green-800',
  question: 'bg-purple-100 text-purple-800',
  conclusion: 'bg-orange-100 text-orange-800'
}

if (props.card) {
  formData.value = {
    title: props.card.title || '',
    content: props.card.content || '',
    tags: [...(props.card.tags || [])],
    type: props.card.type || 'concept',
    is_favorite: props.card.is_favorite || false,
    is_pinned: props.card.is_pinned || false
  }
}

const renderedContent = computed(() => {
  if (!formData.value.content) return '<p class="text-gray-400">预览内容将显示在这里...</p>'
  
  let content = formData.value.content
  content = cardsStore.renderWikiLinks(content, cardsStore.cards)
  return marked(content)
})

const hasDuplicateTitleInSuggestions = (title) => {
  if (!autocompleteSuggestions.value || autocompleteSuggestions.value.length < 2) {
    return false
  }
  const count = autocompleteSuggestions.value.filter(
    c => c.title.toLowerCase() === title.toLowerCase()
  ).length
  return count > 1
}

const typeActiveClasses = {
  concept: 'bg-blue-600 text-white',
  idea: 'bg-green-600 text-white',
  question: 'bg-purple-600 text-white',
  conclusion: 'bg-orange-600 text-white'
}

const typeInactiveClasses = {
  concept: 'bg-blue-50 text-blue-600 hover:bg-blue-100',
  idea: 'bg-green-50 text-green-600 hover:bg-green-100',
  question: 'bg-purple-50 text-purple-600 hover:bg-purple-100',
  conclusion: 'bg-orange-50 text-orange-600 hover:bg-orange-100'
}

const formatMap = {
  bold: { prefix: '**', suffix: '**' },
  italic: { prefix: '*', suffix: '*' },
  strikethrough: { prefix: '~~', suffix: '~~' },
  h1: { prefix: '# ', suffix: '' },
  h2: { prefix: '## ', suffix: '' },
  h3: { prefix: '### ', suffix: '' },
  ul: { prefix: '- ', suffix: '' },
  ol: { prefix: '1. ', suffix: '' },
  quote: { prefix: '> ', suffix: '' },
  code: { prefix: '`', suffix: '`' },
  codeBlock: { prefix: '```\n', suffix: '\n```' },
  link: { prefix: '[', suffix: '](url)' },
  wikilink: { prefix: '[[', suffix: ']]' },
  image: { prefix: '![', suffix: '](url)' },
  hr: { prefix: '---\n', suffix: '' }
}

const insertFormat = async (formatType) => {
  await nextTick()
  
  const textarea = contentTextarea.value
  if (!textarea) return

  const format = formatMap[formatType]
  if (!format) return

  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const text = formData.value.content
  const selectedText = text.substring(start, end)

  let newText = ''
  let newCursorPos = 0

  if (selectedText) {
    newText = text.substring(0, start) + format.prefix + selectedText + format.suffix + text.substring(end)
    newCursorPos = start + format.prefix.length + selectedText.length + format.suffix.length
  } else {
    newText = text.substring(0, start) + format.prefix + format.suffix + text.substring(end)
    newCursorPos = start + format.prefix.length
  }

  formData.value.content = newText

  await nextTick()
  textarea.focus()
  textarea.setSelectionRange(newCursorPos, newCursorPos)
  
  if (formatType === 'wikilink') {
    checkAutocomplete()
  }
}

const handleKeydown = (e) => {
  if (e.ctrlKey || e.metaKey) {
    switch (e.key.toLowerCase()) {
      case 'b':
        e.preventDefault()
        insertFormat('bold')
        break
      case 'i':
        e.preventDefault()
        insertFormat('italic')
        break
    }
  }
  
  if (showAutocomplete.value && autocompleteSuggestions.value.length > 0) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      autocompleteHighlightIndex.value = (autocompleteHighlightIndex.value + 1) % autocompleteSuggestions.value.length
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      autocompleteHighlightIndex.value = autocompleteHighlightIndex.value === 0 
        ? autocompleteSuggestions.value.length - 1 
        : autocompleteHighlightIndex.value - 1
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault()
      if (autocompleteSuggestions.value[autocompleteHighlightIndex.value]) {
        selectSuggestion(autocompleteSuggestions.value[autocompleteHighlightIndex.value])
      }
    } else if (e.key === 'Escape') {
      hideAutocomplete()
    }
  }
}

const handleInput = () => {
  checkAutocomplete()
}

const checkAutocomplete = async () => {
  const textarea = contentTextarea.value
  if (!textarea) return
  
  const cursorPos = textarea.selectionStart
  const text = formData.value.content
  
  const lastTwoBrackets = text.substring(cursorPos - 2, cursorPos)
  const beforeCursor = text.substring(0, cursorPos)
  
  const lastDoubleBracketIndex = beforeCursor.lastIndexOf('[[')
  const lastCloseBracketIndex = beforeCursor.lastIndexOf(']]')
  
  if (lastDoubleBracketIndex > lastCloseBracketIndex) {
    const query = beforeCursor.substring(lastDoubleBracketIndex + 2).trim()
    autocompleteQuery.value = query
    autocompleteStartPos.value = lastDoubleBracketIndex
    
    if (autocompleteTimeout) {
      clearTimeout(autocompleteTimeout)
    }
    
    autocompleteTimeout = setTimeout(async () => {
      const suggestions = await cardsStore.autocompleteCards(query, 8)
      autocompleteSuggestions.value = suggestions
      autocompleteHighlightIndex.value = 0
      showAutocomplete.value = suggestions.length > 0
    }, 150)
  } else {
    hideAutocomplete()
  }
}

const selectSuggestion = (card) => {
  const textarea = contentTextarea.value
  if (!textarea) return
  
  const beforeInsert = formData.value.content.substring(0, autocompleteStartPos.value)
  const afterInsert = formData.value.content.substring(textarea.selectionStart)
  
  const newContent = beforeInsert + `[[${card.title}]]` + afterInsert
  formData.value.content = newContent
  
  hideAutocomplete()
  
  nextTick(() => {
    const newCursorPos = autocompleteStartPos.value + `[[${card.title}]]`.length
    textarea.focus()
    textarea.setSelectionRange(newCursorPos, newCursorPos)
  })
}

const hideAutocomplete = () => {
  showAutocomplete.value = false
  autocompleteSuggestions.value = []
  autocompleteQuery.value = ''
  if (autocompleteTimeout) {
    clearTimeout(autocompleteTimeout)
  }
}

const addTag = () => {
  const tag = newTag.value.trim()
  if (tag && !formData.value.tags.includes(tag)) {
    formData.value.tags.push(tag)
  }
  newTag.value = ''
}

const removeTag = (tag) => {
  formData.value.tags = formData.value.tags.filter(t => t !== tag)
}

const handleSubmit = () => {
  if (!formData.value.title.trim()) {
    return
  }
  emit('save', { ...formData.value })
}

const checkTitleDuplicate = () => {
  if (titleCheckTimeout) {
    clearTimeout(titleCheckTimeout)
  }
  
  const title = formData.value.title.trim()
  if (!title) {
    duplicateCheckResult.value = null
    return
  }
  
  checkingDuplicate.value = true
  
  titleCheckTimeout = setTimeout(async () => {
    try {
      const result = await cardsStore.checkDuplicateTitle(
        title,
        isEdit.value ? props.card.id : null
      )
      duplicateCheckResult.value = result
    } catch (err) {
      console.error('检查标题重复失败:', err)
      duplicateCheckResult.value = null
    } finally {
      checkingDuplicate.value = false
    }
  }, 300)
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}
</script>
