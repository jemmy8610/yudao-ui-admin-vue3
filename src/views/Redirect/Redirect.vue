<template>
  <div></div>
</template>
<script lang="ts" setup>
defineOptions({ name: 'Redirect' })

const { currentRoute, replace } = useRouter()
// hash 隨 query 一起轉發，重新整理頁籤後保留原錨點
const { params, query, hash } = unref(currentRoute)
const { path, _redirect_type = 'path' } = params

Reflect.deleteProperty(params, '_redirect_type')
Reflect.deleteProperty(params, 'path')

const _path = Array.isArray(path) ? path.join('/') : path

// 守衛拋錯、懶載入失敗時 replace 會 reject，錯誤已交給 router.onError；命名路由不存在時 replace 同步拋錯。
// async 封裝使兩者都成為拒絕（函式體同步執行，跳轉時機不變），輸出到控制檯後收口，避免未處理的異常
const navigate = async () => {
  if (_redirect_type === 'name') {
    return replace({
      name: _path,
      query,
      params,
      hash
    })
  }
  return replace({
    path: _path.startsWith('/') ? _path : '/' + _path,
    query,
    hash
  })
}

navigate().catch((error) => console.error(error))
</script>
