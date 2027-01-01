/**
 * Created by 芋道原始碼
 *
 * 列舉類
 */

// ========== COMMON 模組 ==========
// 全域性通用狀態列舉
export const CommonStatusEnum = {
  ENABLE: 0, // 開啟
  DISABLE: 1 // 禁用
}

// 全域性使用者型別列舉
export const UserTypeEnum = {
  MEMBER: 1, // 會員
  ADMIN: 2 // 管理員
}

// ========== SYSTEM 模組 ==========
/**
 * 選單的型別列舉
 */
export const SystemMenuTypeEnum = {
  DIR: 1, // 目錄
  MENU: 2, // 選單
  BUTTON: 3 // 按鈕
}

/**
 * 角色的型別列舉
 */
export const SystemRoleTypeEnum = {
  SYSTEM: 1, // 內建角色
  CUSTOM: 2 // 自定義角色
}

/**
 * 資料許可權的範圍列舉
 */
export const SystemDataScopeEnum = {
  ALL: 1, // 全部資料許可權
  DEPT_CUSTOM: 2, // 指定部門資料許可權
  DEPT_ONLY: 3, // 部門資料許可權
  DEPT_AND_CHILD: 4, // 部門及以下資料許可權
  DEPT_SELF: 5 // 僅本人資料許可權
}

/**
 * 使用者的社交平台的型別列舉
 */
export const SystemUserSocialTypeEnum = {
  DINGTALK: {
    title: '釘釘',
    type: 20,
    source: 'dingtalk',
    img: 'https://s1.ax1x.com/2022/05/22/OzMDRs.png'
  },
  WECHAT_ENTERPRISE: {
    title: '企業微信',
    type: 30,
    source: 'wechat_enterprise',
    img: 'https://s1.ax1x.com/2022/05/22/OzMrzn.png'
  }
}

/**
 * 使用者性別列舉（對齊後端 system_user_sex 字典）
 */
export const SystemUserSexEnum = {
  UNKNOWN: 0, // 未知
  MALE: 1, // 男
  FEMALE: 2 // 女
}

// ========== INFRA 模組 ==========
/**
 * 程式碼產生範本型別
 */
export const InfraCodegenTemplateTypeEnum = {
  CRUD: 1, // 基礎 CRUD
  TREE: 2, // 樹形 CRUD
  SUB: 15 // 主子表 CRUD
}

/**
 * 任務狀態的列舉
 */
export const InfraJobStatusEnum = {
  INIT: 0, // 初始化中
  NORMAL: 1, // 執行中
  STOP: 2 // 暫停執行
}

/**
 * API 異常資料的處理狀態
 */
export const InfraApiErrorLogProcessStatusEnum = {
  INIT: 0, // 未處理
  DONE: 1, // 已處理
  IGNORE: 2 // 已忽略
}

// ========== PAY 模組 ==========
/**
 * 支付渠道列舉
 */
export const PayChannelEnum = {
  WX_PUB: {
    code: 'wx_pub',
    name: '微信 JSAPI 支付'
  },
  WX_LITE: {
    code: 'wx_lite',
    name: '微信小程式支付'
  },
  WX_APP: {
    code: 'wx_app',
    name: '微信 APP 支付'
  },
  WX_NATIVE: {
    code: 'wx_native',
    name: '微信 Native 支付'
  },
  WX_WAP: {
    code: 'wx_wap',
    name: '微信 WAP 網站支付'
  },
  WX_BAR: {
    code: 'wx_bar',
    name: '微信條碼支付'
  },
  ALIPAY_PC: {
    code: 'alipay_pc',
    name: '支付寶 PC 網站支付'
  },
  ALIPAY_WAP: {
    code: 'alipay_wap',
    name: '支付寶 WAP 網站支付'
  },
  ALIPAY_APP: {
    code: 'alipay_app',
    name: '支付寶 APP 支付'
  },
  ALIPAY_QR: {
    code: 'alipay_qr',
    name: '支付寶掃碼支付'
  },
  ALIPAY_BAR: {
    code: 'alipay_bar',
    name: '支付寶條碼支付'
  },
  WALLET: {
    code: 'wallet',
    name: '錢包支付'
  },
  MOCK: {
    code: 'mock',
    name: '模擬支付'
  }
}

/**
 * 支付的展示模式每局
 */
export const PayDisplayModeEnum = {
  URL: {
    mode: 'url'
  },
  IFRAME: {
    mode: 'iframe'
  },
  FORM: {
    mode: 'form'
  },
  QR_CODE: {
    mode: 'qr_code'
  },
  APP: {
    mode: 'app'
  }
}

/**
 * 支付型別列舉
 */
export const PayType = {
  WECHAT: 'WECHAT',
  ALIPAY: 'ALIPAY',
  MOCK: 'MOCK'
}

