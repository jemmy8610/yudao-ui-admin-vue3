<template>
  <doc-alert title="Redis 快取" url="https://doc.iocoder.cn/redis-cache/" />
  <doc-alert title="本地快取" url="https://doc.iocoder.cn/local-cache/" />

  <el-scrollbar height="calc(100vh - 88px - 40px - 50px)">
    <el-row>
      <!-- 基本資訊 -->
      <el-col :span="24" class="card-box" shadow="hover">
        <el-card>
          <el-descriptions title="基本資訊" :column="6" border>
            <el-descriptions-item label="Redis版本 :">
              {{ cache?.info?.redis_version }}
            </el-descriptions-item>
            <el-descriptions-item label="執行模式 :">
              {{ cache?.info?.redis_mode == 'standalone' ? '單機' : '叢集' }}
            </el-descriptions-item>
            <el-descriptions-item label="埠 :">
              {{ cache?.info?.tcp_port }}
            </el-descriptions-item>
            <el-descriptions-item label="客戶端數 :">
              {{ cache?.info?.connected_clients }}
            </el-descriptions-item>
            <el-descriptions-item label="執行時間(天) :">
              {{ cache?.info?.uptime_in_days }}
            </el-descriptions-item>
            <el-descriptions-item label="使用記憶體 :">
              {{ cache?.info?.used_memory_human }}
            </el-descriptions-item>
            <el-descriptions-item label="使用CPU :">
              {{ cache?.info ? parseFloat(cache?.info?.used_cpu_user_children).toFixed(2) : '' }}
            </el-descriptions-item>
            <el-descriptions-item label="記憶體配置 :">
              {{ cache?.info?.maxmemory_human }}
            </el-descriptions-item>
            <el-descriptions-item label="AOF是否開啟 :">
              {{ cache?.info?.aof_enabled == '0' ? '否' : '是' }}
            </el-descriptions-item>
            <el-descriptions-item label="RDB是否成功 :">
              {{ cache?.info?.rdb_last_bgsave_status }}
            </el-descriptions-item>
            <el-descriptions-item label="Key數量 :">
              {{ cache?.dbSize }}
            </el-descriptions-item>
            <el-descriptions-item label="網路入口/出口 :">
              {{ cache?.info?.instantaneous_input_kbps }}kps/
              {{ cache?.info?.instantaneous_output_kbps }}kps
            </el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>
      <!-- 命令統計 -->
      <el-col :span="12" class="mt-3">
        <el-card :gutter="12" shadow="hover">
          <Echart :options="commandStatsRefChika" :height="420" />
        </el-card>
      </el-col>
      <!-- 記憶體使用量統計 -->
      <el-col :span="12" class="mt-3">
        <el-card class="ml-3" :gutter="12" shadow="hover">
          <Echart :options="usedmemoryEchartChika" :height="420" />
        </el-card>
      </el-col>
    </el-row>
  </el-scrollbar>
</template>
<script lang="ts" setup>
import * as RedisApi from '@/api/infra/redis'
import { RedisMonitorInfoVO } from '@/api/infra/redis/types'
import type { EChartsOption } from 'echarts'

const cache = ref<RedisMonitorInfoVO>()

// 基本資訊
const readRedisInfo = async () => {
  cache.value = await RedisApi.getCache()
}

