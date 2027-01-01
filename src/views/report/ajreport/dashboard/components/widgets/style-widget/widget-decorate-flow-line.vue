<script lang="ts" setup>
defineOptions({ name: 'WidgetFlowLine' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()

const optionsStyle = computed(() => props.value!.position) // 樣式
const optionsSetup = computed(() => props.value!.setup)

const styleObj = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  width: optionsStyle.value.width + 'px',
  height: optionsStyle.value.height + 'px',
  left: optionsStyle.value.left + 'px',
  top: optionsStyle.value.top + 'px'
}))
const containerStyle = computed(() => ({
  width: optionsStyle.value.width + 'px'
}))
const progressBarStyle = computed(() => ({
  background: optionsSetup.value.background, // 底色
  width: '100%',
  height: optionsStyle.value.height + 'px',
  position: 'relative' as const,
  overflow: 'hidden' as const,
  flexDirection: (optionsSetup.value.flowDirection === 'left' ? 'row-reverse' : 'row') as
    'row-reverse' | 'row', // 根據流光方向設定進度條的方向
  transform: `rotate(${optionsSetup.value.rotationAngle}deg)`, // 新增旋轉角度
  transformOrigin: optionsSetup.value.flowingLightRotationCenter // 設定旋轉中心
}))
const flowingLightStyle = computed(() => {
  const speed = optionsSetup.value.flowingLightSpeed
  let duration = 0 // 初始化動畫持續時間
  if (speed === 'low') {
    duration = 8 // 低速持續時間
  } else if (speed === 'medium') {
    duration = 4 // 中速持續時間
  } else if (speed === 'high') {
    duration = 2 // 高速持續時間
  }
  return {
    height: '4px',
    width: '80px',
    background: 'linear-gradient(to right, transparent,' + optionsSetup.value.lightColor + ')',
    position: 'absolute' as const,
    animation:
      optionsSetup.value.flowDirection === 'right'
        ? `ajreport_right_to_left ${duration}s 0s infinite`
        : `ajreport_left_to_right ${duration}s 0s infinite` // 根據流光方向設定動畫
  }
})
</script>

<template>
  <div :style="styleObj">
    <div :style="containerStyle" class="flex items-center justify-center">
      <div :style="progressBarStyle">
        <div :style="flowingLightStyle"></div>
      </div>
    </div>
  </div>
</template>

<style>
/* 非 scoped：keyframes 要被內聯 animation 按名稱引用，加 ajreport_ 字首避免影響宿主 */
@keyframes ajreport_left_to_right {
  0% {
    left: -80px;
  }

  100% {
    left: calc(100% + 80px);
  }
}

@keyframes ajreport_right_to_left {
  0% {
    right: -80px;
  }

  100% {
    right: calc(100% + 80px);
  }
}
</style>
