<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="820px" scroll max-height="68vh">
    <div v-loading="formLoading" class="pr-4px">
      <el-tabs v-model="activeTab">
        <!-- Tab 1: 基本資訊 -->
        <el-tab-pane label="基本資訊" name="basic">
          <el-form
            ref="basicFormRef"
            :model="formData"
            :rules="basicFormRules"
            label-width="100px"
            class="mt-8px max-w-680px"
          >
            <el-form-item label="所屬門店" prop="storeName">
              <el-select
                v-model="formData.storeName"
                placeholder="請選擇或輸入所屬門店"
                filterable
                allow-create
                default-first-option
                class="w-full"
              >
                <el-option
                  v-for="store in storeNameOptions"
                  :key="store"
                  :label="store"
                  :value="store"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="商品名稱" prop="name">
              <el-input
                v-model="formData.name"
                placeholder="請輸入商品名稱"
                maxlength="128"
                show-word-limit
              />
            </el-form-item>
            <el-form-item label="商品分類" prop="categoryId">
              <el-select
                v-model="formData.categoryId"
                placeholder="請選擇商品分類"
                filterable
                clearable
                class="w-full"
              >
                <el-option
                  v-for="cat in categoryOptions"
                  :key="cat.id"
                  :label="cat.name"
                  :value="cat.id!"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="封面圖" prop="picUrl">
              <UploadImg v-model="formData.picUrl" height="120px" width="120px">
                <template #tip>
                  <div class="mt-4px text-12px text-gray-400">
                    建議尺寸 800x800px，支援 JPG/PNG 格式
                  </div>
                </template>
              </UploadImg>
            </el-form-item>
            <el-form-item label="輪播圖" prop="sliderPicUrls">
              <UploadImgs
                v-model="formData.sliderPicUrls"
                :limit="6"
                height="100px"
                width="100px"
              >
                <template #tip>
                  <div class="mt-4px text-12px text-gray-400">最多上傳 6 張商品輪播圖</div>
                </template>
              </UploadImgs>
            </el-form-item>
            <el-form-item label="上架狀態" prop="status">
              <el-switch
                v-model="formData.status"
                :active-value="1"
                :inactive-value="0"
                inline-prompt
                active-text="上架"
                inactive-text="下架"
              />
            </el-form-item>
            <el-form-item label="商品簡介" prop="introduction">
              <el-input
                v-model="formData.introduction"
                type="textarea"
                :rows="3"
                placeholder="請輸入商品簡介"
                maxlength="255"
                show-word-limit
              />
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- Tab 2: 價格與規格 -->
        <el-tab-pane label="價格與規格" name="spec">
          <el-form
            ref="priceSpecFormRef"
            :model="formData"
            :rules="priceSpecFormRules"
            label-width="100px"
            class="mt-8px"
          >
            <div class="grid grid-cols-1 gap-x-16px sm:grid-cols-3">
              <el-form-item label="售價" prop="price">
                <el-input-number
                  v-model="formData.price"
                  :min="0"
                  :precision="2"
                  controls-position="right"
                  class="!w-full"
                />
              </el-form-item>
              <el-form-item label="成本價" prop="costPrice">
                <el-input-number
                  v-model="formData.costPrice"
                  :min="0"
                  :precision="2"
                  controls-position="right"
                  class="!w-full"
                />
              </el-form-item>
              <el-form-item label="原價" prop="marketPrice">
                <el-input-number
                  v-model="formData.marketPrice"
                  :min="0"
                  :precision="2"
                  controls-position="right"
                  class="!w-full"
                />
              </el-form-item>
            </div>

            <el-form-item label="規格型別" prop="specType">
              <el-radio-group v-model="formData.specType">
                <el-radio :value="0">單規格</el-radio>
                <el-radio :value="1">多規格</el-radio>
              </el-radio-group>
            </el-form-item>

            <!-- 多規格編輯區塊 -->
            <template v-if="formData.specType === 1">
              <el-form-item label="選擇規格範本">
                <div class="flex flex-wrap items-center gap-8px">
                  <el-select
                    v-model="selectedSpecRuleId"
                    placeholder="請選擇規格範本"
                    clearable
                    filterable
                    class="!w-260px"
                  >
                    <el-option
                      v-for="rule in specRuleOptions"
                      :key="rule.id"
                      :label="rule.ruleName"
                      :value="rule.id!"
                    />
                  </el-select>
                  <el-button type="primary" plain @click="applySpecRuleTemplate">套用</el-button>
                </div>
              </el-form-item>

              <el-form-item label="規格屬性">
                <div class="w-full space-y-12px">
                  <div
                    v-for="(group, groupIdx) in specItems"
                    :key="groupIdx"
                    class="border border-solid border-[var(--el-border-color)] rounded-6px p-12px bg-[var(--el-fill-color-blank)]"
                  >
                    <div class="mb-10px flex items-center justify-between">
                      <div class="flex items-center gap-6px">
                        <span class="font-600 text-14px text-[var(--el-text-color-primary)]">
                          {{ group.value }}
                        </span>
                        <span class="text-12px text-[var(--el-text-color-secondary)]">
                          ({{ group.detail.length }} 項)
                        </span>
                      </div>
                      <el-button
                        link
                        type="danger"
                        @click="removeSpecGroup(groupIdx)"
                        title="刪除此規格組"
                      >
                        <Icon icon="ep:delete" />
                      </el-button>
                    </div>

                    <div class="flex flex-wrap items-center gap-8px">
                      <el-tag
                        v-for="(val, valIdx) in group.detail"
                        :key="valIdx"
                        closable
                        effect="plain"
                        @close="removeAttrValue(groupIdx, valIdx)"
                      >
                        {{ val }}
                      </el-tag>
                      <div class="inline-flex items-center gap-6px">
                        <el-input
                          v-model="attrValueInputs[groupIdx]"
                          size="small"
                          placeholder="請輸入屬性值"
                          class="!w-140px"
                          @keyup.enter="addAttrValue(groupIdx)"
                        />
                        <el-button
                          size="small"
                          type="primary"
                          plain
                          @click="addAttrValue(groupIdx)"
                        >
                          新增
                        </el-button>
                      </div>
                    </div>
                  </div>

                  <!-- 新增規格組內聯列 -->
                  <div
                    v-if="showAddGroup"
                    class="border border-dashed border-[var(--el-color-primary)] rounded-6px p-12px bg-[var(--el-fill-color-light)]"
                  >
                    <div class="grid grid-cols-1 gap-10px sm:grid-cols-2">
                      <div>
                        <div class="mb-4px text-12px text-[var(--el-text-color-secondary)]">
                          規格名
                        </div>
                        <el-input
                          v-model="newGroup.value"
                          placeholder="例如：甜度"
                          @keyup.enter="confirmAddGroup"
                        />
                      </div>
                      <div>
                        <div class="mb-4px text-12px text-[var(--el-text-color-secondary)]">
                          規格值
                        </div>
                        <el-input
                          v-model="newGroup.detailText"
                          placeholder="例如：全糖,微糖（可逗號分隔）"
                          @keyup.enter="confirmAddGroup"
                        />
                      </div>
                    </div>
                    <div class="mt-10px flex justify-end gap-8px">
                      <el-button size="small" @click="cancelAddGroup">取消</el-button>
                      <el-button size="small" type="primary" @click="confirmAddGroup">確定</el-button>
                    </div>
                  </div>

                  <div>
                    <el-button v-if="!showAddGroup" type="primary" plain @click="openAddGroup">
                      <Icon icon="ep:plus" class="mr-5px" /> 新增規格組
                    </el-button>
                  </div>
                </div>
              </el-form-item>
            </template>
          </el-form>
        </el-tab-pane>

        <!-- Tab 3: 商品詳情 -->
        <el-tab-pane label="商品詳情" name="detail">
          <div class="mt-8px">
            <Editor v-if="dialogVisible" v-model="formData.description" height="340px" />
          </div>
        </el-tab-pane>

        <!-- Tab 4: 行銷設定 -->
        <el-tab-pane label="行銷設定" name="marketing">
          <el-form :model="formData" label-width="100px" class="mt-8px max-w-500px">
            <el-form-item label="獲得積分" prop="giveIntegral">
              <el-input-number
                v-model="formData.giveIntegral"
                :min="0"
                :precision="0"
                controls-position="right"
                class="!w-200px"
              />
            </el-form-item>
            <el-form-item label="排序" prop="sort">
              <el-input-number
                v-model="formData.sort"
                :min="0"
                :precision="0"
                controls-position="right"
                class="!w-200px"
              />
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-8px">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button v-if="activeTabIndex > 0" @click="prevTab">上一步</el-button>
        <el-button v-if="activeTabIndex < TAB_ORDER.length - 1" type="primary" @click="nextTab">
          下一步
        </el-button>
        <el-button
          v-if="activeTabIndex === TAB_ORDER.length - 1 || formType === 'update'"
          :type="activeTabIndex === TAB_ORDER.length - 1 ? 'primary' : 'success'"
          :loading="formLoading"
          @click="submitForm"
        >
          儲存
        </el-button>
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import * as CategoryApi from '@/api/orderfood/category'
import * as SpecRuleApi from '@/api/orderfood/specRule'
import * as ProductApi from '@/api/orderfood/product'

