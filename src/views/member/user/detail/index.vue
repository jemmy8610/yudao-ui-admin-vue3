<template>
  <div v-loading="loading">
    <el-row :gutter="10">
      <!-- 左上角：基本資訊 -->
      <el-col :span="14" class="detail-info-item">
        <UserBasicInfo :user="user">
          <template #header>
            <div class="card-header">
              <CardTitle title="基本資訊" />
              <el-button size="small" text type="primary" @click="openForm('update')">
                編輯
              </el-button>
            </div>
          </template>
        </UserBasicInfo>
      </el-col>
      <!-- 右上角：帳戶資訊 -->
      <el-col :span="10" class="detail-info-item">
        <el-card class="h-full" shadow="never">
          <template #header>
            <CardTitle title="帳戶資訊" />
          </template>
          <UserAccountInfo :user="user" />
        </el-card>
      </el-col>
      <!-- 下邊：帳戶明細 -->
      <el-card header="帳戶明細" shadow="never" style="width: 100%; margin-top: 20px">
        <template #header>
          <CardTitle title="帳戶明細" />
        </template>
        <el-tabs>
          <el-tab-pane label="積分">
            <UserPointList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="簽到" lazy>
            <UserSignList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="成長值" lazy>
            <UserExperienceRecordList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="收貨地址" lazy>
            <UserAddressList :user-id="id" />
          </el-tab-pane>
        </el-tabs>
      </el-card>
    </el-row>
  </div>

  <!-- 表單彈窗：新增/修改 -->
  <UserForm ref="formRef" @success="getUserData(id)" />
</template>
<script lang="ts" setup>
import { parseId } from '@/utils/id'

import * as UserApi from '@/api/member/user'
import { useTagsViewStore } from '@/store/modules/tagsView'
import UserForm from '@/views/member/user/UserForm.vue'
import UserAccountInfo from './UserAccountInfo.vue'
import UserAddressList from './UserAddressList.vue'
import UserBasicInfo from './UserBasicInfo.vue'
import UserExperienceRecordList from './UserExperienceRecordList.vue'
import UserPointList from './UserPointList.vue'
import UserSignList from './UserSignList.vue'
import { CardTitle } from '@/components/Card/index'
import { ElMessage } from 'element-plus'

defineOptions({ name: 'MemberDetail' })

const loading = ref(true) // 載入中
const user = ref<UserApi.UserVO>({} as UserApi.UserVO)

/** 新增/修改操作 */
const formRef = ref()
const openForm = (type: string) => {
  formRef.value.open(type, id)
}

/** 獲得使用者 */
const getUserData = async (id: number) => {
  loading.value = true
  try {
    user.value = await UserApi.getUser(id)
  } finally {
    loading.value = false
  }
}

/** 初始化 */
const { currentRoute } = useRouter() // 路由
const { delView } = useTagsViewStore() // 檢視操作
const route = useRoute()
const id = parseId(route.params.id) as number

onMounted(() => {
  if (!id) {
    ElMessage.warning('引數錯誤，會員編號不能為空！')
    delView(unref(currentRoute))
    return
  }
  getUserData(id)
})
</script>
<style lang="css" scoped>
.detail-info-item:first-child {
  padding-left: 0 !important;
}

/* first-child 不生效有沒有大佬給看下q.q */
.detail-info-item:nth-child(2) {
  padding-right: 0 !important;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
