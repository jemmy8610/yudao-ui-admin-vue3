// 必填項：提示文案在驗證時按目前語言取值，不重新整理頁面切換語言後同樣生效
export const required = {
  required: true,
  message: () => useI18n().t('common.required')
}