/**
 * 支付訂單狀態列舉
 */
export const PayOrderStatusEnum = {
  WAITING: {
    status: 0,
    name: '未支付'
  },
  SUCCESS: {
    status: 10,
    name: '已支付'
  },
  CLOSED: {
    status: 20,
    name: '未支付'
  }
}

// ========== MALL - 商品模組 ==========
/**
 * 商品 SPU 狀態
 */
export const ProductSpuStatusEnum = {
  RECYCLE: {
    status: -1,
    name: '回收站'
  },
  DISABLE: {
    status: 0,
    name: '下架'
  },
  ENABLE: {
    status: 1,
    name: '上架'
  }
}

// ========== MALL - 營銷模組 ==========
/**
 * 優惠劵範本的有限期型別的列舉
 */
export const CouponTemplateValidityTypeEnum = {
  DATE: {
    type: 1,
    name: '固定日期可用'
  },
  TERM: {
    type: 2,
    name: '領取之後可用'
  }
}

/**
 * 優惠劵範本的領取方式的列舉
 */
export const CouponTemplateTakeTypeEnum = {
  USER: {
    type: 1,
    name: '直接領取'
  },
  ADMIN: {
    type: 2,
    name: '指定發放'
  },
  REGISTER: {
    type: 3,
    name: '新人券'
  }
}

/**
 * 營銷的商品範圍列舉
 */
export const PromotionProductScopeEnum = {
  ALL: {
    scope: 1,
    name: '通用劵'
  },
  SPU: {
    scope: 2,
    name: '商品劵'
  },
  CATEGORY: {
    scope: 3,
    name: '品類劵'
  }
}

/**
 * 營銷的條件型別列舉
 */
export const PromotionConditionTypeEnum = {
  PRICE: {
    type: 10,
    name: '滿 N 元'
  },
  COUNT: {
    type: 20,
    name: '滿 N 件'
  }
}

/**
 * 優惠型別列舉
 */
export const PromotionDiscountTypeEnum = {
  PRICE: {
    type: 1,
    name: '滿減'
  },
  PERCENT: {
    type: 2,
    name: '折扣'
  }
}

// ========== MALL - 交易模組 ==========
/**
 * 分銷關係繫結模式列舉
 */
export const BrokerageBindModeEnum = {
  ANYTIME: {
    mode: 1,
    name: '首次繫結'
  },
  REGISTER: {
    mode: 2,
    name: '註冊繫結'
  },
  OVERRIDE: {
    mode: 3,
    name: '覆蓋繫結'
  }
}
/**
 * 分傭模式列舉
 */
export const BrokerageEnabledConditionEnum = {
  ALL: {
    condition: 1,
    name: '人人分銷'
  },
  ADMIN: {
    condition: 2,
    name: '指定分銷'
  }
}
/**
 * 佣金記錄業務型別列舉
 */
export const BrokerageRecordBizTypeEnum = {
  ORDER: {
    type: 1,
    name: '獲得推廣佣金'
  },
  WITHDRAW: {
    type: 2,
    name: '提現申請'
  }
}
/**
 * 佣金提現狀態列舉
 */
export const BrokerageWithdrawStatusEnum = {
  AUDITING: {
    status: 0,
    name: '稽核中'
  },
  AUDIT_SUCCESS: {
    status: 10,
    name: '稽核透過'
  },
  AUDIT_FAIL: {
    status: 20,
    name: '稽核不透過'
  },
  WITHDRAW_SUCCESS: {
    status: 11,
    name: '提現成功'
  },
  WITHDRAW_FAIL: {
    status: 21,
    name: '提現失敗'
  }
}
/**
 * 佣金提現型別列舉
 */
export const BrokerageWithdrawTypeEnum = {
  WALLET: {
    type: 1,
    name: '錢包'
  },
  BANK: {
    type: 2,
    name: '銀行卡'
  },
  WECHAT: {
    type: 3,
    name: '微信'
  },
  ALIPAY: {
    type: 4,
    name: '支付寶'
  }
}

/**
 * 配送方式列舉
 */
export const DeliveryTypeEnum = {
  EXPRESS: {
    type: 1,
    name: '快遞發貨'
  },
  PICK_UP: {
    type: 2,
    name: '到店自提'
  }
}
/**
 * 交易訂單 - 狀態
 */
export const TradeOrderStatusEnum = {
  UNPAID: {
    status: 0,
    name: '待支付'
  },
  UNDELIVERED: {
    status: 10,
    name: '待發貨'
  },
  DELIVERED: {
    status: 20,
    name: '已發貨'
  },
  COMPLETED: {
    status: 30,
    name: '已完成'
  },
  CANCELED: {
    status: 40,
    name: '已取消'
  }
}

// ========== ERP - 企業資源計劃 ==========