defineOptions({ name: 'OrderFoodProductForm' })

const { t } = useI18n()
const message = useMessage()

const TAB_ORDER = ['basic', 'spec', 'detail', 'marketing'] as const

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref<'create' | 'update'>('create')
const activeTab = ref<(typeof TAB_ORDER)[number]>('basic')
const basicFormRef = ref<FormInstance>()
const priceSpecFormRef = ref<FormInstance>()

const storeNameOptions = ref<string[]>(['總店'])
const categoryOptions = ref<CategoryApi.CategoryVO[]>([])
const specRuleOptions = ref<SpecRuleApi.SpecRuleVO[]>([])
const selectedSpecRuleId = ref<number | undefined>(undefined)

interface ProductFormModel {
  id?: number
  storeName: string
  name: string
  categoryId?: number
  picUrl: string
  sliderPicUrls: string[]
  introduction: string
  description: string
  price: number
  costPrice: number
  marketPrice: number
  specType: number
  giveIntegral: number
  sort: number
  status: number
}

const createDefaultFormData = (): ProductFormModel => ({
  id: undefined,
  storeName: '總店',
  name: '',
  categoryId: undefined,
  picUrl: '',
  sliderPicUrls: [],
  introduction: '',
  description: '',
  price: 0,
  costPrice: 0,
  marketPrice: 0,
  specType: 0,
  giveIntegral: 0,
  sort: 0,
  status: 1
})

