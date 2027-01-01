import { generateUUID } from '@/utils'
import { localeProps, makeRequiredRule } from '@/components/FormCreate/src/utils'

export const useUploadImgRule = () => {
  const label = '單圖上傳'
  const name = 'UploadImg'
  return {
    icon: 'icon-upload',
    label,
    name,
    rule() {
      return {
        type: name,
        field: generateUUID(),
        title: label,
        info: '',
        $required: false
      }
    },
    props(_, { t }) {
      return localeProps(t, name + '.props', [
        makeRequiredRule(),
        {
          type: 'switch',
          field: 'drag',
          title: '拖拽上傳',
          value: false
        },
        {
          type: 'select',
          field: 'fileType',
          title: '圖片型別限制',
          value: ['image/jpeg', 'image/png', 'image/gif'],
          options: [
            { label: 'image/apng', value: 'image/apng' },
            { label: 'image/bmp', value: 'image/bmp' },
            { label: 'image/gif', value: 'image/gif' },
            { label: 'image/jpeg', value: 'image/jpeg' },
            { label: 'image/pjpeg', value: 'image/pjpeg' },
            { label: 'image/svg+xml', value: 'image/svg+xml' },
            { label: 'image/tiff', value: 'image/tiff' },
            { label: 'image/webp', value: 'image/webp' },
            { label: 'image/x-icon', value: 'image/x-icon' }
          ],
          props: {
            multiple: true
          }
        },
        {
          type: 'inputNumber',
          field: 'fileSize',
          title: '大小限制(MB)',
          value: 5,
          props: { min: 0 }
        },
        {
          type: 'input',
          field: 'height',
          title: '元件高度',
          value: '150px'
        },
        {
          type: 'input',
          field: 'width',
          title: '元件寬度',
          value: '150px'
        },
        {
          type: 'input',
          field: 'borderradius',
          title: '元件邊框圓角',
          value: '8px'
        },
        {
          type: 'switch',
          field: 'disabled',
          title: '是否禁用',
          value: false
        },
        {
          type: 'switch',
          field: 'showBtnText',
          title: '是否顯示按鈕文字',
          value: true
        }
      ])
    }
  }
}
