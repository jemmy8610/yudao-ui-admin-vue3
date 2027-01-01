/**
 * 資料字典工具類
 */
import { useDictStoreWithOut } from '@/store/modules/dict'
import { ElementPlusInfoType } from '@/types/elementPlus'

const dictStore = useDictStoreWithOut()

/**
 * 取得 dictType 對應的資料字典陣列
 *
 * @param dictType 資料型別
 * @returns {*|Array} 資料字典陣列
 */
export interface DictDataType {
  dictType: string
  label: string
  value: string | number | boolean
  colorType: ElementPlusInfoType | ''
  cssClass: string
}

export interface NumberDictDataType extends DictDataType {
  value: number
}

export interface StringDictDataType extends DictDataType {
  value: string
}

export interface BooleanDictDataType extends DictDataType {
  value: boolean
}

export const getDictOptions = (dictType: string) => {
  return dictStore.getDictByType(dictType) || []
}

export const getIntDictOptions = (dictType: string): NumberDictDataType[] => {
  // 獲得通用的 DictDataType 列表
  const dictOptions: DictDataType[] = getDictOptions(dictType)
  // 轉換成 number 型別的 NumberDictDataType 型別
  // why 需要特殊轉換：避免 IDEA 在 v-for="dict in getIntDictOptions(...)" 時，el-option 的 key 會告警
  const dictOption: NumberDictDataType[] = []
  dictOptions.forEach((dict: DictDataType) => {
    dictOption.push({
      ...dict,
      value: parseInt(dict.value + '')
    })
  })
  return dictOption
}

export const getStrDictOptions = (dictType: string) => {
  // 獲得通用的 DictDataType 列表
  const dictOptions: DictDataType[] = getDictOptions(dictType)
  // 轉換成 string 型別的 StringDictDataType 型別
  // why 需要特殊轉換：避免 IDEA 在 v-for="dict in getStrDictOptions(...)" 時，el-option 的 key 會告警
  const dictOption: StringDictDataType[] = []
  dictOptions.forEach((dict: DictDataType) => {
    dictOption.push({
      ...dict,
      value: dict.value + ''
    })
  })
  return dictOption
}

export const getStringDictOptions = getStrDictOptions

export const getBoolDictOptions = (dictType: string): BooleanDictDataType[] => {
  const dictOption: BooleanDictDataType[] = []
  const dictOptions: DictDataType[] = getDictOptions(dictType)
  dictOptions.forEach((dict: DictDataType) => {
    dictOption.push({
      ...dict,
      value: dict.value + '' === 'true'
    })
  })
  return dictOption
}

/**
 * 取得指定字典型別的指定值對應的字典物件
 * @param dictType 字典型別
 * @param value 字典值
 * @return DictDataType 字典物件
 */
export const getDictObj = (dictType: string, value: any): DictDataType | undefined => {
  const dictOptions: DictDataType[] = getDictOptions(dictType)
  for (const dict of dictOptions) {
    if (dict.value === value + '') {
      return dict
    }
  }
}

/**
 * 獲得字典資料的文字展示
 *
 * @param dictType 字典型別
 * @param value 字典資料的值
 * @return 字典名稱
 */
export const getDictLabel = (dictType: string, value: any): string => {
  const dictOptions: DictDataType[] = getDictOptions(dictType)
  const dictLabel = ref('')
  dictOptions.forEach((dict: DictDataType) => {
    if (dict.value === value + '') {
      dictLabel.value = dict.label
    }
  })
  return dictLabel.value
}

export enum DICT_TYPE {
  OA_REIMBURSE_STATUS = 'oa_reimburse_status',
  OA_PAY_STATUS = 'oa_pay_status',
  OA_TRANSPORT_TYPE = 'oa_transport_type',
  OA_EXPENSE_TYPE = 'oa_expense_type',
  OA_APPLY_URGENCY = 'oa_apply_urgency',
  OA_REIMBURSEMENT_PAYMENT_METHOD = 'oa_reimbursement_payment_method',
  OA_OVERTIME_TYPE = 'oa_overtime_type',
  OA_LEAVE_TYPE = 'oa_leave_type',
  OA_VEHICLE_STATUS = 'oa_vehicle_status',
  OA_FILE_CATEGORY = 'oa_file_category',
  OA_FILE_PERMISSION_LEVEL = 'oa_file_permission_level',
  OA_FILE_SUBJECT_TYPE = 'oa_file_subject_type',
  OA_VEHICLE_RETURN_STATUS = 'oa_vehicle_return_status',
  OA_MEETING_ROOM_TYPE = 'oa_meeting_room_type',
  OA_SUPPLY_CATEGORY = 'oa_supply_category', // 辦公用品分類
  OA_SUPPLY_MANAGE_TYPE = 'oa_supply_manage_type', // 辦公用品管理型別
  OA_SUPPLY_USE_TYPE = 'oa_supply_use_type', // 辦公用品使用型別
  OA_SUPPLY_PICKUP_METHOD = 'oa_supply_pickup_method', // 辦公用品領取方式
  OA_SUPPLY_ITEM_STATUS = 'oa_supply_item_status', // 辦公用品明細狀態
  OA_MEETING_ROOM_STATUS = 'oa_meeting_room_status',
  OA_MEETING_ROOM_EQUIPMENT = 'oa_meeting_room_equipment',
  OA_MEETING_ROOM_BOOKING_SCOPE = 'oa_meeting_room_booking_scope',
  OA_MEETING_ROOM_REMINDER_TYPE = 'oa_meeting_room_reminder_type',
  OA_MEETING_ROOM_USE_STATUS = 'oa_meeting_room_use_status',
  OA_VEHICLE_CATEGORY = 'oa_vehicle_category',
  OA_SEAL_TYPE = 'oa_seal_type',
  OA_SEAL_CATEGORY = 'oa_seal_category',
  OA_SEAL_STATUS = 'oa_seal_status',
  OA_SEAL_APPLY_TYPE = 'oa_seal_apply_type',
  OA_SEAL_USE_MODE = 'oa_seal_use_mode',
  OA_SEAL_USE_STATUS = 'oa_seal_use_status',
  USER_TYPE = 'user_type',
  COMMON_STATUS = 'common_status',
  TERMINAL = 'terminal', // 終端
  DATE_INTERVAL = 'date_interval', // 資料間隔

