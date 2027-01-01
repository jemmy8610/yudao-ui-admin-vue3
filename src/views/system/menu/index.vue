<template>
  <doc-alert title="功能許可權" url="https://doc.iocoder.cn/resource-permission" />
  <doc-alert title="選單路由" url="https://doc.iocoder.cn/vue3/route/" />

  <!-- 搜尋工作列 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="選單名稱" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="請輸入選單名稱"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="狀態" prop="status">
        <el-select
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="請選擇選單狀態"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜尋
        </el-button>
        <el-button @click="resetQuery">
          <Icon class="mr-5px" icon="ep:refresh" />
          重設
        </el-button>
        <el-button
          v-hasPermi="['system:menu:create']"
          plain
          type="primary"
          @click="openForm('create')"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </el-button>
        <el-button plain type="danger" @click="toggleExpandAll">
          <Icon class="mr-5px" icon="ep:sort" />
          展開/摺疊
        </el-button>
        <el-button plain @click="refreshMenu">
          <Icon class="mr-5px" icon="ep:refresh" />
          重新整理選單快取
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-auto-resizer>
      <template #default="{ width }">
        <el-table-v2
          v-model:expanded-row-keys="expandedRowKeys"
          :columns="columns"
          :data="list"
          :expand-column-key="String(columns[0].key)"
          :height="1000"
          :width="width"
          fixed
          row-key="id"
        />
      </template>
    </el-auto-resizer>
  </ContentWrap>

  <!-- 表單彈窗：新增/修改 -->
  <MenuForm ref="formRef" @success="getList" />
</template>
<script lang="tsx" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { handleTree } from '@/utils/tree'
import * as MenuApi from '@/api/system/menu'
import { MenuVO } from '@/api/system/menu'
import MenuForm from './MenuForm.vue'
import DictTag from '@/components/DictTag/src/DictTag.vue'
import { Icon } from '@/components/Icon'
import { ElButton, TableV2FixedDir, ElSwitch, type Column } from 'element-plus'
import { checkPermi } from '@/utils/permission'
import { CommonStatusEnum } from '@/utils/constants'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import type { VNode } from 'vue'

defineOptions({ name: 'SystemMenu' })

// 虛擬列表表格（Column<T> 的 T 為單元格資料 cellData 的型別，各列取自 MenuVO 不同欄位）
const columns: Column<MenuVO[keyof MenuVO]>[] = [
  {
    key: 'name',
    title: '選單名稱',
    dataKey: 'name',
    width: 250,
    fixed: TableV2FixedDir.LEFT
  },
  {
    key: 'icon',
    title: '圖示',
    dataKey: 'icon',
    width: 100,
    align: 'center',
    cellRenderer: ({ cellData: icon }) => (
      <Icon icon={typeof icon === 'string' ? icon : undefined} />
    )
  },
  {
    key: 'sort',
    title: '排序',
    dataKey: 'sort',
    width: 60
  },
  {
    key: 'permission',
    title: '許可權標識',
    dataKey: 'permission',
    width: 300
  },
  {
    key: 'component',
    title: '元件路徑',
    dataKey: 'component',
    width: 500
  },
  {
    key: 'componentName',
    title: '元件名稱',
    dataKey: 'componentName',
    width: 200
  },
  {
    key: 'status',
    title: '狀態',
    dataKey: 'status',
    width: 60,
    fixed: TableV2FixedDir.RIGHT,
    cellRenderer: ({ rowData }) => {
      // 檢查許可權
      if (!checkPermi(['system:menu:update'])) {
        return <DictTag type={DICT_TYPE.COMMON_STATUS} value={rowData.status} />
      }

      // 如果有許可權，渲染 ElSwitch
      return (
        <ElSwitch
          v-model={rowData.status}
          active-value={CommonStatusEnum.ENABLE}
          inactive-value={CommonStatusEnum.DISABLE}
          loading={menuStatusUpdating.value[rowData.id]}
          class="ml-4px"
          onChange={(val) => {
            // active/inactive-value 均為數字狀態（0 開啟、1 禁用），收窄 change 的聯合型別
            if (typeof val === 'number') handleStatusChanged(rowData, val)
          }}
        />
      )
    }
  },
  {
    key: 'operations',
    title: '操作',
    align: 'center',
    width: 160,
    fixed: TableV2FixedDir.RIGHT,
    cellRenderer: ({ rowData }) => {
      // 定義按鈕列表
      const buttons: VNode[] = []

      // 檢查許可權並新增按鈕
      if (checkPermi(['system:menu:update'])) {
        buttons.push(
          <ElButton key="edit" link type="primary" onClick={() => openForm('update', rowData.id)}>
            修改
          </ElButton>
        )
      }
      if (checkPermi(['system:menu:create'])) {
        buttons.push(
          <ElButton
            key="create"
            link
            type="primary"
            onClick={() => openForm('create', undefined, rowData.id)}
          >
            新增
          </ElButton>
        )
      }
      if (checkPermi(['system:menu:delete'])) {
        buttons.push(
          <ElButton key="delete" link type="danger" onClick={() => handleDelete(rowData.id)}>
            刪除
          </ElButton>
        )
      }
      // 如果沒有許可權，返回空內容（cellRenderer 需返回 VNode）
      if (buttons.length === 0) {
        return <></>
      }
      // 渲染按鈕列表
      return <>{buttons}</>
    }
  }
]

