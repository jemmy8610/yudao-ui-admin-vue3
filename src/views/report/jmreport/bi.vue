<!-- 積木儀表盤頁 -->
<script lang="ts" setup>
import { getRefreshToken } from '@/utils/auth'
import { IFrame } from '@/components/IFrame'

defineOptions({ name: 'JimuBI' })

// 使用 getRefreshToken() 方法，而不使用 getAccessToken() 方法的原因：積木報表無法方便的重新整理訪問令牌
const src = ref(import.meta.env.VITE_BASE_URL + '/drag/list?token=' + getRefreshToken())
</script>

<template>
  <DocAlert title="積木儀表盤" url="https://doc.iocoder.cn/report/jimu/" />

  <ContentWrap :bodyStyle="{ padding: '0px' }" class="!mb-0">
    <IFrame :src="src" />
  </ContentWrap>
</template>
