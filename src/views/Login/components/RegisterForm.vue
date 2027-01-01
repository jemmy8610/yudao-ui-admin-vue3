<template>
  <el-form
    v-show="getShow"
    ref="formLogin"
    :model="registerData.registerForm"
    :rules="registerRules"
    class="login-form"
    label-position="top"
    label-width="120px"
    size="large"
  >
    <el-row class="mx-[-10px]">
      <el-col :span="24" class="px-10px">
        <el-form-item>
          <LoginFormTitle class="w-full" />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item v-if="registerData.tenantEnable === 'true'" prop="tenantName">
          <el-input
            v-model="registerData.registerForm.tenantName"
            :placeholder="t('login.tenantname')"
            :prefix-icon="iconHouse"
            link
            type="primary"
            size="large"
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item prop="username">
          <el-input
            v-model="registerData.registerForm.username"
            :placeholder="t('login.username')"
            autocomplete="username"
            size="large"
            :prefix-icon="iconAvatar"
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item prop="nickname">
          <el-input
            v-model="registerData.registerForm.nickname"
            placeholder="暱稱"
            size="large"
            :prefix-icon="iconAvatar"
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item prop="password">
          <el-input
            v-model="registerData.registerForm.password"
            type="password"
            autocomplete="new-password"
            :placeholder="t('login.password')"
            size="large"
            :prefix-icon="iconLock"
            show-password
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item prop="confirmPassword">
          <el-input
            v-model="registerData.registerForm.confirmPassword"
            type="password"
            size="large"
            autocomplete="new-password"
            :placeholder="t('login.checkPassword')"
            :prefix-icon="iconLock"
            show-password
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item>
          <el-button :loading="loginLoading" class="w-full" type="primary" @click="getCode()">
            {{ t('login.register') }}
          </el-button>
        </el-form-item>
      </el-col>
      <Verify
        v-if="registerData.captchaEnable === 'true'"
        ref="verify"
        :captchaType="captchaType"
        :imgSize="{ width: '400px', height: '200px' }"
        mode="pop"
        @success="handleRegister"
      />
    </el-row>
    <el-button class="w-full" @click="handleBackLogin()">{{ t('login.hasUser') }}</el-button>
  </el-form>
</template>
<script lang="ts" setup>
import { ElLoading } from 'element-plus'
import LoginFormTitle from './LoginFormTitle.vue'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { useIcon } from '@/hooks/web/useIcon'
import * as authUtil from '@/utils/auth'
import * as LoginApi from '@/api/login'
import { LoginStateEnum, resolveLoginRedirect, useLoginState, useFormValid } from './useLogin'

defineOptions({ name: 'RegisterForm' })

const { t } = useI18n()
const iconHouse = useIcon({ icon: 'ep:house' })
const iconAvatar = useIcon({ icon: 'ep:avatar' })
const iconLock = useIcon({ icon: 'ep:lock' })
const formLogin = ref()
const { validForm } = useFormValid(formLogin)
const { handleBackLogin, getLoginState } = useLoginState()
const { currentRoute, push } = useRouter()
const redirect = ref<string>('')
const loginLoading = ref(false)
const verify = ref()
const captchaType = ref('blockPuzzle') // blockPuzzle 滑塊 clickWord 點選文字 pictureWord 文字驗證碼

const getShow = computed(() => unref(getLoginState) === LoginStateEnum.REGISTER)

const equalToPassword = (_rule, value) => {
  if (registerData.registerForm.password !== value) {
    return Promise.reject(new Error('兩次輸入的密碼不一致'))
  }
  return Promise.resolve()
}