const formData = ref<ProductFormModel>(createDefaultFormData())
const specItems = ref<SpecRuleApi.SpecItemVO[]>([])
const attrValueInputs = ref<string[]>([])

const showAddGroup = ref(false)
const newGroup = reactive({
  value: '',
  detailText: ''
})

const basicFormRules = reactive<FormRules>({
  name: [{ required: true, message: '請輸入商品名稱', trigger: 'blur' }],
  categoryId: [{ required: true, message: '請選擇商品分類', trigger: 'change' }],
  picUrl: [{ required: true, message: '請上傳商品封面圖', trigger: 'change' }]
})

const priceSpecFormRules = reactive<FormRules>({
  price: [{ required: true, message: '請輸入售價', trigger: 'blur' }]
})

const activeTabIndex = computed(() => TAB_ORDER.indexOf(activeTab.value))

/** 載入下拉選項資料 */
const loadOptions = async () => {
  const [stores, categories, rules] = await Promise.all([
    CategoryApi.getStoreNameList().catch(() => []),
    CategoryApi.getSimpleCategoryList().catch(() => []),
    SpecRuleApi.getSimpleSpecRuleList().catch(() => [])
  ])
  storeNameOptions.value = Array.from(new Set(['總店', ...(stores || []).filter(Boolean)]))
  categoryOptions.value = categories || []
  specRuleOptions.value = rules || []
}

