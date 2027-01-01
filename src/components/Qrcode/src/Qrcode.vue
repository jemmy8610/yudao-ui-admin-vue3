<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, PropType, ref, unref, watch } from 'vue'
import QRCode, { QRCodeRenderersOptions } from 'qrcode'
import { cloneDeep } from 'lodash-es'
import { useDesign } from '@/hooks/web/useDesign'
import { isString } from '@/utils/is'
import type { QrcodeLogo } from './types'

defineOptions({ name: 'Qrcode' })

const props = defineProps({
  // img 或者 canvas,img不支援logo巢狀
  tag: {
    type: String,
    default: 'canvas',
    validator: (v: string) => ['canvas', 'img'].includes(v)
  },
  // QR Code內容
  text: {
    type: [String, Array] as PropType<string | Recordable[]>,
    default: null
  },
  // qrcode.js設定項
  options: {
    type: Object as PropType<QRCodeRenderersOptions>,
    default: () => ({})
  },
  // 寬度
  width: { type: Number, default: 200 },
  // logo
  logo: {
    type: [String, Object] as PropType<Partial<QrcodeLogo> | string>,
    default: ''
  },
  // 是否過期
  disabled: { type: Boolean, default: false },
  // 過期提示內容
  disabledText: { type: String, default: '' }
})

// error：編碼失敗、logo 載入失敗或 canvas 無法匯出時觸發
const emit = defineEmits(['done', 'click', 'disabled-click', 'error'])

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('qrcode')

const { toCanvas, toDataURL } = QRCode

const loading = ref(true)

const wrapRef = ref<Nullable<HTMLCanvasElement | HTMLImageElement>>(null)

const renderText = computed(() => String(props.text))

const wrapStyle = computed(() => {
  return {
    width: props.width + 'px',
    height: props.width + 'px'
  }
})

// 渲染代次：內容或配置快速變化時，只有最新一次渲染可提交畫面、觸發 done / error 並結束 loading
let renderId = 0
let isUnmounted = false
// 取消載入中的 logo（解綁圖片回撥）
let cancelLogo: (() => void) | undefined

// 將離屏 canvas 的畫面與尺寸提交到頁面 canvas
const commitCanvas = (source: HTMLCanvasElement, target: HTMLCanvasElement) => {
  target.width = source.width
  target.height = source.height
  target.style.width = source.style.width
  target.style.height = source.style.height
  target.getContext('2d')?.drawImage(source, 0, 0)
}

// 清空已顯示的QR Code（canvas 畫面、img 地址）
const clearQrcode = () => {
  const target = unref(wrapRef)
  if (!target) return
  if (target instanceof HTMLCanvasElement) {
    target.getContext('2d')?.clearRect(0, 0, target.width, target.height)
  } else {
    target.removeAttribute('src')
  }
}

const initQrcode = async () => {
  const id = ++renderId
  cancelLogo?.()
  const isStale = () => isUnmounted || id !== renderId
  // 空文字：同樣作廢之前的渲染與載入中的 logo，結束 loading 並清空舊畫面，不觸發 done
  if (!renderText.value) {
    loading.value = false
    await nextTick()
    if (!isStale()) clearQrcode()
    return
  }
  loading.value = true
  try {
    await nextTick()
    if (isStale()) return
    const options = cloneDeep(props.options || {})
    if (props.tag === 'canvas') {
      // 容錯率，預設對內容少的QR Code採用高容錯率，內容多的QR Code採用低容錯率
      options.errorCorrectionLevel =
        options.errorCorrectionLevel || getErrorCorrectionLevel(unref(renderText))
      const _width: number = await getOriginWidth(unref(renderText), options)
      if (isStale()) return
      options.scale = props.width === 0 ? undefined : (props.width / _width) * 4
      // 先繪製到離屏 canvas，確認仍是最新一次渲染後再提交到頁面，避免舊渲染覆蓋新畫面
      let canvasRef = document.createElement('canvas')
      await toCanvas(canvasRef, unref(renderText), options)
      if (isStale()) return
      if (props.logo) {
        try {
          canvasRef = await createLogoCode(canvasRef, isStale)
        } catch (error) {
          // logo 載入失敗：提示錯誤，仍展示不帶 logo 的QR Code
          if (isStale()) return
          emit('error', error)
        }
        if (isStale()) return
      }
      const target = unref(wrapRef) as HTMLCanvasElement | null
      if (!target) return
      commitCanvas(canvasRef, target)
      // 跨域 logo 汙染 canvas 時 toDataURL 會丟擲異常，由下方 catch 觸發 error
      emit('done', canvasRef.toDataURL())
    } else {
      const url = await toDataURL(renderText.value, {
        errorCorrectionLevel: 'H',
        width: props.width,
        ...options
      })
      if (isStale()) return
      const target = unref(wrapRef) as HTMLImageElement | null
      if (!target) return
      target.src = url
      emit('done', url)
    }
  } catch (error) {
    // 編碼失敗等：不觸發 done
    if (!isStale()) emit('error', error)
  } finally {
    if (!isStale()) loading.value = false
  }
}

// 內容、寬度、配置、logo、標籤變化時重新繪製
watch(
  () => [renderText.value, props.width, props.options, props.logo, props.tag],
  () => {
    initQrcode()
  },
  {
    deep: true,
    immediate: true
  }
)

onBeforeUnmount(() => {
  isUnmounted = true
  renderId++
  cancelLogo?.()
})

