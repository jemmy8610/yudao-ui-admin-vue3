<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="上級選單">
        <el-tree-select
          v-model="formData.parentId"
          :data="menuTree"
          :default-expanded-keys="[0]"
          :props="defaultProps"
          check-strictly
          node-key="id"
        />
      </el-form-item>
      <el-form-item label="選單名稱" prop="name">
        <el-input v-model="formData.name" clearable placeholder="請輸入選單名稱" />
      </el-form-item>
      <el-form-item label="選單型別" prop="type">
        <el-radio-group v-model="formData.type">
          <el-radio-button
            v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_MENU_TYPE)"
            :key="dict.label"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="formData.type !== 3" label="選單圖示">
        <IconSelect v-model="formData.icon" clearable />
      </el-form-item>
      <el-form-item v-if="formData.type !== 3" label="路由地址" prop="path">
        <template #label>
          <Tooltip
            message="訪問的路由地址，如：`user`。如需外網地址時，則以 `http(s)://` 開頭"
            title="路由地址"
          />
        </template>
        <el-input v-model="formData.path" clearable placeholder="請輸入路由地址" />
      </el-form-item>
      <el-form-item v-if="formData.type === 2" label="元件地址" prop="component">
        <el-input v-model="formData.component" clearable placeholder="例如說：system/user/index" />
      </el-form-item>
      <el-form-item v-if="formData.type === 2" label="元件名字" prop="componentName">
        <el-input v-model="formData.componentName" clearable placeholder="例如說：SystemUser" />
      </el-form-item>
      <el-form-item v-if="formData.type !== 1" label="許可權標識" prop="permission">
        <template #label>
          <Tooltip
            message="Controller 方法上的許可權字元，如：@PreAuthorize(`@ss.hasPermission('system:user:list')`)"
            title="許可權標識"
          />
        </template>
        <el-input v-model="formData.permission" clearable placeholder="請輸入許可權標識" />
      </el-form-item>
      <el-form-item label="顯示排序" prop="sort">
        <el-input-number v-model="formData.sort" :min="0" clearable controls-position="right" />
      </el-form-item>
      <el-form-item label="選單狀態" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.label"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="formData.type !== 3" label="顯示狀態" prop="visible">
        <template #label>
          <Tooltip message="選擇隱藏時，路由將不會出現在側邊欄，但仍然可以訪問" title="顯示狀態" />
        </template>
        <el-radio-group v-model="formData.visible">
          <el-radio key="true" :value="true" border>顯示</el-radio>
          <el-radio key="false" :value="false" border>隱藏</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="formData.type !== 3" label="總是顯示" prop="alwaysShow">
        <template #label>
          <Tooltip
            message="選擇不是時，當該選單隻有一個子選單時，不展示自己，直接展示子選單"
            title="總是顯示"
          />
        </template>
        <el-radio-group v-model="formData.alwaysShow">
          <el-radio key="true" :value="true" border>總是</el-radio>
          <el-radio key="false" :value="false" border>不是</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="formData.type === 2" label="快取狀態" prop="keepAlive">
        <template #label>
          <Tooltip
            message="選擇快取時，則會被 `keep-alive` 快取，必須填寫「元件名稱」欄位"
            title="快取狀態"
          />
        </template>
        <el-radio-group v-model="formData.keepAlive">
          <el-radio key="true" :value="true" border>快取</el-radio>
          <el-radio key="false" :value="false" border>不快取</el-radio>
        </el-radio-group>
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
import * as MenuApi from '@/api/system/menu'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import { CommonStatusEnum, SystemMenuTypeEnum } from '@/utils/constants'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'SystemMenuForm' })

const { wsCache } = useCache()
const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  name: '',
  permission: '',
  type: SystemMenuTypeEnum.DIR,
  sort: Number(undefined),
  parentId: 0,
  path: '',
  icon: '',
  component: '',
  componentName: '',
  status: CommonStatusEnum.ENABLE,
  visible: true,
  keepAlive: true,
  alwaysShow: true
})
const formRules = reactive({
  name: [{ required: true, message: '選單名稱不能為空', trigger: 'blur' }],
  type: [{ required: true, message: '選單型別不能為空', trigger: 'blur' }],
  sort: [{ required: true, message: '選單順序不能為空', trigger: 'blur' }],
  path: [{ required: true, message: '路由地址不能為空', trigger: 'blur' }],
  status: [{ required: true, message: '狀態不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref

/** 開啟彈窗 */
const open = async (type: string, id?: number, parentId?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  if (parentId) {
    formData.value.parentId = parentId
  }
  // 修改時，設定資料
  if (id) {
    formLoading.value = true
    try {
      formData.value = await MenuApi.getMenu(id)
    } finally {
      formLoading.value = false
    }
  }
  // 獲得選單列表
  await getTree()
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 提交表單 */
const emit = defineEmits(['success']) // 定義 success 事件，用於操作成功後的回撥
const submitForm = async () => {
  // 校驗表單
  if (!formRef) return
  const valid = await formRef.value.validate()
  if (!valid) return
  // 提交請求
  formLoading.value = true
  try {
    if (
      formData.value.type === SystemMenuTypeEnum.DIR ||
      formData.value.type === SystemMenuTypeEnum.MENU
    ) {
      if (!isExternal(formData.value.path)) {
        if (formData.value.parentId === 0 && formData.value.path.charAt(0) !== '/') {
          message.error('路徑必須以 / 開頭')
          return
        } else if (formData.value.parentId !== 0 && formData.value.path.charAt(0) === '/') {
          message.error('路徑不能以 / 開頭')
          return
        }
      }
    }
    const data = formData.value as unknown as MenuApi.MenuVO
    if (formType.value === 'create') {
      await MenuApi.createMenu(data)
      message.success(t('common.createSuccess'))
    } else {
      await MenuApi.updateMenu(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 傳送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
    // 清空，從而觸發重新整理
    wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
  }
}

/** 獲取下拉框[上級選單]的資料  */
const menuTree = ref<Tree[]>([]) // 樹形結構
const getTree = async () => {
  menuTree.value = []
  const res = await MenuApi.getSimpleMenusList()
  let menu: Tree = { id: 0, name: '主類目', children: [] }
  menu.children = handleTree(res)
  menuTree.value.push(menu)
}

/** 重置表單 */
const resetForm = () => {
  formData.value = {
    id: undefined,
    name: '',
    permission: '',
    type: SystemMenuTypeEnum.DIR,
    sort: Number(undefined),
    parentId: 0,
    path: '',
    icon: '',
    component: '',
    componentName: '',
    status: CommonStatusEnum.ENABLE,
    visible: true,
    keepAlive: true,
    alwaysShow: true
  }
  formRef.value?.resetFields()
}

/** 判斷 path 是不是外部的 HTTP 等連結 */
const isExternal = (path: string) => {
  return /^(https?:|mailto:|tel:)/.test(path)
}
</script>
