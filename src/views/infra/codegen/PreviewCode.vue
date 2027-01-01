<template>
  <Dialog
    v-model="dialogVisible"
    align-center
    class="app-infra-codegen-preview-container"
    title="程式碼預覽"
    width="80%"
  >
    <div class="flex">
      <!-- 程式碼目錄樹 -->
      <el-card
        v-loading="loading"
        :gutter="12"
        class="w-1/3"
        element-loading-text="生成檔案目錄中..."
        shadow="hover"
      >
        <el-scrollbar height="100%">
          <el-tree
            ref="treeRef"
            :data="preview.fileTree"
            :expand-on-click-node="false"
            default-expand-all
            highlight-current
            node-key="id"
            @node-click="handleNodeClick"
          />
        </el-scrollbar>
      </el-card>
      <!-- 程式碼 -->
      <el-card
        v-loading="loading"
        :gutter="12"
        class="ml-3 w-2/3"
        element-loading-text="載入程式碼中..."
        shadow="hover"
      >
        <el-tabs v-model="preview.activeName">
          <el-tab-pane
            v-for="item in previewCodegen"
            :key="item.filePath"
            :label="item.filePath.substring(item.filePath.lastIndexOf('/') + 1)"
            :name="item.filePath"
          >
            <el-button class="float-right" type="primary" @click="copy(item.code)">
              {{ t('common.copy') }}
            </el-button>
            <el-scrollbar height="600px">
              <pre><code v-dompurify-html="highlightedCode(item)" class="hljs"></code></pre>
            </el-scrollbar>
          </el-tab-pane>
        </el-tabs>
      </el-card>
    </div>
  </Dialog>
</template>
<script lang="ts" setup>
import { useClipboard } from '@vueuse/core'
import { handleTree2 } from '@/utils/tree'
import * as CodegenApi from '@/api/infra/codegen'

import hljs from 'highlight.js/lib/core' // 按需匯入程式碼高亮核心，避免引入全量語言包
import 'highlight.js/styles/github.css' // 匯入程式碼高亮樣式
import java from 'highlight.js/lib/languages/java'
import xml from 'highlight.js/lib/languages/xml'
import javascript from 'highlight.js/lib/languages/javascript'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'

hljs.registerLanguage('java', java)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('html', xml)
hljs.registerLanguage('vue', xml)
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('typescript', typescript)

defineOptions({ name: 'InfraCodegenPreviewCode' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const loading = ref(false) // 載入中的狀態
const preview = reactive({
  fileTree: [], // 檔案樹
  activeName: '' // 啟用的檔名
})
const previewCodegen = ref<CodegenApi.CodegenPreviewVO[]>()

/** 點選檔案 */
const handleNodeClick = async (data, node) => {
  if (node && !node.isLeaf) {
    return false
  }
  preview.activeName = data.id
}

/** 生成 files 目錄 **/
interface filesType {
  id: string
  label: string
  parentId: string
}

/** 開啟彈窗 */
const open = async (id: number) => {
  dialogVisible.value = true
  try {
    loading.value = true
    // 生成程式碼
    const data = await CodegenApi.previewCodegen(id)
    previewCodegen.value = data
    // 處理檔案
    let file = handleFiles(data)
    preview.fileTree = handleTree2(file, 'id', 'parentId', 'children', '/')
    // 點選首個檔案
    preview.activeName = data[0].filePath
  } finally {
    loading.value = false
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 處理檔案 */
const handleFiles = (datas: CodegenApi.CodegenPreviewVO[]) => {
  let exists = {} // key：file 的 id；value：true
  let files: filesType[] = []
  // 遍歷每個元素
  for (const data of datas) {
    let paths = data.filePath.split('/')
    let fullPath = '' // 從頭開始的路徑，用於生成 id
    // 特殊處理 java 檔案
    if (paths[paths.length - 1].indexOf('.java') >= 0) {
      let newPaths: string[] = []
      for (let i = 0; i < paths.length; i++) {
        let path = paths[i]
        if (path !== 'java') {
          newPaths.push(path)
          continue
        }
        newPaths.push(path)
        // 特殊處理中間的 package，進行合併
        let tmp = ''
        while (i < paths.length) {
          path = paths[i + 1]
          if (
            path === 'controller' ||
            path === 'convert' ||
            path === 'dal' ||
            path === 'enums' ||
            path === 'service' ||
            path === 'vo' || // 下面三個，主要是兜底。可能考慮到有人改了包結構
            path === 'mysql' ||
            path === 'dataobject'
          ) {
            break
          }
          tmp = tmp ? tmp + '.' + path : path
          i++
        }
        if (tmp) {
          newPaths.push(tmp)
        }
      }
      paths = newPaths
    }
    // 遍歷每個 path， 拼接成樹
    for (let i = 0; i < paths.length; i++) {
      // 已經新增到 files 中，則跳過
      let oldFullPath = fullPath
      // 下面的 replaceAll 的原因，是因為上面包處理了，導致和 tabs 不匹配，所以 replaceAll 下
      fullPath = fullPath.length === 0 ? paths[i] : fullPath.replaceAll('.', '/') + '/' + paths[i]
      if (exists[fullPath]) {
        continue
      }
      // 新增到 files 中
      exists[fullPath] = true
      files.push({
        id: fullPath,
        label: paths[i],
        parentId: oldFullPath || '/' // "/" 為根節點
      })
    }
  }
  return files
}

/** 複製 **/
const copy = async (text: string) => {
  const { copy, copied, isSupported } = useClipboard({ legacy: true, source: text })
  if (!isSupported) {
    message.error(t('common.copyError'))
    return
  }
  await copy()
  if (unref(copied)) {
    message.success(t('common.copySuccess'))
  }
}

/**
 * 程式碼高亮
 */
const highlightedCode = (item) => {
  const language = item.filePath.substring(item.filePath.lastIndexOf('.') + 1)
  const result = hljs.getLanguage(language)
    ? hljs.highlight(item.code || '', { language, ignoreIllegals: true })
    : hljs.highlightAuto(item.code || '')
  return result.value || '&nbsp;'
}
</script>
<style lang="scss">
.app-infra-codegen-preview-container {
  display: flex;
  height: 80%;
  flex-direction: column;

  > .el-dialog__header {
    border: none;

    > div {
      padding-left: 0 !important;
    }
  }

  > .el-dialog__body {
    padding: 0 !important;
    overflow: hidden;
    flex: 1;

    > div {
      height: 100%;
      overflow: hidden;

      > div.flex {
        height: 100%;
        overflow: hidden;
        box-sizing: border-box;

        > .el-card {
          .el-card__body {
            padding: 5px !important;

            .el-tabs.el-tabs--top {
              display: flex;
              height: 100%;
              overflow: hidden;
              flex-direction: column;

              .el-tabs__content {
                flex: 1;

                .el-tab-pane {
                  position: relative;
                  height: 100%;

                  > .el-button {
                    position: absolute;
                    top: 10px;
                    right: 10px;
                    z-index: 1;
                  }

                  .el-scrollbar {
                    width: 100% !important;
                    height: 100% !important;

                    .el-scrollbar__wrap {
                      height: 100% !important;
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  .el-scrollbar .el-scrollbar__wrap .el-scrollbar__view {
    display: inline-block;
    white-space: nowrap;
  }
}
</style>