  // ========== SYSTEM 模組 ==========
  SYSTEM_USER_SEX = 'system_user_sex',
  SYSTEM_MENU_TYPE = 'system_menu_type',
  SYSTEM_ROLE_TYPE = 'system_role_type',
  SYSTEM_DATA_SCOPE = 'system_data_scope',
  SYSTEM_NOTICE_TYPE = 'system_notice_type',
  SYSTEM_LOGIN_TYPE = 'system_login_type',
  SYSTEM_LOGIN_RESULT = 'system_login_result',
  SYSTEM_SMS_CHANNEL_CODE = 'system_sms_channel_code',
  SYSTEM_SMS_TEMPLATE_TYPE = 'system_sms_template_type',
  SYSTEM_SMS_SEND_STATUS = 'system_sms_send_status',
  SYSTEM_SMS_RECEIVE_STATUS = 'system_sms_receive_status',
  SYSTEM_OAUTH2_GRANT_TYPE = 'system_oauth2_grant_type',
  SYSTEM_MAIL_SEND_STATUS = 'system_mail_send_status',
  SYSTEM_NOTIFY_TEMPLATE_TYPE = 'system_notify_template_type',
  SYSTEM_SOCIAL_TYPE = 'system_social_type',

  // ========== INFRA 模組 ==========
  INFRA_BOOLEAN_STRING = 'infra_boolean_string',
  INFRA_JOB_STATUS = 'infra_job_status',
  INFRA_JOB_LOG_STATUS = 'infra_job_log_status',
  INFRA_API_ERROR_LOG_PROCESS_STATUS = 'infra_api_error_log_process_status',
  INFRA_CONFIG_TYPE = 'infra_config_type',
  INFRA_CODEGEN_TEMPLATE_TYPE = 'infra_codegen_template_type',
  INFRA_CODEGEN_FRONT_TYPE = 'infra_codegen_front_type',
  INFRA_CODEGEN_SCENE = 'infra_codegen_scene',
  INFRA_FILE_STORAGE = 'infra_file_storage',
  INFRA_OPERATE_TYPE = 'infra_operate_type',

  // ========== BPM 模組 ==========
  BPM_MODEL_TYPE = 'bpm_model_type',
  BPM_MODEL_FORM_TYPE = 'bpm_model_form_type',
  BPM_TASK_CANDIDATE_STRATEGY = 'bpm_task_candidate_strategy',
  BPM_PROCESS_INSTANCE_STATUS = 'bpm_process_instance_status',
  BPM_TASK_STATUS = 'bpm_task_status',
  BPM_COMMENT_TYPE = 'bpm_comment_type',
  BPM_OA_LEAVE_TYPE = 'bpm_oa_leave_type',
  BPM_PROCESS_LISTENER_TYPE = 'bpm_process_listener_type',
  BPM_PROCESS_LISTENER_VALUE_TYPE = 'bpm_process_listener_value_type',

  // ========== PAY 模組 ==========
  PAY_CHANNEL_CODE = 'pay_channel_code', // 支付渠道編碼型別
  PAY_ORDER_STATUS = 'pay_order_status', // 商戶支付訂單狀態
  PAY_REFUND_STATUS = 'pay_refund_status', // 退款訂單狀態
  PAY_NOTIFY_STATUS = 'pay_notify_status', // 商戶支付回撥狀態
  PAY_NOTIFY_TYPE = 'pay_notify_type', // 商戶支付回撥狀態
  PAY_TRANSFER_TYPE = 'pay_transfer_type', // 轉賬訂單型別
  PAY_TRANSFER_STATUS = 'pay_transfer_status', // 轉賬訂單狀態

  // ========== MP 模組 ==========
  MP_AUTO_REPLY_REQUEST_MATCH = 'mp_auto_reply_request_match', // 自動回覆請求匹配型別
  MP_MESSAGE_TYPE = 'mp_message_type', // 訊息型別

  // ========== Member 會員模組 ==========
  MEMBER_POINT_BIZ_TYPE = 'member_point_biz_type', // 積分的業務型別
  MEMBER_EXPERIENCE_BIZ_TYPE = 'member_experience_biz_type', // 會員經驗業務型別

  // ========== MALL - 商品模組 ==========
  PRODUCT_SPU_STATUS = 'product_spu_status', //商品狀態

