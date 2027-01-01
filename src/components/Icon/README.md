# Icon 線上 / 離線圖示

`<Icon icon="..." />` 支援以下名稱：

- `svg-icon:xxx`：`src/assets/svgs` 下的本地 svg（始終離線）。
- `prefix:name`：Iconify 圖示，如 `ep:edit`、`mdi:home`；相容上游 `vi-` 字首（`vi-ep:edit` 等同 `ep:edit`）。

## 預設：線上

未配置 `VITE_USE_ONLINE_ICON`（或為 `false` 以外的值）時，行為與原來一致：

- `ep`、`fa`、`fa-solid` 三個圖示集已全量本地註冊（即 IconSelect 可選範圍）；
- 其它圖示集在執行時按需請求 Iconify API，內網環境可能缺圖示。

## 可選：離線

在構建使用的環境中設定 `VITE_USE_ONLINE_ICON=false`，構建時會生成離線圖示子集（`build/vite/offlineIcons.ts`）：

- 掃描 `src` 下以字面量出現的 `prefix:name`（含 `vi-` 字首、三元表示式的各分支），只收錄 `@iconify/json` 中實際存在的圖示集與圖示（含別名及其旋轉、翻轉變換）；
- `ep`、`fa`、`fa-solid` 仍為全量註冊，不重複打包；
- 子集在應用啟動時同步註冊，圖示首次渲染即可用，不發起網路請求。

原始碼中沒有字面量的圖示（如後台選單配置的圖示、執行時拼接的名稱）需透過 `VITE_OFFLINE_ICONS` 顯式宣告，逗號分隔：

```
VITE_USE_ONLINE_ICON=false
VITE_OFFLINE_ICONS=simple-icons:civicrm,simple-icons:erpnext,tabler:ai
```

`VITE_OFFLINE_ICONS` 會嚴格驗證格式、圖示集與圖示是否存在，任一項無效時構建（及 dev 啟動）直接報錯並列出無效項；線上模式下忽略該配置。

離線模式下仍未包含的圖示：渲染同尺寸的空白佔位，不請求 Iconify API；開發環境下每個名稱在控制檯提示一次。

注意：

- dev 下子集在啟動時生成，新增原始碼圖示或修改 `VITE_OFFLINE_ICONS` 後需重啟 dev；
- 只支援 `@iconify/json` 中的圖示集，自定義圖示請使用 `svg-icon:`。
