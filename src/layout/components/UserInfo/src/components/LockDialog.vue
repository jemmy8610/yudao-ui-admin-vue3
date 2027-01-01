<script setup lang="ts">
import { useValidator } from '@/hooks/web/useValidator'
import { useDesign } from '@/hooks/web/useDesign'
import { useLockStore } from '@/store/modules/lock'
import avatarImg from '@/assets/imgs/avatar.gif'
import { useUserStore } from '@/store/modules/user'

const { getPrefixCls } = useDesign()
const prefixCls = getPrefixCls('lock-dialog')

const { required } = useValidator()

const { t } = useI18n()

const lockStore = useLockStore()

const props = defineProps({
  modelValue: {
    type: Boolean
  }
})

const userStore = useUserStore()
const avatar = computed(() => userStore.user.avatar || avatarImg)
const userName = computed(() => userStore.user.nickname ?? 'Admin')

const emit = defineEmits(['update:modelValue'])

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (val) => {
    emit('update:modelValue', val)
  }
})

const dialogTitle = ref(t('lock.lockScreen'))

const formData = ref({
  password: undefined
})
const formRules = reactive({
  password: [required()]
})

const formRef = ref() // 表單 Ref
const passwordRef = ref() // 密碼輸入框 Ref
const locking = ref(false) // 鎖定處理中，避免連續回車重複執行
const handleLock = async () => {
  if (!formRef.value || locking.value) return
  locking.value = true
  // 驗證表單，驗證失敗時安全退出
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) {
    locking.value = false
    return
  }
  // 提交請求
  dialogVisible.value = false
  lockStore.setLockInfo({
    ...formData.value,
    isLock: true
  })
}

/** 回車鎖定；輸入法組合輸入（確認候選詞）與按住重複觸發時忽略 */
const handleEnter = (e: KeyboardEvent) => {
  if (e.isComposing || e.keyCode === 229 || e.repeat) return
  handleLock()
}

/** 彈窗開啟動畫結束後聚焦密碼框（首次掛載與重新開啟都會觸發） */
const handleOpened = () => {
  locking.value = false
  passwordRef.value?.focus()
}
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    width="500px"
    max-height="170px"
    :class="prefixCls"
    :title="dialogTitle"
    @opened="handleOpened"
  >
    <div class="flex flex-col items-center">
      <img :src="avatar" alt="" class="w-70px h-70px rounded-[50%]" />
      <span class="text-14px my-10px text-[var(--top-header-text-color)]">
        {{ userName }}
      </span>
    </div>
    <!-- 阻止原生 submit 預設動作，避免單輸入框回車整頁重新整理 -->
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="80px" @submit.prevent>
      <el-form-item :label="t('lock.lockPassword')" prop="password">
        <el-input
          ref="passwordRef"
          type="password"
          v-model="formData.password"
          :placeholder="'請輸入' + t('lock.lockPassword')"
          clearable
          show-password
          @keydown.enter="handleEnter"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" @click="handleLock">{{ t('lock.lock') }}</el-button>
    </template>
  </Dialog>
</template>

<style lang="scss" scoped>
:global(.v-lock-dialog) {
  @media (width <= 767px) {
    max-width: calc(100vw - 16px);
  }
}
</style>
