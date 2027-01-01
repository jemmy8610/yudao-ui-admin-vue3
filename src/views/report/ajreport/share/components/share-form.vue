<!-- 建立分享彈窗：供資料包表、大屏、列印模板三個列表共用 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { AjShareCreateReqVO } from '@/api/report/ajreport/share'
import { createShare } from '@/api/report/ajreport/share'
import { DICT_TYPE, AJ_REPORT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { useClipboard } from '@/hooks/web/useClipboard'
import { resolveShareUrl } from '@/views/report/ajreport/utils'
import { Qrcode } from '@/components/Qrcode'

defineOptions({ name: 'ReportAjShareForm' })

const { t } = useI18n()
const message = useMessage()
const { copy: copyText } = useClipboard()
const router = useRouter() // 路由：按部署路徑補全分享連結

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const created = ref(false) // 是否已建立：建立後展示連結和分享碼
const formData = ref<{
  reportCode: string
  validDays?: number
  passwordEnabled: boolean
  password: string
}>({
  reportCode: '',
  validDays: undefined,
  passwordEnabled: false,
  password: ''
})
const formRules = reactive<FormRules>({
  validDays: [{ required: true, message: '有效期不能為空', trigger: 'change' }],
  // 自定義分享碼
  password: [{ pattern: /^[0-9a-zA-Z]{4,10}$/, message: '4 ~ 10 位字母或數字', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const result = ref({ url: '', password: '' }) // 建立結果；分享碼只在這裡出現一次
const shareText = computed(() =>
  result.value.password
    ? `AJ-Report分享連結：${result.value.url}  分享碼：${result.value.password}`
    : `AJ-Report分享連結：${result.value.url}`
) // 「複製連結和分享碼」的內容

/** 開啟彈窗 */
function open(report: { reportCode: string; reportName: string; reportType: string }) {
  dialogVisible.value = true
  // 列印模板顯示為「列印模板」，其餘型別沿用「報表」
  const typeName = report.reportType === AJ_REPORT_TYPE.PRINT ? '列印模板' : '報表'
  dialogTitle.value = '【' + report.reportName + '】' + typeName + '分享'
  resetForm()
  formData.value.reportCode = report.reportCode
}

/** 提交表單：建立分享連結 */
async function submitForm() {
  // 校驗表單
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交請求
  formLoading.value = true
  try {
    // 沒開啟分享碼時不提交自定義分享碼
    const { password, ...form } = formData.value
    const data = {
      ...form,
      password: form.passwordEnabled && password ? password : undefined
    } as AjShareCreateReqVO
    const share = await createShare(data)
    result.value = { url: resolveShareUrl(router, share.url), password: share.password || '' }
    created.value = true
    message.success('操作成功')
  } finally {
    formLoading.value = false
  }
}

/** 重置表單 */
function resetForm() {
  created.value = false
  formData.value = {
    reportCode: '',
    validDays: getIntDictOptions(DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS)[0]?.value, // 預設字典第一項
    passwordEnabled: false,
    password: ''
  }
  result.value = { url: '', password: '' }
}

/** 複製到剪貼簿 */
async function copy(text: string) {
  if (await copyText(text)) {
    message.success(t('common.copySuccess'))
  } else {
    message.error(t('common.copyError'))
  }
}

/** 供父元件開啟表單彈窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="520" :fullscreen="false">
    <ElForm
      v-if="!created"
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="有效期" prop="validDays">
        <ElSelect v-model="formData.validDays" placeholder="請選擇有效期" class="!w-full">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="分享碼" prop="passwordEnabled">
        <ElSwitch v-model="formData.passwordEnabled" />
      </ElFormItem>
      <ElFormItem v-if="formData.passwordEnabled" label="自定義" prop="password">
        <ElInput
          v-model="formData.password"
          maxlength="10"
          clearable
          placeholder="4 ~ 10 位字母或數字，區分大小寫；不填則隨機生成"
        />
      </ElFormItem>
    </ElForm>
    <ElForm v-else label-width="80px">
      <ElFormItem label="連結">
        <ElInput v-model="result.url" readonly>
          <template #append>
            <ElButton @click="copy(result.url)">複製</ElButton>
          </template>
        </ElInput>
      </ElFormItem>
      <ElFormItem v-if="result.password" label="分享碼">
        <ElInput v-model="result.password" readonly>
          <template #append>
            <ElButton @click="copy(result.password)">複製</ElButton>
          </template>
        </ElInput>
      </ElFormItem>
      <!-- 二維碼：內容同複製的連結，不含分享碼；設定了分享碼時掃碼後仍要輸入 -->
      <ElFormItem label="二維碼">
        <Qrcode :text="result.url" :width="160" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton v-if="!created" :disabled="formLoading" type="primary" @click="submitForm">
        建立連結
      </ElButton>
      <ElButton v-else type="primary" @click="copy(shareText)">
        {{ result.password ? '複製連結和分享碼' : '複製連結' }}
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
