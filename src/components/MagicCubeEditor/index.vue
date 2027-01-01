<template>
  <div class="relative">
    <table class="cube-table">
      <!-- 底層：魔方矩陣 -->
      <tbody>
        <tr v-for="(rowCubes, row) in cubes" :key="row">
          <td
            v-for="(cube, col) in rowCubes"
            :key="col"
            :class="['cube', { active: cube.active }]"
            :style="{
              width: `${cubeSize}px`,
              height: `${cubeSize}px`
            }"
            @click="handleCubeClick(row, col)"
            @mouseenter="handleCellHover(row, col)"
          >
            <Icon icon="ep-plus" />
          </td>
        </tr>
      </tbody>
      <!-- 頂層：熱區 -->
      <div
        v-for="(hotArea, index) in hotAreas"
        :key="index"
        class="hot-area"
        :style="{
          top: `${cubeSize * hotArea.top}px`,
          left: `${cubeSize * hotArea.left}px`,
          height: `${cubeSize * hotArea.height}px`,
          width: `${cubeSize * hotArea.width}px`
        }"
        @click="handleHotAreaSelected(hotArea, index)"
        @mouseover="exitHotAreaSelectMode"
      >
        <!-- 右上角熱區刪除按鈕 -->
        <div
          v-if="selectedHotAreaIndex === index && hotArea.width && hotArea.height"
          class="btn-delete"
          @click="handleDeleteHotArea(index)"
        >
          <Icon icon="ep:circle-close-filled" />
        </div>
        <span v-if="hotArea.width">{{ `${hotArea.width}×${hotArea.height}` }}</span>
      </div>
    </table>
  </div>
</template>
<script lang="ts" setup>
import type { PropType } from 'vue'
import { Point, Rect, isContains, isOverlap, createRect } from './util'

// 魔方編輯器
// 有兩部分組成：
// 1. 魔方矩陣：位於底層，由方塊元件的二維表格，用於建立熱區
//    操作方法：
//    1.1 點選其中一個方塊就會進入熱區選擇模式
//    1.2 再次點選另外一個方塊時，結束熱區選擇模式
//    1.3 在兩個方塊中間的區域建立熱區
//    如果兩次點選的都是同一方塊，就只建立一個格子的熱區
// 2. 熱區：位於頂層，採用絕對定位，覆蓋在魔方矩陣上面。
defineOptions({ name: 'MagicCubeEditor' })

/**
 * 方塊
 * @property active 是否啟用
 */
type Cube = Point & { active: boolean }

// 定義屬性
const props = defineProps({
  // 熱區列表
  modelValue: { type: Array as PropType<any[]>, required: true },
  // 行數，預設 4 行
  rows: { type: Number, default: 4 },
  // 列數，預設 4 列
  cols: { type: Number, default: 4 },
  // 方塊大小，單位px，預設75px
  cubeSize: { type: Number, default: 75 }
})

// 魔方矩陣：所有的方塊
const cubes = ref<Cube[][]>([])
// 監聽行數、列數變化
watch(
  () => [props.rows, props.cols],
  () => {
    // 清空魔方
    cubes.value = []
    if (!props.rows || !props.cols) return

    // 初始化魔方
    for (let row = 0; row < props.rows; row++) {
      cubes.value[row] = []
      for (let col = 0; col < props.cols; col++) {
        cubes.value[row].push({ x: col, y: row, active: false })
      }
    }
  },
  { immediate: true }
)

// 熱區列表
const hotAreas = ref<Rect[]>([])
// 初始化熱區
watch(
  () => props.modelValue,
  () => (hotAreas.value = props.modelValue || []),
  { immediate: true }
)

// 熱區起始方塊
const hotAreaBeginCube = ref<Cube>()
// 是否開啟了熱區選擇模式
const isHotAreaSelectMode = () => !!hotAreaBeginCube.value
/**
 * 處理滑鼠點選方塊
 *
 * @param currentRow 目前行號
 * @param currentCol 目前列號
 */
