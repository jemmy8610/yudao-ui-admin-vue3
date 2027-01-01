import { SlateDescendant } from '@wangeditor-next/editor'

declare module 'slate' {
  interface CustomTypes {
    // 擴充套件 text
    Text: {
      text: string
      bold?: boolean
      italic?: boolean
      code?: boolean
      through?: boolean
      underline?: boolean
      sup?: boolean
      sub?: boolean
      color?: string
      bgColor?: string
      fontSize?: string
      fontFamily?: string
    }

    // 擴充套件 Element 的 type 屬性
    Element: {
      type: string
      children: SlateDescendant[]
    }
  }
}