  // ========== MALL - 交易模組 ==========
  EXPRESS_CHARGE_MODE = 'trade_delivery_express_charge_mode', //快遞的計費方式
  TRADE_AFTER_SALE_STATUS = 'trade_after_sale_status', // 售後 - 狀態
  TRADE_AFTER_SALE_WAY = 'trade_after_sale_way', // 售後 - 方式
  TRADE_AFTER_SALE_TYPE = 'trade_after_sale_type', // 售後 - 型別
  TRADE_ORDER_TYPE = 'trade_order_type', // 訂單 - 型別
  TRADE_ORDER_STATUS = 'trade_order_status', // 訂單 - 狀態
  TRADE_ORDER_ITEM_AFTER_SALE_STATUS = 'trade_order_item_after_sale_status', // 訂單項 - 售後狀態
  TRADE_DELIVERY_TYPE = 'trade_delivery_type', // 配送方式
  BROKERAGE_ENABLED_CONDITION = 'brokerage_enabled_condition', // 分傭模式
  BROKERAGE_BIND_MODE = 'brokerage_bind_mode', // 分銷關係繫結模式
  BROKERAGE_BANK_NAME = 'brokerage_bank_name', // 佣金提現銀行
  BROKERAGE_WITHDRAW_TYPE = 'brokerage_withdraw_type', // 佣金提現型別
  BROKERAGE_RECORD_BIZ_TYPE = 'brokerage_record_biz_type', // 佣金業務型別
  BROKERAGE_RECORD_STATUS = 'brokerage_record_status', // 佣金狀態
  BROKERAGE_WITHDRAW_STATUS = 'brokerage_withdraw_status', // 佣金提現狀態

  // ========== MALL - 營銷模組 ==========
  PROMOTION_DISCOUNT_TYPE = 'promotion_discount_type', // 優惠型別
  PROMOTION_PRODUCT_SCOPE = 'promotion_product_scope', // 營銷的商品範圍
  PROMOTION_COUPON_TEMPLATE_VALIDITY_TYPE = 'promotion_coupon_template_validity_type', // 優惠劵範本的有限期型別
  PROMOTION_COUPON_STATUS = 'promotion_coupon_status', // 優惠劵的狀態
  PROMOTION_COUPON_TAKE_TYPE = 'promotion_coupon_take_type', // 優惠劵的領取方式
  PROMOTION_CONDITION_TYPE = 'promotion_condition_type', // 營銷的條件型別列舉
  PROMOTION_BARGAIN_RECORD_STATUS = 'promotion_bargain_record_status', // 砍價記錄的狀態
  PROMOTION_COMBINATION_RECORD_STATUS = 'promotion_combination_record_status', // 拼團記錄的狀態
  PROMOTION_BANNER_POSITION = 'promotion_banner_position', // banner 定位

  // ========== CRM - 客戶管理模組 ==========
  CRM_AUDIT_STATUS = 'crm_audit_status', // CRM 審批狀態
  CRM_BIZ_TYPE = 'crm_biz_type', // CRM 業務型別
  CRM_BUSINESS_END_STATUS_TYPE = 'crm_business_end_status_type', // CRM 商機結束狀態型別
  CRM_RECEIVABLE_RETURN_TYPE = 'crm_receivable_return_type', // CRM 回款的還款方式
  CRM_CUSTOMER_INDUSTRY = 'crm_customer_industry', // CRM 客戶所屬行業
  CRM_CUSTOMER_LEVEL = 'crm_customer_level', // CRM 客戶層級
  CRM_CUSTOMER_SOURCE = 'crm_customer_source', // CRM 客戶來源
  CRM_PRODUCT_STATUS = 'crm_product_status', // CRM 商品狀態
  CRM_PERMISSION_LEVEL = 'crm_permission_level', // CRM 資料許可權的層級
  CRM_PRODUCT_UNIT = 'crm_product_unit', // CRM 產品單位
  CRM_FOLLOW_UP_TYPE = 'crm_follow_up_type', // CRM 跟進方式

  // ========== PMS - 專案管理模組 ==========
  PMS_PROJECT_TYPE = 'pms_project_type', // PMS 專案型別
  PMS_PROJECT_STATUS = 'pms_project_status', // PMS 專案狀態
  PMS_PROJECT_LEVEL = 'pms_project_level', // PMS 專案優先順序
  PMS_PROJECT_GROUP_TYPE = 'pms_project_group_type', // PMS 專案分組型別
  PMS_PROJECT_SCENE_TYPE = 'pms_project_scene_type', // PMS 專案列表場景
  PMS_PROJECT_SORT_TYPE = 'pms_project_sort_type', // PMS 專案排序型別
  PMS_PROJECT_MEMBER_LEVEL = 'pms_project_member_level', // PMS 專案成員許可權層級
  PMS_ITERATION_STATUS = 'pms_iteration_status', // PMS 迭代狀態
  PMS_WORK_ITEM_TYPE = 'pms_work_item_type', // PMS 工作項型別
  PMS_WORK_ITEM_STATUS_TYPE = 'pms_work_item_status_type', // PMS 工作項語義狀態
  PMS_WORK_ITEM_LIFECYCLE_STATUS = 'pms_work_item_lifecycle_status', // PMS 工作項生命週期狀態
  PMS_WORK_ITEM_PRIORITY = 'pms_work_item_priority', // PMS 工作項優先順序
  PMS_WORK_ITEM_DEFECT_TYPE = 'pms_work_item_defect_type', // PMS 工作項缺陷型別
  PMS_KNOWLEDGE_OBJECT_TYPE = 'pms_knowledge_object_type', // PMS 知識物件型別
  PMS_KNOWLEDGE_DOCUMENT_TYPE = 'pms_knowledge_document_type', // PMS 知識文件型別
  PMS_KNOWLEDGE_DOCUMENT_STATUS = 'pms_knowledge_document_status', // PMS 知識文件狀態
  PMS_KNOWLEDGE_CONTENT_LEVEL = 'pms_knowledge_content_level', // PMS 知識內容協作等級
  PMS_KNOWLEDGE_GROUP_TYPE = 'pms_knowledge_group_type', // PMS 知識庫分組型別
  PMS_KNOWLEDGE_LIBRARY_MEMBER_LEVEL = 'pms_knowledge_library_member_level', // PMS 知識庫成員等級