// 記憶體使用情況
const usedmemoryEchartChika = reactive<EChartsOption>({
  title: {
    // 儀表盤標題。
    text: '記憶體使用情況',
    left: 'center',
    show: true, // 是否顯示標題,預設 true。
    textStyle: {
      color: 'yellow', // 文字的顏色,預設 #333。
      fontSize: 20 // 文字的字型大小,預設 15。
    }
  },
  toolbox: {
    show: false,
    feature: {
      restore: { show: true },
      saveAsImage: { show: true }
    }
  },
  series: [
    {
      name: '峰值',
      type: 'gauge',
      min: 0,
      max: 50,
      splitNumber: 10,
      //這是指標的顏色
      color: '#F5C74E',
      radius: '85%',
      center: ['50%', '50%'],
      startAngle: 225,
      endAngle: -45,
      axisLine: {
        // 座標軸線
        lineStyle: {
          // 屬性lineStyle控制線條樣式
          color: [
            [0.2, '#7FFF00'],
            [0.8, '#00FFFF'],
            [1, '#FF0000']
          ],
          //width: 6 外框的大小（環的寬度）
          width: 10
        }
      },
      axisTick: {
        // 座標軸小標記
        //裡面的線長是5（短線）
        length: 5, // 屬性length控制線長
        lineStyle: {
          // 屬性lineStyle控制線條樣式
          color: '#76D9D7'
        }
      },
      splitLine: {
        // 分隔線
        length: 20, // 屬性length控制線長
        lineStyle: {
          // 屬性lineStyle（詳見lineStyle）控制線條樣式
          color: '#76D9D7'
        }
      },
      axisLabel: {
        color: '#76D9D7',
        distance: 15,
        fontSize: 15
      },
      pointer: {
        // 指標的大小
        width: 7,
        show: true
      },
      detail: {
        fontWeight: 'normal',
        // 裡面文字下的數值大小（50）
        fontSize: 15,
        color: '#FFFFFF',
        valueAnimation: true
      },
      progress: {
        show: true
      }
    }
  ]
}) as EChartsOption

// 指令使用情況
const commandStatsRefChika = reactive<EChartsOption>({
  title: {
    text: '命令統計',
    left: 'center'
  },
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b} : {c} ({d}%)'
  },
  legend: {
    type: 'scroll',
    orient: 'vertical',
    right: 30,
    top: 10,
    bottom: 20,
    data: [] as any[],
    textStyle: {
      color: '#a1a1a1'
    }
  },
  series: [
    {
      name: '命令',
      type: 'pie',
      radius: [20, 120],
      center: ['40%', '60%'],
      data: [] as any[],
      roseType: 'radius',
      label: {
        show: true
      },
      emphasis: {
        label: {
          show: true
        },
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }
  ]
}) as EChartsOption

/** 載入資料 */
const getSummary = () => {
  // 初始化命令圖表
  initCommandStatsChart()
  usedMemoryInstance()
}

/** 命令使用情況 */
const initCommandStatsChart = async () => {
  const usedMemorySeries = usedmemoryEchartChika.series![0] as any
  usedMemorySeries.data = []
  // 發起請求
  try {
    const data = await RedisApi.getCache()
    cache.value = data
    // 處理資料
    const commandStats = [] as any[]
    const nameList = [] as string[]
    data.commandStats.forEach((row) => {
      commandStats.push({
        name: row.command,
        value: row.calls
      })
      nameList.push(row.command)
    })
    ;(commandStatsRefChika.legend as any).data = nameList
    ;(commandStatsRefChika.series![0] as any).data = commandStats
  } catch {}
}
const usedMemoryInstance = async () => {
  try {
    const data = await RedisApi.getCache()
    cache.value = data
    // 儀表盤詳情，用於顯示資料。
    const usedMemorySeries = usedmemoryEchartChika.series![0] as any
    usedMemorySeries.detail = {
      show: true, // 是否顯示詳情,預設 true。
      offsetCenter: [0, '50%'], // 相對於儀表盤中心的偏移位置，陣列第一項是水平方向的偏移，第二項是垂直方向的偏移。可以是絕對的數值，也可以是相對於儀表盤半徑的百分比。
      color: 'auto', // 文字的顏色,預設 auto。
      fontSize: 30, // 文字的字型大小,預設 15。
      formatter: cache.value!.info.used_memory_human // 格式化函式或者字串
    }

    usedMemorySeries.data[0] = {
      value: cache.value!.info.used_memory_human,
      name: '記憶體消耗'
    }
    console.log(cache.value!.info)
    ;(usedmemoryEchartChika as any).tooltip = {
      formatter: '{b} <br/>{a} : ' + cache.value!.info.used_memory_human
    }
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  // 讀取 redis 資訊
  readRedisInfo()
  // 載入資料
  getSummary()
})
</script>
