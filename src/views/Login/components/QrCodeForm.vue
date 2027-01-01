<template>
  <el-row v-show="getShow" class="login-form mx-[-10px]">
    <el-col :span="24" class="px-10px">
      <LoginFormTitle class="w-full" />
    </el-col>
    <el-col :span="24" class="px-10px">
      <el-card v-loading="loading" class="mb-10px min-h-260px text-center" shadow="hover">
        <Qrcode
          v-if="qrcode"
          :text="qrcode.qrContent"
          :logo="logoImg"
          :disabled="!!error"
          disabled-text="請重新整理QR Code"
        />
        <p class="mt-12px text-14px">{{ error || '請使用管理後台手機端掃一掃，並確認登入' }}</p>
        <el-button v-if="error" class="mt-8px" @click="createQrcode">重新整理QR Code</el-button>
      </el-card>
    </el-col>
    <el-divider class="enter-x">{{ t('login.qrcode') }}</el-divider>
    <el-col :span="24" class="px-10px">
      <div class="mt-4 w-full">
        <el-button class="w-full" @click="handleBackLogin()">{{ t('login.backLogin') }}</el-button>
      </div>
    </el-col>
  </el-row>
</template>
<script lang="ts" setup>
import logoImg from '@/assets/imgs/logo.png'
import * as LoginApi from '@/api/login'
import { AuthQrcodeStatusEnum } from '@/api/login'
import type { AuthQrcodeCreateRespVO } from '@/api/login'
import { setToken } from '@/utils/auth'
import { deleteUserCache } from '@/hooks/web/useCache'

import LoginFormTitle from './LoginFormTitle.vue'
import { LoginStateEnum, useLoginState } from './useLogin'

defineOptions({ name: 'QrCodeForm' })

const { t } = useI18n()
const { handleBackLogin, getLoginState } = useLoginState()
const getShow = computed(() => unref(getLoginState) === LoginStateEnum.QR_CODE)
const route = useRoute()
const router = useRouter()
const qrcode = ref<AuthQrcodeCreateRespVO>()
const loading = ref(false)
const error = ref('')
let stopPolling = () => {}

const createQrcode = async () => {
  stopPolling()
  let stopped = false
  let pollTimer: ReturnType<typeof setTimeout> | undefined
  stopPolling = () => {
    stopped = true
    clearTimeout(pollTimer)
  }
  const fail = () => {
    if (stopped) return
    stopPolling()
    loading.value = false
    error.value = qrcode.value ? 'QR Code已失效，請重新整理後重新掃碼' : 'QR Code生成失敗，請重新整理後重試'
  }
  qrcode.value = undefined
  error.value = ''
  loading.value = true
  try {
    const ticket = await LoginApi.createQrcode()
    if (stopped) return
    qrcode.value = ticket
    loading.value = false

    const poll = async () => {
      try {
        const result = await LoginApi.pollQrcode({
          qrcodeId: ticket.qrcodeId,
          secret: ticket.secret
        })
        if (stopped) return
        if (result.status === AuthQrcodeStatusEnum.WAITING) {
          pollTimer = setTimeout(poll, 2000)
          return
        }
        if (result.status !== AuthQrcodeStatusEnum.CONFIRMED || !result.login) {
          fail()
          return
        }
        stopPolling()
        deleteUserCache()
        setToken(result.login)
        // 過載以清除記憶體中的使用者/許可權及動態路由，目標只允許同源站內路徑。
        const redirect = route.query.redirect
        let target = new URL(router.resolve('/').href, location.origin)
        try {
          const path = typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/'
          const candidate = new URL(router.resolve(path).href, location.origin)
          if (candidate.origin === location.origin) target = candidate
        } catch {
          // 無效的跳轉引數返回首頁。
        }
        location.assign(target.pathname + target.search + target.hash)
      } catch {
        fail()
      }
    }
    pollTimer = setTimeout(poll, 2000)
  } catch {
    fail()
  }
}

watch(
  getShow,
  (visible) => {
    stopPolling()
    if (visible) createQrcode()
  },
  { immediate: true }
)
onBeforeUnmount(() => stopPolling())
</script>
