import { generateUUID } from '@/utils'
import { localeProps, makeRequiredRule } from '@/components/FormCreate/src/utils'

/**
 * iframe 元件規則
 */
export const useIframeRule = () => {
  const label = '網頁 iframe'
  const name = 'IframeComponent'

  return {
    icon: 'icon-link',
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
          type: 'input',
          field: 'url',
          title: 'URL 地址',
          value: '',
          info: '請輸入完整的 HTTP 或 HTTPS 地址'
        },
        {
          type: 'input',
          field: 'height',
          title: 'iframe 高度',
          value: '500px',
          info: '支援 px、%、vh 等單位'
        },
        {
          type: 'input',
          field: 'width',
          title: 'iframe 寬度',
          value: '100%',
          info: '支援 px、%、vw 等單位'
        },
        {
          type: 'select',
          field: 'loading',
          title: '載入方式',
          value: 'lazy',
          options: [
            { label: '懶載入', value: 'lazy' },
            { label: '立即載入', value: 'eager' }
          ]
        },
        {
          type: 'switch',
          field: 'allowfullscreen',
          title: '允許全屏',
          value: true
        },
        {
          type: 'input',
          field: 'sandbox',
          title: 'sandbox 屬性',
          value: '',
          info: '安全沙箱限制，如：allow-scripts allow-same-origin'
        }
      ])
    }
  }
}