const { wsCache } = useCache()
const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const loading = ref(true) // 列表的載入中
const list = ref<any[]>([]) // 列表的資料
const queryParams = reactive({
  name: undefined,
  status: undefined
})
const queryFormRef = ref() // 搜尋的表單
const isExpandAll = ref(false) // 是否展開，預設全部摺疊

// 新增展開行控制
const expandedRowKeys = ref<number[]>([])

/** 查詢列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await MenuApi.getMenuList(queryParams)
    list.value = handleTree(data)
  } finally {
    loading.value = false
  }
}

/** 搜尋按鈕操作 */
const handleQuery = () => {
  getList()
}

/** 重設按鈕操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 新增/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number, parentId?: number) => {
  formRef.value.open(type, id, parentId)
}

/** 展開/摺疊操作 */
const toggleExpandAll = () => {
  if (!isExpandAll.value) {
    // 展開所有
    expandedRowKeys.value = list.value.map((item) => item.id)
  } else {
    // 摺疊所有
    expandedRowKeys.value = []
  }
  isExpandAll.value = !isExpandAll.value
}

/** 重新整理選單快取按鈕操作 */
const refreshMenu = async () => {
  try {
    await message.confirm('即將更新快取重新整理瀏覽器！', '重新整理選單快取')
    // 清空，從而觸發重新整理
    wsCache.delete(CACHE_KEY.USER)
    wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
    // 重新整理瀏覽器
    location.reload()
  } catch {}
}

/** 刪除按鈕操作 */
const handleDelete = async (id: number) => {
  try {
    // 刪除的二次確認
    await message.delConfirm()
    // 發起刪除
    await MenuApi.deleteMenu(id)
    message.success(t('common.delSuccess'))
    // 重新整理列表
    await getList()
  } catch {}
}

/** 開啟/關閉選單的狀態 */
const menuStatusUpdating = ref({}) // 選單狀態更新中的 menu 對映。key：選單編號，value：是否更新中
const handleStatusChanged = async (menu: MenuVO, val: number) => {
  // 1. 標記 menu.id 更新中
  menuStatusUpdating.value[menu.id] = true
  try {
    // 2. 發起更新狀態
    menu.status = val
    await MenuApi.updateMenu(menu)
  } finally {
    // 3. 標記 menu.id 更新完成
    menuStatusUpdating.value[menu.id] = false
  }
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
