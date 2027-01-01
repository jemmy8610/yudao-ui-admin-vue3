<script lang="ts" setup>
import { UserSelect } from '@/views/system/user/components'
import { RoleSelect } from '@/views/system/role/components'
import { AJ_VIEW_SCOPE } from '@/utils/constants'

/**
 * 報表的「可見範圍」表單項（資料包表、大屏的新增/編輯表單共用）：
 * 單選全部/指定；指定時選使用者、角色，建立人始終可見。有更新許可權、能開啟這張報表的人都可以改
 */
defineOptions({ name: 'ReportAjViewScopeFormItems' })

const viewScope = defineModel<number | undefined>('viewScope')
const viewUserIds = defineModel<number[] | undefined>('viewUserIds')
const viewRoleIds = defineModel<number[] | undefined>('viewRoleIds')
</script>

<template>
  <ElFormItem label="可見範圍" prop="viewScope">
    <ElRadioGroup v-model="viewScope">
      <ElRadio :value="AJ_VIEW_SCOPE.ALL">全部</ElRadio>
      <ElRadio :value="AJ_VIEW_SCOPE.SPECIFIED">指定</ElRadio>
    </ElRadioGroup>
    <div class="w-full text-12px text-[var(--el-text-color-secondary)]"> 建立人始終可見 </div>
  </ElFormItem>
  <template v-if="viewScope === AJ_VIEW_SCOPE.SPECIFIED">
    <ElFormItem label="可見使用者" prop="viewUserIds">
      <UserSelect v-model="viewUserIds" multiple placeholder="請選擇可見使用者" />
    </ElFormItem>
    <ElFormItem label="可見角色" prop="viewRoleIds">
      <RoleSelect v-model="viewRoleIds" multiple placeholder="請選擇可見角色" />
    </ElFormItem>
  </template>
</template>