export const ErpBizType = {
  PURCHASE_ORDER: 10,
  PURCHASE_IN: 11,
  PURCHASE_RETURN: 12,
  SALE_ORDER: 20,
  SALE_OUT: 21,
  SALE_RETURN: 22
}

// ========== BPM 模組 ==========

export const BpmModelType = {
  BPMN: 10, // BPMN 設計器
  SIMPLE: 20 // 簡易設計器
}

export const BpmModelFormType = {
  NORMAL: 10, // 流程表單
  CUSTOM: 20 // 業務表單
}

export const BpmProcessInstanceStatus = {
  NOT_START: -1, // 未開始
  RUNNING: 1, // 審批中
  APPROVE: 2, // 審批透過
  REJECT: 3, // 審批不透過
  CANCEL: 4 // 已取消
}

export const BpmAutoApproveType = {
  NONE: 0, // 不自動透過
  APPROVE_ALL: 1, // 僅審批一次，後續重複的審批節點均自動透過
  APPROVE_SEQUENT: 2 // 僅針對連續審批的節點自動透過
}

// ========== SYSTEM - 地區模組 ==========
/**
 * 地區選擇器層級列舉
 */
export const AreaLevelEnum = {
  PROVINCE: 1, // 省
  CITY: 2, // 市
  DISTRICT: 3 // 區
}

/** 執行監聽器事件選項 */
export const BPM_PROCESS_LISTENER_EXECUTION_EVENT_OPTIONS = [
  { label: '開始', value: 'start' },
  { label: '結束', value: 'end' }
]

/** 任務監聽器事件選項 */
export const BPM_PROCESS_LISTENER_TASK_EVENT_OPTIONS = [
  { label: '建立', value: 'create' },
  { label: '指派', value: 'assignment' },
  { label: '完成', value: 'complete' },
  { label: '刪除', value: 'delete' },
  { label: '更新', value: 'update' },
  { label: '超時', value: 'timeout' }
]

// ========== REPORT - 報表模組 ==========
export { DICT_TYPE } from './dict'

/** 資料集許可權碼 */
export const AJ_DATA_SET_PERMISSION = {
  QUERY: 'report:aj:data-set:query',
  CREATE: 'report:aj:data-set:create',
  UPDATE: 'report:aj:data-set:update',
  DELETE: 'report:aj:data-set:delete',
  COPY: 'report:aj:data-set:copy',
  SCRIPT: 'report:aj:data-set:script' // 指令碼許可權：JS 校驗規則、JS/Groovy 資料轉換
} as const

/** 資料集型別取值；下拉、展示用字典 DICT_TYPE.REPORT_AJ_DATA_SET_TYPE */
export const AJ_DATA_SET_TYPE = { SQL: 'sql', HTTP: 'http' }

export const AJ_HTTP_DATA_SOURCE_TYPES = ['http', 'elasticsearch_sql'] // 經 HTTP 請求執行的資料來源型別； 資料來源精簡列表只返回後端支援的型別，其餘型別都是關係型資料庫（JDBC）

export const AJ_MONGODB_DATA_SOURCE_TYPES = ['mongodb'] // MongoDB 資料來源型別：資料集的查詢是 JSON 查詢配置，見後端 AjMongoExecutor

export const AJ_REDIS_DATA_SOURCE_TYPES = ['redis'] // Redis 資料來源型別：資料集的查詢是 JSON 查詢配置，見後端 AjRedisExecutor

/** 資料來源的執行方式：資料集表單按它切換查詢寫法、引數說明和補全 */
export const AJ_DATA_SOURCE_FAMILY = {
  JDBC: 'jdbc',
  HTTP: 'http',
  MONGODB: 'mongodb',
  REDIS: 'redis'
} as const

export type AjDataSourceFamily = (typeof AJ_DATA_SOURCE_FAMILY)[keyof typeof AJ_DATA_SOURCE_FAMILY]

/** 資料來源連線表單欄位的輸入框型別（AjDataSourceTypeRespVO.Field 的 inputType）；SELECT 是保留的下拉寫法，後端當前不返回 */
export const AJ_DATA_SOURCE_INPUT_TYPE = {
  TEXT: 'text',
  PASSWORD: 'password',
  TEXTAREA: 'textarea',
  SELECT: 'select'
} as const

/** 資料轉換型別取值；js、javaBean 是指令碼，需要指令碼許可權；下拉用字典 DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE */
export const AJ_TRANSFORM_TYPE = { JS: 'js', GROOVY: 'javaBean', DICT: 'dict' }

/** 資料轉換的執行階段，對應後端 AjDataSetTransformStageEnum；空按後置 */
export const AJ_TRANSFORM_STAGE = { BEFORE: 'before', AFTER: 'after' }

export const AJ_SCRIPT_TRANSFORM_TYPES = [AJ_TRANSFORM_TYPE.JS, AJ_TRANSFORM_TYPE.GROOVY] // 屬於指令碼的轉換型別