// 在QR Code副本上繪製 logo：logo 載入失敗時，呼叫方仍可使用不帶 logo 的QR Code
const createLogoCode = (
  qrCanvas: HTMLCanvasElement,
  isStale: () => boolean
): Promise<HTMLCanvasElement> => {
  const canvasRef = document.createElement('canvas')
  canvasRef.width = qrCanvas.width
  canvasRef.height = qrCanvas.height
  canvasRef.style.width = qrCanvas.style.width
  canvasRef.style.height = qrCanvas.style.height
  const canvasWidth = canvasRef.width
  const logoOptions: QrcodeLogo = Object.assign(
    {
      logoSize: 0.15,
      bgColor: '#ffffff',
      borderSize: 0.05,
      crossOrigin: 'anonymous',
      borderRadius: 8,
      logoRadius: 0
    },
    isString(props.logo) ? {} : props.logo
  )
  const {
    logoSize = 0.15,
    bgColor = '#ffffff',
    borderSize = 0.05,
    crossOrigin = 'anonymous',
    borderRadius = 8,
    logoRadius = 0
  } = logoOptions
  const logoSrc = isString(props.logo) ? props.logo : props.logo.src
  const logoWidth = canvasWidth * logoSize
  const logoXY = (canvasWidth * (1 - logoSize)) / 2
  const logoBgWidth = canvasWidth * (logoSize + borderSize)
  const logoBgXY = (canvasWidth * (1 - logoSize - borderSize)) / 2

  const ctx = canvasRef.getContext('2d')
  if (!ctx) return Promise.resolve(qrCanvas)
  ctx.drawImage(qrCanvas, 0, 0)

  // logo 底色
  canvasRoundRect(ctx)(logoBgXY, logoBgXY, logoBgWidth, logoBgWidth, borderRadius)
  ctx.fillStyle = bgColor
  ctx.fill()

  // logo
  const image = new Image()

  // 使用image繪製可以避免某些跨域情況
  const drawLogoWithImage = (image: HTMLImageElement) => {
    ctx.drawImage(image, logoXY, logoXY, logoWidth, logoWidth)
  }

  // 使用canvas繪製以獲得更多的功能
  const drawLogoWithCanvas = (image: HTMLImageElement) => {
    const canvasImage = document.createElement('canvas')
    canvasImage.width = logoXY + logoWidth
    canvasImage.height = logoXY + logoWidth
    const imageCanvas = canvasImage.getContext('2d')
    if (!imageCanvas || !ctx) return
    imageCanvas.drawImage(image, logoXY, logoXY, logoWidth, logoWidth)

    canvasRoundRect(ctx)(logoXY, logoXY, logoWidth, logoWidth, logoRadius)
    if (!ctx) return
    const fillStyle = ctx.createPattern(canvasImage, 'no-repeat')
    if (fillStyle) {
      ctx.fillStyle = fillStyle
      ctx.fill()
    }
  }

  // 將 logo 繪製到 canvas 上：先繫結回撥再設定 src；被新的渲染取消或解除安裝時解綁回撥
  return new Promise<HTMLCanvasElement>((resolve, reject) => {
    const detach = () => {
      image.onload = null
      image.onerror = null
      if (cancelLogo === cancel) cancelLogo = undefined
    }
    const cancel = () => {
      detach()
      resolve(qrCanvas)
    }
    cancelLogo = cancel
    image.onload = () => {
      detach()
      if (isStale()) return resolve(qrCanvas)
      try {
        logoRadius ? drawLogoWithCanvas(image) : drawLogoWithImage(image)
        resolve(canvasRef)
      } catch (error) {
        reject(error)
      }
    }
    image.onerror = () => {
      detach()
      reject(new Error(`Qrcode logo load failed: ${logoSrc}`))
    }
    if (crossOrigin || logoRadius) {
      image.setAttribute('crossOrigin', crossOrigin)
    }
    ;(image as any).src = logoSrc
  })
}

// 得到原QrCode的大小，以便縮放得到正確的QrCode大小
const getOriginWidth = async (content: string, options: QRCodeRenderersOptions) => {
  const _canvas = document.createElement('canvas')
  await toCanvas(_canvas, content, options)
  return _canvas.width
}

// 對於內容少的QrCode，增大容錯率
const getErrorCorrectionLevel = (content: string) => {
  if (content.length > 36) {
    return 'M'
  } else if (content.length > 16) {
    return 'Q'
  } else {
    return 'H'
  }
}

// copy來的方法，用於繪製圓角
const canvasRoundRect = (ctx: CanvasRenderingContext2D) => {
  return (x: number, y: number, w: number, h: number, r: number) => {
    const minSize = Math.min(w, h)
    if (r > minSize / 2) {
      r = minSize / 2
    }
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
    return ctx
  }
}

const clickCode = () => {
  emit('click')
}

const disabledClick = () => {
  emit('disabled-click')
}
</script>

<template>
  <div v-loading="loading" :class="[prefixCls, 'relative inline-block']" :style="wrapStyle">
    <component :is="tag" ref="wrapRef" @click="clickCode" />
    <div
      v-if="disabled"
      :class="`${prefixCls}--disabled`"
      class="absolute left-0 top-0 h-full w-full flex items-center justify-center"
      @click="disabledClick"
    >
      <div class="absolute left-[50%] top-[50%] font-bold">
        <Icon :size="30" color="var(--el-color-primary)" icon="ep:refresh-right" />
        <div>{{ disabledText }}</div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
$prefix-cls: #{$namespace}-qrcode;

.#{$prefix-cls} {
  &--disabled {
    background: rgb(255 255 255 / 95%);

    & > div {
      transform: translate(-50%, -50%);
    }
  }
}
</style>
