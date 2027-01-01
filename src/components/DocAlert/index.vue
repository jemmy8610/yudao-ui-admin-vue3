<template>
  <el-alert v-if="getEnable()" type="success" show-icon>
    <template #title>
      <!-- 原生連結：可鍵盤聚焦、Enter 開啟，新視窗不持有 window.opener -->
      <a :href="url" class="doc-alert__link" rel="noopener noreferrer" target="_blank">
        {{ '【' + title + '】文件地址：' + url }}
      </a>
    </template>
  </el-alert>
</template>
<script setup lang="tsx">
defineOptions({ name: 'DocAlert' })

defineProps({
  title: { type: String },
  url: { type: String }
})

/** 是否開啟 */
const getEnable = () => {
  return import.meta.env.VITE_APP_DOCALERT_ENABLE !== 'false'
}
</script>
<style scoped>
.el-alert--success.is-light {
  margin-bottom: 10px;
  cursor: pointer;
  border: 1px solid green;
}

/* 保持原文字樣式：繼承標題顏色、無下劃線，整行可點選 */
.doc-alert__link {
  display: block;
  color: inherit;
  text-decoration: none;
}
</style>