/** 開啟表單彈窗 */
const open = async (type: 'create' | 'update', id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '新增商品' : '編輯商品'
  formType.value = type
  activeTab.value = 'basic'
  resetForm()

  formLoading.value = true
  try {
    await loadOptions()
    if (id) {
      const data = await ProductApi.getProduct(id)
      const resolvedStore = data.storeName?.trim() || '總店'
      if (!storeNameOptions.value.includes(resolvedStore)) {
        storeNameOptions.value = [...storeNameOptions.value, resolvedStore]
      }
      formData.value = {
        ...createDefaultFormData(),
        ...data,
        storeName: resolvedStore,
        picUrl: data.picUrl || '',
        sliderPicUrls: Array.isArray(data.sliderPicUrls) ? [...data.sliderPicUrls] : [],
        introduction: data.introduction || '',
        description: data.description || '',
        price: Number(data.price ?? 0),
        costPrice: Number(data.costPrice ?? 0),
        marketPrice: Number(data.marketPrice ?? 0),
        specType: data.specType ?? 0,
        giveIntegral: data.giveIntegral ?? 0,
        sort: data.sort ?? 0,
        status: data.status ?? 1
      }
      specItems.value = (data.specItems || []).map((g) => ({
        value: g.value,
        detail: [...(g.detail || [])]
      }))
      attrValueInputs.value = specItems.value.map(() => '')
    }
  } finally {
    formLoading.value = false
  }
}
defineExpose({ open })

/** 套用規格範本 */
const applySpecRuleTemplate = () => {
  if (!selectedSpecRuleId.value) {
    message.warning('請先選擇規格範本')
    return
  }
  const matched = specRuleOptions.value.find((r) => r.id === selectedSpecRuleId.value)
  if (!matched || !matched.ruleValue?.length) {
    message.warning('所選規格範本沒有可用的規格屬性')
    return
  }
  specItems.value = matched.ruleValue.map((g) => ({
    value: g.value,
    detail: [...(g.detail || [])]
  }))
  attrValueInputs.value = specItems.value.map(() => '')
  message.success(`已套用規格範本「${matched.ruleName}」`)
}

/** 展開新增規格組 */
const openAddGroup = () => {
  newGroup.value = ''
  newGroup.detailText = ''
  showAddGroup.value = true
}

/** 取消新增規格組 */
const cancelAddGroup = () => {
  showAddGroup.value = false
  newGroup.value = ''
  newGroup.detailText = ''
}

/** 確認新增規格組 */
const confirmAddGroup = () => {
  const groupName = newGroup.value.trim()
  if (!groupName) {
    message.warning('請輸入規格名')
    return
  }
  if (specItems.value.some((g) => g.value === groupName)) {
    message.warning(`規格名「${groupName}」已存在`)
    return
  }
  const values = Array.from(
    new Set(
      newGroup.detailText
        .split(/[,，]/)
        .map((v) => v.trim())
        .filter(Boolean)
    )
  )
  if (values.length === 0) {
    message.warning('請輸入至少一個規格值')
    return
  }
  specItems.value.push({ value: groupName, detail: values })
  attrValueInputs.value.push('')
  cancelAddGroup()
}

/** 刪除整個規格組 */
const removeSpecGroup = (groupIdx: number) => {
  specItems.value.splice(groupIdx, 1)
  attrValueInputs.value.splice(groupIdx, 1)
}