const handleCubeClick = (currentRow: number, currentCol: number) => {
  const currentCube = cubes.value[currentRow][currentCol]
  // 情況1：進入熱區選擇模式
  if (!isHotAreaSelectMode()) {
    hotAreaBeginCube.value = currentCube
    hotAreaBeginCube.value.active = true
    return
  }

  // 情況2：結束熱區選擇模式
  hotAreas.value.push(createRect(hotAreaBeginCube.value!, currentCube))
  // 結束熱區選擇模式
  exitHotAreaSelectMode()
  // 建立後就選中熱區
  let hotAreaIndex = hotAreas.value.length - 1
  handleHotAreaSelected(hotAreas.value[hotAreaIndex], hotAreaIndex)
  // 傳送熱區變動通知
  emitUpdateModelValue()
}
/**
 * 處理滑鼠經過方塊
 *
 * @param currentRow 目前行號
 * @param currentCol 目前列號
 */
const handleCellHover = (currentRow: number, currentCol: number) => {
  // 目前沒有進入熱區選擇模式
  if (!isHotAreaSelectMode()) return

  // 目前已選的區域
  const currentSelectedArea = createRect(
    hotAreaBeginCube.value!,
    cubes.value[currentRow][currentCol]
  )
  // 熱區不允許重疊
  for (const hotArea of hotAreas.value) {
    // 檢查是否重疊
    if (isOverlap(hotArea, currentSelectedArea)) {
      // 結束熱區選擇模式
      exitHotAreaSelectMode()

      return
    }
  }

  // 啟用選中區域內部的方塊
  eachCube((_, __, cube) => {
    cube.active = isContains(currentSelectedArea, cube)
  })
}
/**
 * 處理熱區刪除
 *
 * @param index 熱區索引
 */
const handleDeleteHotArea = (index: number) => {
  hotAreas.value.splice(index, 1)
  // 結束熱區選擇模式
  exitHotAreaSelectMode()
  // 傳送熱區變動通知
  emitUpdateModelValue()
}

// 傳送模型更新
const emit = defineEmits(['update:modelValue', 'hotAreaSelected'])
// 傳送熱區變動通知
const emitUpdateModelValue = () => emit('update:modelValue', hotAreas)

// 熱區選中
const selectedHotAreaIndex = ref(0)
const handleHotAreaSelected = (hotArea: Rect, index: number) => {
  selectedHotAreaIndex.value = index
  emit('hotAreaSelected', hotArea, index)
}

/**
 * 結束熱區選擇模式
 */
function exitHotAreaSelectMode() {
  // 移除方塊啟用標記
  eachCube((_, __, cube) => {
    if (cube.active) {
      cube.active = false
    }
  })

  // 清除起點
  hotAreaBeginCube.value = undefined
}

/**
 * 迭代魔方矩陣
 * @param callback 回撥
 */
const eachCube = (callback: (x: number, y: number, cube: Cube) => void) => {
  for (let x = 0; x < cubes.value.length; x++) {
    for (let y = 0; y < cubes.value[x].length; y++) {
      callback(x, y, cubes.value[x][y])
    }
  }
}
</script>
<style lang="scss" scoped>
.cube-table {
  position: relative;
  border-collapse: collapse;
  border-spacing: 0;

  .cube {
    color: var(--el-text-color-secondary);
    text-align: center;
    cursor: pointer;
    border: 1px solid var(--el-border-color);
    box-sizing: border-box;

    &.active {
      background: var(--el-color-primary-light-9);
    }
  }

  .hot-area {
    position: absolute;
    display: flex;
    color: var(--el-color-primary);
    cursor: pointer;
    background: var(--el-color-primary-light-8);
    border: 1px solid var(--el-color-primary);
    border-collapse: collapse;
    border-spacing: 0;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;

    .btn-delete {
      position: absolute;
      top: -8px;
      right: -8px;
      z-index: 1;
      display: flex;
      width: 16px;
      height: 16px;
      background-color: #fff;
      border-radius: 50%;
      align-items: center;
      justify-content: center;
    }
  }
}
</style>
