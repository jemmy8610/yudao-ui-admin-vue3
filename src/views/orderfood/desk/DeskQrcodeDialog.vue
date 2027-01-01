<template>
  <Dialog v-model="dialogVisible" title="二維碼" width="540px">
    <el-form label-width="110px">
      <el-form-item label="支付模式">
        <div class="flex gap-10px">
          <el-button
            type="warning"
            :plain="payMode !== 'prepay'"
            @click="payMode = 'prepay'"
          >
            先付後餐二維碼
          </el-button>
          <el-button
            type="warning"
            :plain="payMode !== 'postpay'"
            @click="payMode = 'postpay'"
          >
            先餐後付二維碼
          </el-button>
        </div>
      </el-form-item>

      <el-form-item label="小程序版本">
        <el-select v-model="miniVersion" class="!w-220px">
          <el-option label="正式版" value="release" />
          <el-option label="體驗版" value="trial" />
          <el-option label="開發版" value="develop" />
        </el-select>
      </el-form-item>

      <el-form-item>
        <div class="flex flex-wrap items-start gap-24px pt-4px">
          <div class="flex flex-col items-center">
            <div class="rounded border border-[var(--el-border-color-lighter)] bg-white p-8px">
              <img
                v-if="miniQrDataUrl"
                :src="miniQrDataUrl"
                alt="小程序點餐碼"
                class="h-180px w-180px"
              />
            </div>
            <span class="mt-8px text-13px text-[var(--el-text-color-regular)]">
              {{ modeLabel }}・小程序
            </span>
          </div>

          <div class="flex flex-col items-center">
            <div class="rounded border border-[var(--el-border-color-lighter)] bg-white p-8px">
              <img
                v-if="h5QrDataUrl"
                :src="h5QrDataUrl"
                alt="H5 點餐碼"
                class="h-180px w-180px"
              />
            </div>
            <span class="mt-8px text-13px text-[var(--el-text-color-regular)]">
              {{ modeLabel }}・H5
            </span>
          </div>
        </div>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button type="primary" @click="handleDownload">下 載</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import QRCode from 'qrcode'
import type { DeskVO } from '@/api/orderfood/desk'

defineOptions({ name: 'OrderFoodDeskQrcodeDialog' })

const dialogVisible = ref(false)
const currentDesk = ref<DeskVO | null>(null)
const payMode = ref<'prepay' | 'postpay'>('prepay')
const miniVersion = ref<'release' | 'trial' | 'develop'>('trial')
const miniQrDataUrl = ref('')
const h5QrDataUrl = ref('')

const modeLabel = computed(() => (payMode.value === 'prepay' ? '先付後餐' : '先餐後付'))

const buildH5Url = (desk: DeskVO) => {
  const origin = window.location.origin
  const params = new URLSearchParams({
    deskId: String(desk.id ?? ''),
    deskNo: desk.number,
    store: desk.storeName,
    payMode: payMode.value
  })
  return `${origin}/food/#/pages/index/index?${params.toString()}`
}

const buildMiniUrl = (desk: DeskVO) => {
  // shortcut: 目前系統尚未對接微信小程式 API，導向顧客端 H5 點餐並附帶 env 參數；正式接入小程式後改呼叫後端 wxacode 介面
  const params = new URLSearchParams({
    deskId: String(desk.id ?? ''),
    deskNo: desk.number,
    store: desk.storeName,
    payMode: payMode.value,
    env: miniVersion.value
  })
  return `${window.location.origin}/food/#/pages/index/index?${params.toString()}`
}

const renderQrcodes = async () => {
  if (!currentDesk.value) return
  const opts = { width: 240, margin: 2 }
  const [miniUrl, h5Url] = await Promise.all([
    QRCode.toDataURL(buildMiniUrl(currentDesk.value), opts),
    QRCode.toDataURL(buildH5Url(currentDesk.value), opts)
  ])
  miniQrDataUrl.value = miniUrl
  h5QrDataUrl.value = h5Url
}

watch([payMode, miniVersion], () => {
  if (dialogVisible.value) renderQrcodes()
})

const open = async (desk: DeskVO) => {
  currentDesk.value = desk
  payMode.value = 'prepay'
  miniVersion.value = 'trial'
  dialogVisible.value = true
  await renderQrcodes()
}
defineExpose({ open })

const handleDownload = async () => {
  if (!currentDesk.value || !h5QrDataUrl.value) return
  const desk = currentDesk.value
  const img = new Image()
  img.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 380
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 40, 28, 240, 240)
    ctx.fillStyle = '#303133'
    ctx.font = 'bold 20px sans-serif'
    ctx.textAlign = 'center'
    const floorPrefix = desk.floorName ? `${desk.floorName} · ` : ''
    ctx.fillText(`${floorPrefix}${desk.number}`, 160, 304)
    ctx.fillStyle = '#606266'
    ctx.font = '14px sans-serif'
    ctx.fillText(`${desk.storeName}（${modeLabel.value}・H5）`, 160, 336)

    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `點餐碼-${desk.storeName}-${desk.number}.png`
    a.click()
  }
  img.src = h5QrDataUrl.value
}
</script>
