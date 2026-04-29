<template>
  <div class="fixed top-4 right-4 z-50 space-y-3" style="min-width: 320px;">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="rounded-lg shadow-lg overflow-hidden transform transition-all duration-300"
        :class="[
          'opacity-100 translate-x-0',
          toast.visible ? '' : 'opacity-0 translate-x-full'
        ]"
      >
        <div
          class="flex items-center p-4"
          :class="[
            toast.type === 'success' ? 'bg-green-50 border-l-4 border-green-500' : '',
            toast.type === 'error' ? 'bg-red-50 border-l-4 border-red-500' : '',
            toast.type === 'info' ? 'bg-blue-50 border-l-4 border-blue-500' : ''
          ]"
        >
          <!-- 图标 -->
          <div class="flex-shrink-0 mr-3">
            <span
              v-if="toast.type === 'success'"
              class="text-green-500 text-xl"
            >
              ✅
            </span>
            <span
              v-else-if="toast.type === 'error'"
              class="text-red-500 text-xl"
            >
              ❌
            </span>
            <span
              v-else
              class="text-blue-500 text-xl"
            >
              ℹ️
            </span>
          </div>

          <!-- 消息内容 -->
          <div class="flex-1 min-w-0">
            <p
              class="text-sm font-medium"
              :class="[
                toast.type === 'success' ? 'text-green-800' : '',
                toast.type === 'error' ? 'text-red-800' : '',
                toast.type === 'info' ? 'text-blue-800' : ''
              ]"
            >
              {{ toast.message }}
            </p>
          </div>

          <!-- 关闭按钮 -->
          <button
            @click="removeToast(toast.id)"
            class="flex-shrink-0 ml-4 p-1 rounded-full hover:bg-white/50 transition-colors"
          >
            <span
              class="text-lg"
              :class="[
                toast.type === 'success' ? 'text-green-600 hover:text-green-800' : '',
                toast.type === 'error' ? 'text-red-600 hover:text-red-800' : '',
                toast.type === 'info' ? 'text-blue-600 hover:text-blue-800' : ''
              ]"
            >
              ×
            </span>
          </button>
        </div>

        <!-- 进度条 -->
        <div
          class="h-1"
          :class="[
            toast.type === 'success' ? 'bg-green-500' : '',
            toast.type === 'error' ? 'bg-red-500' : '',
            toast.type === 'info' ? 'bg-blue-500' : ''
          ]"
          :style="{ animation: 'toast-progress 3s linear forwards' }"
        ></div>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useToastStore } from '../stores/toast'

const toastStore = useToastStore()

const toasts = computed(() => toastStore.toasts)
const removeToast = (id) => toastStore.removeToast(id)
</script>

<style>
@keyframes toast-progress {
  from {
    width: 100%;
  }
  to {
    width: 0%;
  }
}

.toast-enter-active {
  animation: toast-in 0.3s ease-out;
}

.toast-leave-active {
  animation: toast-out 0.3s ease-in;
}

@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateX(100%);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes toast-out {
  from {
    opacity: 1;
    transform: translateX(0);
  }
  to {
    opacity: 0;
    transform: translateX(100%);
  }
}
</style>