/** 新增規格屬性值 */
const addAttrValue = (groupIdx: number) => {
  const raw = (attrValueInputs.value[groupIdx] || '').trim()
  if (!raw) {
    message.warning('請輸入屬性值')
    return
  }
  const group = specItems.value[groupIdx]
  if (!group) return
  const parts = raw
    .split(/[,，]/)
    .map((v) => v.trim())
    .filter(Boolean)
  let added = 0
  for (const val of parts) {
    if (!group.detail.includes(val)) {
      group.detail.push(val)
      added++
    }
  }
  if (added === 0) {
    message.warning('該屬性值已存在')
    return
  }
  attrValueInputs.value[groupIdx] = ''
}

/** 刪除規格屬性值 */
const removeAttrValue = (groupIdx: number, valIdx: number) => {
  const group = specItems.value[groupIdx]
  if (!group) return
  group.detail.splice(valIdx, 1)
}

/** 上一步 / 下一步 */
const prevTab = () => {
  if (activeTabIndex.value > 0) {
    activeTab.value = TAB_ORDER[activeTabIndex.value - 1]
  }
}

const nextTab = async () => {
  if (activeTab.value === 'basic' && basicFormRef.value) {
    const valid = await basicFormRef.value.validate().catch(() => false)
    if (!valid) return
  }
  if (activeTab.value === 'spec' && priceSpecFormRef.value) {
    const valid = await priceSpecFormRef.value.validate().catch(() => false)
    if (!valid) return
  }
  if (activeTabIndex.value < TAB_ORDER.length - 1) {
    activeTab.value = TAB_ORDER[activeTabIndex.value + 1]
  }
}

const emit = defineEmits(['success'])

/** 提交表單 */
const submitForm = async () => {
  if (basicFormRef.value) {
    const basicValid = await basicFormRef.value.validate().catch(() => false)
    if (!basicValid) {
      activeTab.value = 'basic'
      message.warning('請先完整填寫基本資訊必填欄位')
      return
    }
  }

  if (priceSpecFormRef.value) {
    const priceValid = await priceSpecFormRef.value.validate().catch(() => false)
    if (!priceValid) {
      activeTab.value = 'spec'
      message.warning('請填寫商品售價')
      return
    }
  }

  const finalSpecItems =
    formData.value.specType === 1
      ? specItems.value
          .map((g) => ({
            value: g.value.trim(),
            detail: (g.detail || []).map((d) => d.trim()).filter(Boolean)
          }))
          .filter((g) => g.value && g.detail.length > 0)
      : []

  if (formData.value.specType === 1 && finalSpecItems.length === 0) {
    activeTab.value = 'spec'
    message.warning('多規格商品請至少新增一組包含屬性值的規格')
    return
  }

  formLoading.value = true
  try {
    const payload: ProductApi.ProductVO = {
      id: formData.value.id,
      storeName: formData.value.storeName?.trim() || '總店',
      name: formData.value.name.trim(),
      categoryId: formData.value.categoryId,
      picUrl: formData.value.picUrl,
      sliderPicUrls: formData.value.sliderPicUrls || [],
      introduction: formData.value.introduction || '',
      description: formData.value.description || '',
      price: Number(formData.value.price ?? 0),
      costPrice: Number(formData.value.costPrice ?? 0),
      marketPrice: Number(formData.value.marketPrice ?? 0),
      specType: formData.value.specType,
      specItems: finalSpecItems,
      giveIntegral: formData.value.giveIntegral ?? 0,
      sort: formData.value.sort ?? 0,
      status: formData.value.status
    }
    if (formType.value === 'create') {
      await ProductApi.createProduct(payload)
      message.success(t('common.createSuccess'))
    } else {
      await ProductApi.updateProduct(payload)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重設表單 */
const resetForm = () => {
  formData.value = createDefaultFormData()
  specItems.value = []
  attrValueInputs.value = []
  selectedSpecRuleId.value = undefined
  cancelAddGroup()
  basicFormRef.value?.resetFields()
  priceSpecFormRef.value?.resetFields()
}
</script>
