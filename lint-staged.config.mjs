export default {
  'src/**/*.{js,ts,tsx,vue}': [
    'eslint --fix --cache --cache-location node_modules/.cache/eslint/',
    'prettier --write --log-level warn --cache --cache-location node_modules/.cache/prettier/.prettier-cache'
  ],
  'src/**/*.{css,less,scss,postcss,vue}': [
    'stylelint --fix --cache --cache-location node_modules/.cache/stylelint/'
  ],
  'src/**/*.{json,html,md}': [
    'prettier --write --log-level warn --cache --cache-location node_modules/.cache/prettier/.prettier-cache'
  ],
  // 根目錄配置、build/、types/ 只做格式化，與 lint:format 範圍一致（不擴大 ESLint、Stylelint 範圍）。
  // 不含 / 的模式按檔名匹配任意層級，這裡只列出根目錄現有的配置檔名，避免匹配到 src 下的檔案而與上方規則重複執行
  '{eslint,lint-staged,prettier,stylelint,uno,vite}.config.{js,mjs,ts}': [
    'prettier --write --log-level warn --cache --cache-location node_modules/.cache/prettier/.prettier-cache'
  ],
  '{build/**/*.{js,ts},types/**/*.ts}': [
    'prettier --write --log-level warn --cache --cache-location node_modules/.cache/prettier/.prettier-cache'
  ]
}