  // ========== OA - 辦公自動化模組 ==========
  OA_PRIORITY = 'oa_priority', // OA 優先順序
  OA_SCHEDULE_TYPE = 'oa_schedule_type', // OA 日程型別
  OA_PLAN_TYPE = 'oa_plan_type', // OA 計劃型別
  OA_PLAN_STATUS = 'oa_plan_status', // OA 計劃狀態
  OA_WORK_REPORT_TYPE = 'oa_work_report_type', // OA 工作彙報型別
  OA_WORK_REPORT_STATUS = 'oa_work_report_status', // OA 工作彙報狀態
  OA_NOTE_TYPE = 'oa_note_type', // OA 筆記型別
  OA_DISCUSSION_TYPE = 'oa_discussion_type', // OA 討論型別
  OA_TASK_TYPE = 'oa_task_type', // OA 任務型別
  OA_TASK_STATUS = 'oa_task_status', // OA 任務狀態
  OA_ANNOUNCEMENT_TYPE = 'oa_announcement_type', // OA 公告型別
  OA_ATTENDANCE_TYPE = 'oa_attendance_type', // OA 考勤型別
  OA_ATTENDANCE_STATUS = 'oa_attendance_status', // OA 考勤狀態

  // ========== FMS - 財務管理模組 ==========
  FMS_ACCOUNT_USER_LEVEL = 'fms_account_user_level', // FMS 賬套使用者許可權層級
  FMS_SUBJECT_CATEGORY = 'fms_subject_category', // FMS 科目類別
  FMS_DEBIT_CREDIT_DIRECTION = 'fms_debit_credit_direction', // FMS 借貸方向
  FMS_FINANCE_INDICATOR_TYPE = 'fms_finance_indicator_type', // FMS 財務指標取數報表型別
  FMS_SUBJECT_TYPE = 'fms_subject_type', // FMS 科目型別
  FMS_AUXILIARY_TYPE = 'fms_auxiliary_type', // FMS 輔助核算類別
  FMS_VOUCHER_STATUS = 'fms_voucher_status', // FMS 憑證狀態
  FMS_VOUCHER_TIDY_TYPE = 'fms_voucher_tidy_type', // FMS 憑證整理方式
  FMS_FORMULA_RULE = 'fms_formula_rule', // FMS 報表公式取數規則
  FMS_REPORT_TYPE = 'fms_report_type', // FMS 財務報表型別
  FMS_REPORT_PERIOD_TYPE = 'fms_report_period_type', // FMS 財務報表期間型別
  FMS_LEDGER_BALANCE_MODE = 'fms_ledger_balance_mode', // FMS 賬簿餘額方向模式
  FMS_ACCOUNTING_STANDARD = 'fms_accounting_standard', // FMS 會計制度
  FMS_CLOSING_TYPE = 'fms_closing_type', // FMS 結賬方案型別
  FMS_CLOSING_TIME_TYPE = 'fms_closing_time_type', // FMS 結賬取數期間
  FMS_CLOSING_VOUCHER_TYPE = 'fms_closing_voucher_type', // FMS 結賬憑證型別
  FMS_CLOSING_TEMPLATE_CATEGORY = 'fms_closing_template_category', // FMS 結賬範本分類