export const AJ_DATA_SET_CACHE_TIME_MAX = 86400 // 資料集結果快取時長上限（秒）；實際還受 yudao.report.ajreport.cache.max-ttl-seconds 限制

export const AJ_PAGE_PARAM_NAMES = ['pageNo', 'pageSize'] // 分頁引數名：資料集裡帶這兩個引數時名稱不可改

export const AJ_QUERY_MAX_LENGTH = 21845 // 查詢內容長度上限（query 是 text 列；HTTP 型別的請求配置也存在 query）

export const AJ_SAMPLE_RESULT_MAX_LENGTH = 262144 // 結果樣例長度上限（sample_result 是 mediumtext 列）

export const AJ_VALIDATION_SCRIPT_MAX_LENGTH = 2048 // 引數校驗規則長度上限

export const AJ_TRANSFORM_SCRIPT_MAX_LENGTH = 10800 // 資料轉換內容長度上限

export const AJ_CODE_PATTERN = /^[_a-zA-Z0-9]+$/ // 編碼類欄位允許的字元：英文字母、數字、下劃線（同源 validateEngOrNum）

/** 報表型別取值；下拉、展示用字典 DICT_TYPE.REPORT_AJ_REPORT_TYPE */
export const AJ_REPORT_TYPE = {
  DASHBOARD: 'screen',
  EXCEL: 'excel',
  WORD: 'word',
  PDF: 'pdf',
  PRINT: 'print'
} as const

export const AJ_DOCUMENT_TYPES: string[] = [
  AJ_REPORT_TYPE.EXCEL,
  AJ_REPORT_TYPE.WORD,
  AJ_REPORT_TYPE.PDF
] // 資料包表（文件域）可新建的型別：Excel、Word、PDF

/** 可見範圍：0 全部；1 指定使用者、角色（建立人始終可見） */
export const AJ_VIEW_SCOPE = { ALL: 0, SPECIFIED: 1 } as const

/**
 * 大屏 ZIP 匯出方式（介面引數 showDataSet）：0、1 同源；
 * 2 是完整包，附帶資料集定義 dataset.json，需要資料集查詢許可權
 */
export const AJ_DASHBOARD_EXPORT_TYPE = { STATIC: 0, DYNAMIC: 1, WITH_DATA_SET: 2 } as const

/** 大屏檢視器的適配方式；各取值的含義見 AJ_DASHBOARD_FIT_OPTIONS */
export const AJ_DASHBOARD_FIT_MODE = {
  CONTAIN: 1,
  WIDTH: 2,
  HEIGHT: 3,
  FILL: 4,
  FLUID: 5
} as const

export type AjDashboardFitMode = (typeof AJ_DASHBOARD_FIT_MODE)[keyof typeof AJ_DASHBOARD_FIT_MODE]

/** Excel 報表匯出型別（源 ExportTypeEnum 的 gaea_template_* 取值已不再接受） */
export const AJ_EXCEL_EXPORT_TYPE = {
  EXCEL: 'excel',
  PDF: 'pdf',
  WORD: 'word' // 芋道新增：匯出 Word（docx），源沒有
} as const

/** Excel 檢視設定：查詢引數的控制元件型別（上游跟進 UP-F01） */
export const AJ_EXCEL_PARAM_TYPE = {
  TEXT: 'text',
  NUMBER: 'number',
  DATE: 'date',
  DATETIME: 'datetime',
  SELECT: 'select'
} as const

export const AJ_SHARE_LINK_INVALID_CODE = '1003002191' // 分享連結已失效的錯誤碼（後端 AJ_SHARE_LINK_INVALID）：令牌失效、分享撤銷、過期統一返回

/** 許可權碼 */
export const AJ_PERMISSION = {
  // 文件域：Excel、Word、PDF 共用一組許可權
  DOCUMENT: {
    query: 'report:aj:document:query',
    create: 'report:aj:document:create',
    update: 'report:aj:document:update',
    delete: 'report:aj:document:delete',
    design: 'report:aj:document:design',
    share: 'report:aj:document:share'
  },
  // 大屏域
  DASHBOARD: {
    query: 'report:aj:dashboard:query',
    create: 'report:aj:dashboard:create',
    update: 'report:aj:dashboard:update',
    delete: 'report:aj:dashboard:delete',
    design: 'report:aj:dashboard:design',
    export: 'report:aj:dashboard:export',
    import: 'report:aj:dashboard:import',
    share: 'report:aj:dashboard:share'
  },
  // 列印域
  PRINT: {
    query: 'report:aj:print:query',
    create: 'report:aj:print:create',
    update: 'report:aj:print:update',
    delete: 'report:aj:print:delete',
    design: 'report:aj:print:design',
    share: 'report:aj:print:share'
  }
} as const

