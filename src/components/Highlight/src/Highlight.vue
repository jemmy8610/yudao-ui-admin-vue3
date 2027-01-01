<script lang="tsx">
import { defineComponent, getCurrentInstance, PropType, h, VNode } from 'vue'

export default defineComponent({
  name: 'Highlight',
  props: {
    tag: { type: String, default: 'span' },
    keys: {
      type: Array as PropType<string[]>,
      default: () => []
    },
    color: { type: String, default: 'var(--el-color-primary)' }
  },
  emits: ['click'],
  setup(props, { emit, slots }) {
    const instance = getCurrentInstance()

    // 呼叫方是否監聽了 click：click 為宣告的 emit，監聽器不在 $attrs 中，從元件 vnode 原始 props 讀取
    const hasClickListener = () => {
      const vnodeProps = instance?.vnode.props
      return !!(vnodeProps?.onClick || vnodeProps?.onClickOnce)
    }

    // 每次命中單獨建立節點，同一關鍵詞多次出現不復用同一 VNode；
    // 有 click 監聽時，關鍵詞同時可鍵盤聚焦並以 Enter / 空格觸發；無監聽時不產生無效的 Tab 停靠點
    const renderKey = (key: string) => {
      const keyboardProps = hasClickListener()
        ? {
            role: 'button',
            tabindex: 0,
            onKeydown: (event: KeyboardEvent) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                emit('click', key)
              }
            }
          }
        : {}
      return h(
        'span',
        {
          ...keyboardProps,
          onClick: () => {
            emit('click', key)
          },
          style: {
            color: props.color,
            cursor: 'pointer'
          }
        },
        key
      )
    }

    // 按字面量切分文字（參考 IAgree）：關鍵詞不作為正則，正文中的數字、{{0}} 不會誤判為命中；
    // 每次取目前位置之後最早命中的關鍵詞，同一位置按 keys 順序優先；跳過空關鍵詞
    const parseText = (text: string) => {
      const nodes: Array<string | VNode> = []
      let index = 0
      while (index < text.length) {
        let matchIndex = -1
        let matchKey = ''
        for (const key of props.keys) {
          if (!key) continue
          const position = text.indexOf(key, index)
          if (position !== -1 && (matchIndex === -1 || position < matchIndex)) {
            matchIndex = position
            matchKey = key
          }
        }
        if (matchIndex === -1) break
        if (matchIndex > index) {
          nodes.push(text.slice(index, matchIndex))
        }
        nodes.push(renderKey(matchKey))
        index = matchIndex + matchKey.length
      }
      if (index < text.length) {
        nodes.push(text.slice(index))
      }
      return nodes
    }

    const renderText = () => {
      if (!slots?.default) return null
      const node = slots?.default()[0].children

      // 非文字內容原樣渲染
      if (!node || typeof node !== 'string') {
        return slots?.default()[0]
      }

      return h(props.tag, parseText(node))
    }

    return () => renderText()
  }
})
</script>
