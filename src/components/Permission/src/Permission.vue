<script lang="ts" setup>
import { PropType } from 'vue'
import { hasPermission } from '@/directives/permission/hasPermi'

defineOptions({ name: 'Permission' })

const props = defineProps({
  // 許可權標識，如 'system:user:create'；為陣列時擁有其中任一許可權即可
  permission: {
    type: [String, Array] as PropType<string | string[]>,
    required: true
  }
})

// 規範化為許可權標識陣列；空字串、空陣列、含非字串或空字串的陣列視為無效，返回 undefined
const permissionList = computed(() => {
  const { permission } = props
  // 展開稀疏陣列會把空位變成 undefined，使 every 也能拒絕這些無效項。
  const list = Array.isArray(permission) ? [...permission] : [permission]
  if (list.length === 0) return undefined
  const valid = list.every((item) => typeof item === 'string' && item.trim() !== '')
  return valid ? list : undefined
})

// 與 v-hasPermi 相同的判斷（含 *:*:* 超級許可權），依賴 userStore.permissions，許可權變化後自動更新；
// 許可權值無效時一律視為無許可權（超級許可權也不放行）
const allowed = computed(() => {
  const list = unref(permissionList)
  return !!list && hasPermission(list)
})
</script>

<template>
  <slot v-if="allowed"></slot>
  <!-- 無許可權時的替代內容，可選 -->
  <slot v-else name="fallback"></slot>
</template>
