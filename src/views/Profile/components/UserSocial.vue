<template>
  <el-table :data="socialUsers" :show-header="false">
    <el-table-column fixed="left" title="序號" type="seq" width="60" />
    <el-table-column align="left" label="社交平台" width="120">
      <template #default="{ row }">
        <img :src="row.img" alt="" class="h-5 align-middle" />
        <p class="mr-5">{{ row.title }}</p>
      </template>
    </el-table-column>
    <el-table-column align="center" label="操作">
      <template #default="{ row }">
        <template v-if="row.openid">
          已繫結
          <el-button link class="mr-5" type="primary" @click="unbind(row)">(解綁)</el-button>
        </template>
        <template v-else>
          未繫結
          <el-button link class="mr-5" type="primary" @click="bind(row)">(繫結)</el-button>
        </template>
      </template>
    </el-table-column>
  </el-table>
</template>
<script lang="ts" setup>
import { SystemUserSocialTypeEnum } from '@/utils/constants'
import { getBindSocialUserList } from '@/api/system/social/user'
import { socialAuthRedirect, socialBind, socialUnbind } from '@/api/system/user/socialUser'
import { buildSocialRedirectUri, clearSocialCallback, getSocialCallback } from '@/utils/social'
import { useTagsViewStore } from '@/store/modules/tagsView'

defineOptions({ name: 'UserSocial' })
defineProps<{
  activeName: string
}>()
const message = useMessage()
const socialUsers = ref<any[]>([])

const initSocial = async () => {
  socialUsers.value = [] // 重設避免無限增長
  // 取得已繫結的社交使用者列表
  const bindSocialUserList = await getBindSocialUserList()
  // 檢查該社交平台是否已繫結
  for (const i in SystemUserSocialTypeEnum) {
    const socialUser = { ...SystemUserSocialTypeEnum[i] }
    socialUsers.value.push(socialUser)
    if (bindSocialUserList && bindSocialUserList.length > 0) {
      for (const bindUser of bindSocialUserList) {
        if (socialUser.type === bindUser.type) {
          socialUser.openid = bindUser.openid
          break
        }
      }
    }
  }
}
const route = useRoute()
const { options, replace, resolve } = useRouter()
const tagsViewStore = useTagsViewStore()
const emit = defineEmits<{
  (e: 'update:activeName', v: string): void
}>()
const bindSocial = async () => {
  // 社交繫結
  const type = getUrlValue('type')
  const { code, state } = getSocialCallback()
  if (!code) {
    return
  }
  // 清理 URL 引數，避免重新整理重複觸發
  clearSocialCallback(options.history)
  // 同步目前路由、頁籤：history 路由時，它們仍帶有 code 等引數，重新開啟頁籤會帶回 code，所以替換為清理後的地址，並刪除舊頁籤
  // 注意：Profile 路由的 viewKey 為 Profile，替換後不會重建頁面
  const callbackRoute = { ...route }
  if (options.history.location !== callbackRoute.fullPath) {
    await replace(options.history.location)
    tagsViewStore.delVisitedView(callbackRoute)
  }
  socialBind(type, code, state).then(() => {
    message.success('繫結成功')
    emit('update:activeName', 'userSocial')
  })
}

// 雙層 encode 需要在回撥後進行 decode
function getUrlValue(key: string): string {
  const url = new URL(decodeURIComponent(location.href))
  return url.searchParams.get(key) ?? ''
}

const bind = (row) => {
  // 雙層 encode 解決釘釘回撥 type 引數丟失的問題
  const redirectUri = buildSocialRedirectUri(resolve('/user/profile').href, { type: row.type })
  // 進行跳轉
  socialAuthRedirect(row.type, encodeURIComponent(redirectUri)).then((res) => {
    window.location.href = res
  })
}
const unbind = async (row) => {
  const res = await socialUnbind(row.type, row.openid)
  if (res) {
    row.openid = undefined
  }
  message.success('解綁成功')
}

onMounted(async () => {
  await initSocial()
})

watch(
  () => route,
  () => {
    bindSocial()
  },
  {
    immediate: true
  }
)
</script>
