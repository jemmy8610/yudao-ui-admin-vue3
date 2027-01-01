/*
 * @Descripttion: 影片json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:10:22
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:19:06
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetVideo = {
  code: 'widget-video',
  type: 'text',
  tabName: '文字欄',
  label: '影片',
  icon: 'iconshipin',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: 'video'
      },
      {
        type: 'el-input-text',
        label: '地址',
        name: 'videoAdress',
        required: false,
        // .m3u8 按 HLS 直播流播放（見 hlsPlayer.ts）；RTSP 需先由流媒體服務轉成 HLS 等瀏覽器可播放的地址
        placeholder: 'mp4、webm 或 HLS 直播 .m3u8 地址',
        value: 'https://www.w3school.com.cn//i/movie.ogg'
      },
      {
        type: 'el-switch',
        label: '迴圈播放',
        name: 'isLoop',
        required: false,
        placeholder: '',
        value: false
      },
      {
        type: 'el-switch',
        label: '自動播放(靜音)',
        name: 'autoplay',
        required: false,
        placeholder: '',
        value: false
      }
    ],
    // 資料
    data: [],
    // 座標
    position: [
      {
        type: 'el-input-number',
        label: '左邊距',
        name: 'left',
        required: false,
        placeholder: '',
        value: 0
      },
      {
        type: 'el-input-number',
        label: '上邊距',
        name: 'top',
        required: false,
        placeholder: '',
        value: 0
      },
      {
        type: 'el-input-number',
        label: '寬度',
        name: 'width',
        required: false,
        placeholder: '該容器在1920px大屏中的寬度',
        value: 300
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 200
      }
    ]
  }
} satisfies WidgetTool
