<template>
  <Dialog v-model="dialogVisible" title="詳情" width="800">
    <el-descriptions :column="1" border>
      <el-descriptions-item label="社交平台" min-width="160">
        <dict-tag :type="DICT_TYPE.SYSTEM_SOCIAL_TYPE" :value="detailData.type" />
      </el-descriptions-item>
      <el-descriptions-item label="使用者暱稱" min-width="120">
        {{ detailData.nickname }}
      </el-descriptions-item>
      <el-descriptions label="使用者頭像" min-width="120">
        <el-image :src="detailData.avatar" class="h-30px w-30px" />
      </el-descriptions>
      <el-descriptions-item label="社交 token" min-width="120">
        {{ detailData.token }}
      </el-descriptions-item>
      <el-descriptions-item label="原始 Token 資料" min-width="120">
        <el-input
          v-model="detailData.rawTokenInfo"
          :autosize="{ maxRows: 20 }"
          :readonly="true"
          type="textarea"
        />
      </el-descriptions-item>
      <el-descriptions-item label="原始 User 資料" min-width="120">
        <el-input
          v-model="detailData.rawUserInfo"
          :autosize="{ maxRows: 20 }"
          :readonly="true"
          type="textarea"
        />
      </el-descriptions-item>
      <el-descriptions-item label="最後一次的認證 code" min-width="120">
        {{ detailData.code }}
      </el-descriptions-item>
      <el-descriptions-item label="最後一次的認證 state" min-width="120">
        {{ detailData.state }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import * as SocialUserApi from '@/api/system/social/user'

const dialogVisible = ref(false) // 彈窗的是否展示
const detailLoading = ref(false) // 表單的載入中
const detailData = ref({} as SocialUserApi.SocialUserVO) // 詳情資料

/** 開啟彈窗 */
const open = async (id: number) => {
  dialogVisible.value = true
  // 設定資料
  try {
    detailData.value = await SocialUserApi.getSocialUser(id)
  } finally {
    detailLoading.value = false
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗
</script>