const registerRules = {
  tenantName: [
    { required: true, trigger: 'blur', message: '請輸入您所屬的租戶' },
    { min: 2, max: 20, message: '租戶帳號長度必須介於 2 和 20 之間', trigger: 'blur' }
  ],
  username: [
    { required: true, trigger: 'blur', message: '請輸入您的帳號' },
    { min: 4, max: 30, message: '使用者帳號長度必須介於 4 和 30 之間', trigger: 'blur' }
  ],
  nickname: [
    { required: true, trigger: 'blur', message: '請輸入您的暱稱' },
    { min: 0, max: 30, message: '暱稱長度必須介於 0 和 30 之間', trigger: 'blur' }
  ],
  password: [
    { required: true, trigger: 'blur', message: '請輸入您的密碼' },
    { min: 5, max: 20, message: '使用者密碼長度必須介於 5 和 20 之間', trigger: 'blur' },
    { pattern: /^[^<>"'|\\]+$/, message: '不能包含非法字元：< > " \' \\\ |', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, trigger: 'blur', message: '請再次輸入您的密碼' },
    { required: true, validator: equalToPassword, trigger: 'blur' }
  ]
}

const registerData = reactive({
  isShowPassword: false,
  captchaEnable: import.meta.env.VITE_APP_CAPTCHA_ENABLE,
  tenantEnable: import.meta.env.VITE_APP_TENANT_ENABLE,
  registerForm: {
    tenantName: import.meta.env.VITE_APP_DEFAULT_LOGIN_TENANT || '',
    nickname: '',
    tenantId: 0,
    username: '',
    password: '',
    confirmPassword: '',
    captchaVerification: ''
  }
})

const loading = ref() // ElLoading.service 返回的例項
// 註冊進行中的同步鎖：點選與驗證碼 success 重複回撥只觸發一次註冊（與 LoginForm 一致）
let registerPending = false
// 提交註冊
const handleRegister = async (params: any) => {
  if (registerPending) {
    return
  }
  registerPending = true
  loginLoading.value = true
  try {
    if (registerData.tenantEnable) {
      await getTenantId()
      registerData.registerForm.tenantId = authUtil.getTenantId()
    }

    if (registerData.captchaEnable) {
      registerData.registerForm.captchaVerification = params.captchaVerification
    }

    const data = await validForm()
    if (!data) {
      return
    }

    const res = await LoginApi.register(registerData.registerForm)
    if (!res) {
      return
    }
    loading.value = ElLoading.service({
      lock: true,
      text: '正在載入系統中...',
      background: 'rgba(0, 0, 0, 0.7)'
    })

    authUtil.removeLoginForm()

    authUtil.setToken(res)
    if (!redirect.value) {
      redirect.value = '/'
    }
    // 判斷是否為SSO登入
    if (redirect.value.indexOf('sso') !== -1) {
      window.location.href = window.location.href.replace('/login?redirect=', '')
    } else {
      // 與帳號登入一致：整串交給路由解析，原樣保留 query、hash；只接受站內絕對路徑
      await push(resolveLoginRedirect(redirect.value))
    }
  } finally {
    registerPending = false
    loginLoading.value = false
    // 驗證失敗、介面無返回或異常時，尚未建立 loading 例項
    loading.value?.close()
    loading.value = undefined
  }
}

// 取得驗證碼
const getCode = async () => {
  if (registerPending) {
    return
  }
  // 情況一，未開啟：則直接註冊
  if (registerData.captchaEnable === 'false') {
    await handleRegister({})
  } else {
    // 情況二，已開啟：則展示驗證碼；只有完成驗證碼的情況，才進行註冊
    // 彈出驗證碼
    verify.value.show()
  }
}

// 取得租戶 ID
const getTenantId = async () => {
  if (registerData.tenantEnable === 'true') {
    const res = await LoginApi.getTenantIdByName(registerData.registerForm.tenantName)
    authUtil.setTenantId(res)
  }
}

// 根據域名，獲得租戶資訊
const getTenantByWebsite = async () => {
  if (registerData.tenantEnable === 'true') {
    const website = location.host
    const res = await LoginApi.getTenantByWebsite(website)
    if (res) {
      registerData.registerForm.tenantName = res.name
      authUtil.setTenantId(res.id)
    }
  }
}

watch(
  () => currentRoute.value,
  (route: RouteLocationNormalizedLoaded) => {
    redirect.value = route?.query?.redirect as string
  },
  {
    immediate: true
  }
)
onMounted(() => {
  // getCookie()
  getTenantByWebsite()
})
</script>

<style lang="scss" scoped>
:deep(.anticon) {
  &:hover {
    color: var(--el-color-primary) !important;
  }
}

.login-code {
  float: right;
  width: 100%;
  height: 38px;

  img {
    width: 100%;
    height: auto;
    max-width: 100px;
    vertical-align: middle;
    cursor: pointer;
  }
}
</style>