  // ========== HRM - 人力資源模組 ==========
  HRM_EMPLOYEE_ENTRY_STATUS = 'hrm_employee_entry_status', // HRM 員工入職狀態
  HRM_EMPLOYEE_STATUS = 'hrm_employee_status', // HRM 員工狀態
  HRM_EMPLOYEE_TYPE = 'hrm_employee_type', // HRM 聘用形式
  HRM_EMPLOYEE_EDUCATION = 'hrm_employee_education', // HRM 員工學歷
  HRM_RECRUIT_POST_STATUS = 'hrm_recruit_post_status', // HRM 招聘職位狀態
  HRM_RECRUIT_JOB_NATURE = 'hrm_recruit_job_nature', // HRM 招聘工作性質
  HRM_RECRUIT_WORK_TIME = 'hrm_recruit_work_time', // HRM 招聘工作經驗
  HRM_RECRUIT_POST_EDUCATION = 'hrm_recruit_post_education', // HRM 招聘職位學歷要求
  HRM_RECRUIT_SALARY_UNIT = 'hrm_recruit_salary_unit', // HRM 招聘薪資單位
  HRM_RECRUIT_EMERGENCY_LEVEL = 'hrm_recruit_emergency_level', // HRM 招聘緊急程度
  HRM_RECRUIT_CANDIDATE_STATUS = 'hrm_recruit_candidate_status', // HRM 招聘候選人狀態
  HRM_RECRUIT_CANDIDATE_EDUCATION = 'hrm_recruit_candidate_education', // HRM 招聘候選人學歷
  HRM_RECRUIT_INTERVIEW_TYPE = 'hrm_recruit_interview_type', // HRM 招聘面試方式
  HRM_RECRUIT_INTERVIEW_RESULT = 'hrm_recruit_interview_result', // HRM 招聘面試結果
  HRM_ATTENDANCE_CLOCK_TYPE = 'hrm_attendance_clock_type', // HRM 打卡型別
  HRM_ATTENDANCE_CLOCK_SOURCE = 'hrm_attendance_clock_source', // HRM 打卡來源
  HRM_ATTENDANCE_CLOCK_STATUS = 'hrm_attendance_clock_status', // HRM 打卡狀態
  HRM_ATTENDANCE_HOLIDAY_TYPE = 'hrm_attendance_holiday_type', // HRM 考勤節假日型別
  HRM_ATTENDANCE_LEAVE_TYPE = 'hrm_attendance_leave_type', // HRM 請假型別
  HRM_ATTENDANCE_YES_NO = 'hrm_attendance_yes_no', // HRM 考勤是否
  HRM_ATTENDANCE_LATE_EARLY_DEDUCT_METHOD = 'hrm_attendance_late_early_deduct_method', // HRM 遲到早退扣款方式
  HRM_ATTENDANCE_ABSENTEEISM_DEDUCT_METHOD = 'hrm_attendance_absenteeism_deduct_method', // HRM 曠工扣款方式
  HRM_ATTENDANCE_MISSCARD_DEDUCT_METHOD = 'hrm_attendance_misscard_deduct_method', // HRM 缺卡扣款方式
  HRM_SALARY_CHANGE_REASON = 'hrm_salary_change_reason', // HRM 薪資調整原因
  HRM_SALARY_CHANGE_TYPE = 'hrm_salary_change_type', // HRM 薪資檔案狀態
  HRM_SALARY_CHANGE_RECORD_STATUS = 'hrm_salary_change_record_status', // HRM 薪資調整記錄狀態
  HRM_SALARY_MONTH_STATUS = 'hrm_salary_month_status', // HRM 工資表狀態
  HRM_SALARY_TAX_TYPE = 'hrm_salary_tax_type', // HRM 薪資計稅型別
  HRM_SALARY_OPTION_TYPE = 'hrm_salary_option_type', // HRM 薪資項型別
  HRM_SALARY_SLIP_READ_STATUS = 'hrm_salary_slip_read_status', // HRM 工資條閱讀狀態
  HRM_SALARY_YES_NO = 'hrm_salary_yes_no', // HRM 薪資是否
  HRM_INSURANCE_SCHEME_TYPE = 'hrm_insurance_scheme_type', // HRM 社保方案型別
  HRM_INSURANCE_PROJECT_TYPE = 'hrm_insurance_project_type', // HRM 社保專案型別
  HRM_INSURANCE_MONTH_STATUS = 'hrm_insurance_month_status', // HRM 社保表狀態
  HRM_INSURANCE_EMP_STATUS = 'hrm_insurance_emp_status', // HRM 參保狀態
  HRM_PERFORMANCE_PLAN_STATUS = 'hrm_performance_plan_status', // HRM 績效計劃狀態
  HRM_PERFORMANCE_STAGE_STATUS = 'hrm_performance_stage_status', // HRM 績效階段狀態
  HRM_PERFORMANCE_ASSESSMENT_STAGE_STATUS = 'hrm_performance_assessment_stage_status', // HRM 績效考核階段處理狀態
  HRM_PERFORMANCE_APPEAL_STATUS = 'hrm_performance_appeal_status', // HRM 績效申訴狀態
  HRM_PERFORMANCE_SCORE_CALCULATION = 'hrm_performance_score_calculation', // HRM 績效計分方式
  HRM_PERFORMANCE_UPPER_LIMIT_TYPE = 'hrm_performance_upper_limit_type', // HRM 績效上限型別
  HRM_PERFORMANCE_YES_NO = 'hrm_performance_yes_no', // HRM 績效是否

  // ========== ERP - 企業資源計劃模組  ==========
  ERP_AUDIT_STATUS = 'erp_audit_status', // ERP 審批狀態
  ERP_STOCK_RECORD_BIZ_TYPE = 'erp_stock_record_biz_type', // 庫存明細的業務型別

  // ========== WMS - 倉庫管理模組 ==========
  WMS_MERCHANT_TYPE = 'merchant_type', // WMS 往來企業型別
  WMS_ORDER_TYPE = 'wms_order_type', // WMS 單據型別
  WMS_ORDER_STATUS = 'wms_order_status', // WMS 單據狀態
  WMS_RECEIPT_ORDER_TYPE = 'wms_receipt_order_type', // WMS 入庫單型別
  WMS_SHIPMENT_ORDER_TYPE = 'wms_shipment_order_type', // WMS 出庫單型別

