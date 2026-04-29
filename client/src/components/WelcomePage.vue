<template>
  <div class="min-h-[60vh] flex flex-col items-center justify-center">
    <!-- 主标题区域 -->
    <div class="text-center mb-12">
      <div class="text-6xl mb-4">📚</div>
      <h1 class="text-4xl font-bold text-gray-900 mb-3">知识卡片盒</h1>
      <p class="text-xl text-gray-600">构建你的个人知识网络，让想法互联</p>
    </div>

    <!-- 功能介绍卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12 max-w-5xl">
      <div class="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow border border-gray-100">
        <div class="text-3xl mb-3">📝</div>
        <h3 class="font-semibold text-gray-900 mb-2">知识卡片</h3>
        <p class="text-sm text-gray-600">创建、编辑、管理你的知识卡片，支持 Markdown 格式，让内容更丰富</p>
      </div>

      <div class="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow border border-gray-100">
        <div class="text-3xl mb-3">🔗</div>
        <h3 class="font-semibold text-gray-900 mb-2">关系网络</h3>
        <p class="text-sm text-gray-600">在卡片之间建立支持、反对、衍生、相似等关系，构建知识图谱</p>
      </div>

      <div class="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow border border-gray-100">
        <div class="text-3xl mb-3">🌐</div>
        <h3 class="font-semibold text-gray-900 mb-2">知识图谱</h3>
        <p class="text-sm text-gray-600">可视化展示卡片关系网络，直观查看知识连接，支持过滤和聚焦</p>
      </div>

      <div class="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow border border-gray-100">
        <div class="text-3xl mb-3">📅</div>
        <h3 class="font-semibold text-gray-900 mb-2">时间轴</h3>
        <p class="text-sm text-gray-600">按时间顺序查看卡片演化，追踪知识积累的足迹</p>
      </div>
    </div>

    <!-- 特点介绍 -->
    <div class="bg-gray-50 rounded-xl p-8 mb-12 max-w-3xl w-full">
      <h3 class="text-lg font-semibold text-gray-900 mb-4 text-center">系统特点</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="flex items-start space-x-3">
          <div class="text-green-500 mt-1">✓</div>
          <div>
            <span class="font-medium text-gray-800">本地离线运行</span>
            <p class="text-sm text-gray-600">数据完全存储在本地，无需联网</p>
          </div>
        </div>
        <div class="flex items-start space-x-3">
          <div class="text-green-500 mt-1">✓</div>
          <div>
            <span class="font-medium text-gray-800">数据可导出</span>
            <p class="text-sm text-gray-600">支持 JSON 格式导入导出，方便备份迁移</p>
          </div>
        </div>
        <div class="flex items-start space-x-3">
          <div class="text-green-500 mt-1">✓</div>
          <div>
            <span class="font-medium text-gray-800">标签分类</span>
            <p class="text-sm text-gray-600">灵活的标签系统，支持多维度分类</p>
          </div>
        </div>
        <div class="flex items-start space-x-3">
          <div class="text-green-500 mt-1">✓</div>
          <div>
            <span class="font-medium text-gray-800">收藏置顶</span>
            <p class="text-sm text-gray-600">重要卡片一目了然，提升使用效率</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="flex flex-col sm:flex-row gap-4">
      <button
        @click="$emit('create')"
        class="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors shadow-lg shadow-blue-200 flex items-center space-x-2"
      >
        <span>✨</span>
        <span>立即创建</span>
      </button>
      <button
        @click="$emit('loadSample')"
        class="px-8 py-3 bg-white hover:bg-gray-50 text-gray-700 font-medium rounded-xl transition-colors border-2 border-gray-200 hover:border-gray-300 flex items-center space-x-2"
      >
        <span>📖</span>
        <span>查看示例</span>
      </button>
    </div>

    <!-- 页脚提示 -->
    <p class="mt-12 text-sm text-gray-400">
      💡 提示：创建第一张卡片后，欢迎页面将不再显示
    </p>
  </div>
</template>

<script setup>
defineEmits(['create', 'loadSample'])
</script>
