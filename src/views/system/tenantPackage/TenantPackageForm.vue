<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="套餐名" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入套餐名" />
      </el-form-item>
      <el-form-item label="選單許可權">
        <el-card class="w-full h-400px !overflow-y-scroll" shadow="never">
          <template #header>
            全選/全不選:
            <el-switch
              v-model="treeNodeAll"
              active-text="是"
              inactive-text="否"
              inline-prompt
              @change="handleCheckedTreeNodeAll"
            />
            全部展開/摺疊:
            <el-switch
              v-model="menuExpand"
              active-text="展開"
              inactive-text="摺疊"
              inline-prompt
              @change="handleCheckedTreeExpand"
            />
          </template>
          <el-tree
            ref="treeRef"
            :data="menuOptions"
            :props="defaultProps"
            empty-text="載入中，請稍候"
            node-key="id"
            show-checkbox
          />
        </el-card>
      </el-form-item>
      <el-form-item label="狀態" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="備註" prop="remark">
        <el-input v-model="formData.remark" placeholder="請輸入備註" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { defaultProps, handleTree } from '@/utils/tree'
import * as TenantPackageApi from '@/api/system/tenantPackage'
import * as MenuApi from '@/api/system/menu'
import { ElTree } from 'element-plus'

defineOptions({ name: 'SystemTenantPackageForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref({
  id: null,
  name: null,
  remark: null,
  menuIds: [],
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive({
  name: [{ required: true, message: '套餐名不能為空', trigger: 'blur' }],
  status: [{ required: true, message: '狀態不能為空', trigger: 'blur' }],
  menuIds: [{ required: true, message: '關聯的選單編號不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref
const menuOptions = ref<any[]>([]) // 樹形結構資料
const menuExpand = ref(false) // 展開/摺疊
const treeRef = ref<InstanceType<typeof ElTree>>() // 樹元件 Ref
const treeNodeAll = ref(false) // 全選/全不選

/** 開啟彈窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 載入 Menu 列表。注意，必須放在前面，不然下面 setChecked 沒資料節點
  menuOptions.value = handleTree(await MenuApi.getSimpleMenusList())
  // 修改時，設定資料
  if (id) {
    formLoading.value = true
    try {
      const res = await TenantPackageApi.getTenantPackage(id)
      // 設定選中
      formData.value = res
      // 設定選中
      res.menuIds.forEach((menuId: number) => {
        treeRef.value!.setChecked(menuId, true, false)
      })
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 提交表單 */
const emit = defineEmits(['success']) // 定義 success 事件，用於操作成功後的回撥
const submitForm = async () => {
  // 驗證表單
  if (!formRef) return
  const valid = await formRef.value.validate()
  if (!valid) return
  // 提交請求
  formLoading.value = true
  try {
    const data = formData.value as unknown as TenantPackageApi.TenantPackageVO
    data.menuIds = [
      ...(treeRef.value!.getCheckedKeys(false) as unknown as Array<number>), // 獲得目前選中節點
      ...(treeRef.value!.getHalfCheckedKeys() as unknown as Array<number>) // 獲得半選中的父節點
    ]
    if (formType.value === 'create') {
      await TenantPackageApi.createTenantPackage(data)
      message.success(t('common.createSuccess'))
    } else {
      await TenantPackageApi.updateTenantPackage(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 傳送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重設表單 */
const resetForm = () => {
  // 重設選項
  treeNodeAll.value = false
  menuExpand.value = false
  // 重設表單
  formData.value = {
    id: null,
    name: null,
    remark: null,
    menuIds: [],
    status: CommonStatusEnum.ENABLE
  }
  treeRef.value?.setCheckedNodes([])
  formRef.value?.resetFields()
}

/** 全選/全不選 */
const handleCheckedTreeNodeAll = () => {
  treeRef.value!.setCheckedNodes(treeNodeAll.value ? menuOptions.value : [])
}

/** 展開/摺疊全部 */
const handleCheckedTreeExpand = () => {
  const nodes = treeRef.value?.store.nodesMap
  for (let node in nodes) {
    if (nodes[node].expanded === menuExpand.value) {
      continue
    }
    nodes[node].expanded = menuExpand.value
  }
}
</script>