  // ========== AI - 人工智慧模組  ==========
  AI_PLATFORM = 'ai1_platform', // AI 平台
  AI_MODEL_TYPE = 'ai1_model_type', // AI 模型型別
  AI_IMAGE_STATUS = 'ai1_image_status', // AI 圖片狀態
  AI_IMAGE_MODE = 'ai1_image_mode', // AI 繪圖生成方式
  AI_MUSIC_STATUS = 'ai1_music_status', // AI 音樂狀態
  AI_VIDEO_STATUS = 'ai1_video_status', // AI 影片狀態
  AI_VIDEO_TYPE = 'ai1_video_type', // AI 影片創作型別
  AI_DRAMA_STATUS = 'ai1_drama_status', // AI 短劇生成狀態
  AI_DRAMA_PROJECT_STATUS = 'ai1_drama_project_status', // AI 短劇專案狀態
  AI_DRAMA_STYLE = 'ai1_drama_style', // AI 短劇畫風
  AI_DRAMA_CHARACTER_ROLE_LEVEL = 'ai1_drama_character_role_level', // AI 短劇角色等級
  AI_DRAMA_CHARACTER_COSTUME_TIER = 'ai1_drama_character_costume_tier', // AI 短劇角色服裝華麗度
  AI_DRAMA_SCENE_TYPE = 'ai1_drama_scene_type', // AI 短劇鏡頭場景型別
  AI_DRAMA_TASK_TYPE = 'ai1_drama_task_type', // AI 短劇生成任務型別
  AI_PPT_STATUS = 'ai1_ppt_status', // AI PPT 狀態
  AI_GENERATE_MODE = 'ai1_generate_mode', // AI 生成模式
  AI_WRITE_TYPE = 'ai1_write_type', // AI 寫作型別
  AI_WRITE_LENGTH = 'ai1_write_length', // AI 寫作長度
  AI_WRITE_FORMAT = 'ai1_write_format', // AI 寫作格式
  AI_WRITE_TONE = 'ai1_write_tone', // AI 寫作語氣
  AI_WRITE_LANGUAGE = 'ai1_write_language', // AI 寫作語言
  AI_MCP_CLIENT_NAME = 'ai1_mcp_client_name', // AI MCP Client 名字
  AI_REQUEST_LOG_BIZ_TYPE = 'ai1_request_log_biz_type', // AI 請求日誌業務型別
  AI_REQUEST_LOG_STATUS = 'ai1_request_log_status', // AI 請求日誌狀態
  AI_AGENT_CATEGORY = 'ai1_agent_category', // AI Agent 分類
  AI_SESSION_MESSAGE_ROLE = 'ai1_session_message_role', // AI 會話訊息角色
  AI_SESSION_MESSAGE_STATUS = 'ai1_session_message_status', // AI 會話訊息狀態
  AI_SESSION_MESSAGE_PART_TYPE = 'ai1_session_message_part_type', // AI 會話訊息片段型別
  AI_KNOWLEDGE_PROCESS_STATUS = 'ai1_knowledge_process_status', // AI 知識庫文件處理狀態
  AI_KNOWLEDGE_CHUNK_STRATEGY = 'ai1_knowledge_chunk_strategy', // AI 知識庫文件分段方式
  AI_KNOWLEDGE_RETRIEVAL_MODE = 'ai1_knowledge_retrieval_mode', // AI 知識庫檢索模式
  AI_KNOWLEDGE_SEARCH_INDEX_STATUS = 'ai1_knowledge_search_index_status', // AI 知識庫全文索引狀態
  AI_KNOWLEDGE_FUSION_STRATEGY = 'ai1_knowledge_fusion_strategy', // AI 知識庫融合策略
  AI_KNOWLEDGE_PARSE_ENGINE = 'ai1_knowledge_parse_engine', // AI 知識庫解析引擎
  AI_KNOWLEDGE_DEDUP_STRATEGY = 'ai1_knowledge_dedup_strategy', // AI 知識庫去重策略
  AI_KNOWLEDGE_DEDUP_ACTION = 'ai1_knowledge_dedup_action', // AI 知識庫衝突動作
  AI_KNOWLEDGE_CHUNK_SOURCE = 'ai1_knowledge_chunk_source', // AI 知識庫分段來源
  AI_KNOWLEDGE_DOCUMENT_SOURCE = 'ai1_knowledge_document_source', // AI 知識庫文件來源

  // ========== IOT - 物聯網模組  ==========
  IOT_NET_TYPE = 'iot_net_type', // IOT 聯網方式
  IOT_PRODUCT_STATUS = 'iot_product_status', // IOT 產品狀態
  IOT_PRODUCT_DEVICE_TYPE = 'iot_product_device_type', // IOT 產品裝置型別
  IOT_PROTOCOL_TYPE = 'iot_protocol_type', // IOT 協議型別
  IOT_SERIALIZE_TYPE = 'iot_serialize_type', // IOT 序列化型別
  IOT_LOCATION_TYPE = 'iot_location_type', // IOT 定位型別
  IOT_DEVICE_STATE = 'iot_device_state', // IOT 裝置狀態
  IOT_THING_MODEL_TYPE = 'iot_thing_model_type', // IOT 產品功能型別
  IOT_THING_MODEL_UNIT = 'iot_thing_model_unit', // IOT 物模型單位
  IOT_RW_TYPE = 'iot_rw_type', // IOT 讀寫型別
  IOT_DATA_SINK_TYPE_ENUM = 'iot_data_sink_type_enum', // IoT 資料流轉目的型別
  IOT_RULE_SCENE_TRIGGER_TYPE_ENUM = 'iot_rule_scene_trigger_type_enum', // IoT 場景流轉的觸發型別列舉
  IOT_RULE_SCENE_ACTION_TYPE_ENUM = 'iot_rule_scene_action_type_enum', // IoT 規則場景的觸發型別列舉
  IOT_ALERT_LEVEL = 'iot_alert_level', // IoT 告警層級
  IOT_ALERT_RECEIVE_TYPE = 'iot_alert_receive_type', // IoT 告警接收型別
  IOT_OTA_TASK_DEVICE_SCOPE = 'iot_ota_task_device_scope', // IoT OTA任務裝置範圍
  IOT_OTA_TASK_STATUS = 'iot_ota_task_status', // IoT OTA 任務狀態
  IOT_OTA_TASK_RECORD_STATUS = 'iot_ota_task_record_status', // IoT OTA 記錄狀態
  IOT_MODBUS_MODE = 'iot_modbus_mode', // IoT Modbus 工作模式
  IOT_MODBUS_FRAME_FORMAT = 'iot_modbus_frame_format', // IoT Modbus 幀格式

  // ========== MES - 製造執行系統模組  ==========
  MES_MD_ITEM_OR_PRODUCT = 'mes_md_item_or_product', // MES 物料產品標識
  MES_CLIENT_TYPE = 'mes_client_type', // MES 客戶型別
  MES_VENDOR_LEVEL = 'mes_vendor_level', // MES 供應商層級
  MES_CAL_HOLIDAY_TYPE = 'mes_cal_holiday_type', // MES 假期型別
  MES_CAL_SHIFT_TYPE = 'mes_cal_shift_type', // MES 輪班方式
  MES_CAL_SHIFT_METHOD = 'mes_cal_shift_method', // MES 倒班方式
  MES_CAL_CALENDAR_TYPE = 'mes_cal_calendar_type', // MES 班組型別
  MES_CAL_PLAN_STATUS = 'mes_cal_plan_status', // MES 排班計劃狀態
  MES_TM_TOOL_STATUS = 'mes_tm_tool_status', // MES 工具狀態
  MES_TM_MAINTEN_TYPE = 'mes_tm_mainten_type', // MES 保養維護型別
  MES_DV_MACHINERY_STATUS = 'mes_dv_machinery_status', // MES 裝置狀態
  MES_DV_SUBJECT_TYPE = 'mes_dv_subject_type', // MES 點檢保養專案型別
  MES_INDICATOR_TYPE = 'mes_indicator_type', // MES 檢測項型別
  MES_QC_RESULT_TYPE = 'mes_qc_result_type', // MES 質檢結果值型別
  MES_DEFECT_LEVEL = 'mes_defect_level', // MES 缺陷等級
  MES_PRO_WORK_ORDER_STATUS = 'mes_pro_work_order_status', // MES 生產工單狀態
  MES_PRO_WORK_ORDER_SOURCE_TYPE = 'mes_pro_work_order_source_type', // MES 工單來源型別
  MES_PRO_WORK_ORDER_TYPE = 'mes_pro_work_order_type', // MES 工單型別
  MES_QC_TYPE = 'mes_qc_type', // MES 質檢方案型別
  MES_PRO_LINK_TYPE = 'mes_pro_link_type', // MES 工序關係型別
  MES_PRO_TASK_STATUS = 'mes_pro_task_status', // MES 生產任務狀態
  MES_TIME_UNIT_TYPE = 'mes_time_unit_type', // MES 時間單位
  MES_ORDER_STATUS = 'mes_order_status', // MES 單據狀態
  MES_QC_CHECK_RESULT = 'mes_qc_check_result', // MES 檢測結果
  MES_QC_SOURCE_DOC_TYPE = 'mes_qc_source_doc_type', // MES 來源單據型別
  MES_IPQC_TYPE = 'mes_ipqc_type', // MES IPQC 檢驗型別
  MES_DV_CYCLE_TYPE = 'mes_dv_cycle_type', // MES 點檢保養週期型別
  MES_DV_CHECK_PLAN_STATUS = 'mes_dv_check_plan_status', // MES 點檢保養方案狀態
  MES_MAINTEN_RECORD_STATUS = 'mes_mainten_record_status', // MES 保養記錄狀態
  MES_MAINTEN_STATUS = 'mes_mainten_status', // MES 保養結果
  MES_DV_REPAIR_STATUS = 'mes_dv_repair_status', // MES 維修工單狀態
  MES_DV_REPAIR_RESULT = 'mes_dv_repair_result', // MES 維修結果
  MES_DV_CHECK_RECORD_STATUS = 'mes_dv_check_record_status', // MES 點檢記錄狀態
  MES_DV_CHECK_RESULT = 'mes_dv_check_result', // MES 點檢結果
  MES_PRO_FEEDBACK_STATUS = 'mes_pro_feedback_status', // MES 生產報工狀態
  MES_PRO_FEEDBACK_TYPE = 'mes_pro_feedback_type', // MES 生產報工型別
  MES_PRO_FEEDBACK_CHANNEL = 'mes_pro_feedback_channel', // MES 生產報工途徑
  MES_PRO_ANDON_STATUS = 'mes_pro_andon_status', // MES 安燈處置狀態
  MES_PRO_ANDON_LEVEL = 'mes_pro_andon_level', // MES 安燈層級
  MES_PRO_WORK_RECORD_TYPE = 'mes_pro_work_record_type', // MES 上下工狀態型別
  MES_RQC_TYPE = 'mes_rqc_type', // MES 退貨檢驗型別
  MES_WM_ARRIVAL_NOTICE_STATUS = 'mes_wm_arrival_notice_status', // MES 到貨通知單狀態
  MES_WM_ITEM_RECEIPT_STATUS = 'mes_wm_item_receipt_status', // MES 物料接收單狀態
  MES_WM_TRANSFER_STATUS = 'mes_wm_transfer_status', // MES 轉移單狀態
  MES_WM_TRANSFER_TYPE = 'mes_wm_transfer_type', // MES 轉移單型別
  MES_WM_STOCK_TAKING_TYPE = 'mes_wm_stock_taking_type', // MES 盤點型別
  MES_WM_STOCK_TAKING_TASK_STATUS = 'mes_wm_stock_taking_task_status', // MES 盤點任務狀態
  MES_WM_STOCK_TAKING_LINE_STATUS = 'mes_wm_stock_taking_task_line_status', // MES 盤點任務行狀態
  MES_WM_STOCK_TAKING_PLAN_PARAM_TYPE = 'mes_wm_stock_taking_plan_param_type', // MES 盤點方案引數型別
  MES_WM_OUTSOURCE_RECPT_STATUS = 'mes_wm_outsource_recpt_status', // MES 外協入庫單狀態
  MES_WM_PRODUCT_ISSUE_STATUS = 'mes_wm_product_issue_status', // MES 領料出庫單狀態
  MES_WM_PRODUCT_PRODUCE_STATUS = 'mes_wm_product_produce_status', // MES 生產入庫單狀態
  MES_WM_RETURN_VENDOR_STATUS = 'mes_wm_return_vendor_status', // MES 供應商退貨單狀態
  MES_WM_QUALITY_STATUS = 'mes_wm_quality_status', // MES 質量狀態
  MES_WM_RETURN_ISSUE_STATUS = 'mes_wm_return_issue_status', // MES 生產退料單狀態
  MES_WM_RETURN_ISSUE_TYPE = 'mes_wm_return_issue_type', // MES 退料型別
  MES_WM_PRODUCT_RECPT_STATUS = 'mes_wm_product_receipt_status', // MES 成品入庫單狀態
  MES_WM_RETURN_SALES_STATUS = 'mes_wm_return_sales_status', // MES 銷售退貨單狀態
  MES_WM_PRODUCT_SALES_STATUS = 'mes_wm_product_sales_status', // MES 銷售出庫單狀態
  MES_WM_SALES_NOTICE_STATUS = 'mes_wm_sales_notice_status', // MES 發貨通知單狀態
  MES_WM_MISC_ISSUE_TYPE = 'mes_wm_misc_issue_type', // MES 雜項出庫型別
  MES_WM_MISC_ISSUE_STATUS = 'mes_wm_misc_issue_status', // MES 雜項出庫單狀態
  MES_WM_MISC_RECEIPT_TYPE = 'mes_wm_misc_receipt_type', // MES 雜項單型別
  MES_WM_MISC_RECEIPT_STATUS = 'mes_wm_misc_receipt_status', // MES 雜項入庫單狀態
  MES_WM_OUTSOURCE_RECEIPT_STATUS = 'mes_wm_outsource_receipt_status', // MES 外協入庫單狀態
  MES_WM_OUTSOURCE_ISSUE_STATUS = 'mes_wm_outsource_issue_status', // MES 外協出庫單狀態
  MES_MD_AUTO_CODE_PART_TYPE = 'mes_md_auto_code_part_type', // MES 編碼規則分段型別
  MES_MD_AUTO_CODE_PADDED_METHOD = 'mes_md_auto_code_padded_method', // MES 編碼規則補齊方式
  MES_MD_AUTO_CODE_CYCLE_METHOD = 'mes_md_auto_code_cycle_method', // MES 編碼規則迴圈方式
  MES_WM_BARCODE_FORMAT = 'mes_wm_barcode_format', // MES 條碼格式
  MES_WM_BARCODE_BIZ_TYPE = 'mes_wm_barcode_biz_type', // MES 條碼業務型別
  MES_WM_PACKAGE_STATUS = 'mes_wm_package_status', // MES 裝箱單狀態

  // ========== OA - 公文管理 ==========
  OA_OFFICIAL_DOC_SECRET_LEVEL = 'oa_official_doc_secret_level', // 公文密級
  OA_OFFICIAL_DOC_URGENCY_LEVEL = 'oa_official_doc_urgency_level', // 緊急程度
  OA_OFFICIAL_DOC_PUBLIC_CATEGORY = 'oa_official_doc_public_category', // 公開類別
  OA_OFFICIAL_DOC_SEPARATOR_TYPE = 'oa_official_doc_separator_type', // 範本分隔線
  OA_OFFICIAL_DOC_HANDLE_STATUS = 'oa_official_doc_handle_status', // 收文辦理狀態
  OA_OFFICIAL_DOC_RECEIVE_TYPE = 'oa_official_doc_receive_type', // 收文型別

  // ========== REPORT - 報表模組 ==========
  REPORT_AJ_DATA_SOURCE_TYPE = 'report_aj_data_source_type', // AJ 報表資料來源型別
  REPORT_AJ_DATA_SET_TYPE = 'report_aj_data_set_type', // AJ 報表資料集型別
  REPORT_AJ_DATA_SET_TRANSFORM_TYPE = 'report_aj_data_set_transform_type', // AJ 報表資料轉換型別
  REPORT_AJ_REPORT_TYPE = 'report_aj_report_type', // AJ 報表型別
  REPORT_AJ_SHARE_VALID_DAYS = 'report_aj_share_valid_days', // AJ 報表分享有效期

  // ========== IM - 即時通訊模組  ==========
  IM_CONTENT_TYPE = 'im_content_type', // IM 內容型別
  IM_MESSAGE_STATUS = 'im_message_status', // IM 訊息狀態：0=正常 / 2=已撤回（私聊 / 群聊共用）
  IM_MESSAGE_RECEIPT_STATUS = 'im_message_receipt_status', // IM 訊息回執狀態：0=不需要 / 1=待完成 / 2=已完成
  IM_FRIEND_STATUS = 'im_friend_status', // IM 好友狀態
  IM_FRIEND_ADD_SOURCE = 'im_friend_add_source', // IM 好友新增來源
  IM_FRIEND_REQUEST_HANDLE_RESULT = 'im_friend_request_handle_result', // IM 好友申請處理結果
  IM_GROUP_STATUS = 'im_group_status', // IM 群狀態
  IM_GROUP_MEMBER_ROLE = 'im_group_member_role', // IM 群成員角色
  IM_GROUP_ADD_SOURCE = 'im_group_add_source', // IM 加群來源
  IM_GROUP_REQUEST_HANDLE_RESULT = 'im_group_request_handle_result', // IM 加群申請處理結果
  IM_RTC_CALL_MEDIA_TYPE = 'im_rtc_call_media_type', // IM 通話媒體型別：1=語音 / 2=影片
  IM_RTC_CALL_CONVERSATION_TYPE = 'im_rtc_call_conversation_type', // IM 通話會話型別：1=私聊 / 2=群聊
  IM_RTC_CALL_STATUS = 'im_rtc_call_status', // IM 通話狀態：10=建立 / 20=進行中 / 30=已結束
  IM_RTC_CALL_END_REASON = 'im_rtc_call_end_reason', // IM 通話結束原因：1=通話結束 / 2=已拒絕 / 3=已取消 / 4=無人接聽 / 5=對方正忙 / 9=通話異常
  IM_RTC_PARTICIPANT_ROLE = 'im_rtc_participant_role', // IM 通話參與角色：1=發起人 / 2=被邀請者 / 3=主動加入者
  IM_RTC_PARTICIPANT_STATUS = 'im_rtc_participant_status', // IM 通話參與狀態：10=邀請中 / 20=已加入 / 30=已拒絕 / 40=未應答 / 50=已離開
  IM_CHANNEL_MATERIAL_TYPE = 'im_channel_material_type' // IM 頻道素材內容型別：1=富文字 / 2=外鏈
}
