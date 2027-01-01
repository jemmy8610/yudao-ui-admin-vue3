import { Layout } from '@/utils/routerHelper'

// 靜態路由 meta.title 直接寫語言 key，由選單、頁籤、麵包屑、頁面標題展示時再翻譯，
// 隨語言切換更新，不依賴模組載入時 i18n 是否已初始化；中文原文標題原樣展示
/**
 * redirect: noredirect        當設定 noredirect 的時候該路由在麵包屑導航中不可被點選
 * name:'router-name'          設定路由的名字，一定要填寫不然使用<keep-alive>時會出現各種問題
 * meta : {
 hidden: true              當設定 true 的時候該路由不會再側邊欄出現 如404，login等頁面(預設 false)

 alwaysShow: true          當你一個路由下面的 children 宣告的路由大於1個時，自動會變成巢狀的模式，
 只有一個時，會將那個子路由當做根路由顯示在側邊欄，
 若你想不管路由下面的 children 宣告的個數都顯示你的根路由，
 你可以設定 alwaysShow: true，這樣它就會忽略之前定義的規則，
 一直顯示根路由(預設 false)

 title: 'title'            設定該路由在側邊欄和麵包屑中展示的名字

 icon: 'svg-name'          設定該路由的圖示

 noCache: true             如果設定為true，則不會被 <keep-alive> 快取(預設 false)

 breadcrumb: false         如果設定為false，則不會在breadcrumb麵包屑中顯示(預設 true)

 affix: true               如果設定為true，則會一直固定在tag項中(預設 false)

 noTagsView: true          如果設定為true，則不會出現在tag中(預設 false)

 activeMenu: '/dashboard'  顯示高亮的路由路徑

 followAuth: '/dashboard'  跟隨哪個路由進行許可權過濾

 canTo: true               設定為true即使hidden為true，也依然可以進行路由跳轉(預設 false)
 }
 **/
const remainingRouter: AppRouteRecordRaw[] = [
  {
    path: '/redirect',
    component: Layout,
    name: 'RedirectRoot',
    children: [
      {
        path: '/redirect/:path(.*)',
        name: 'Redirect',
        component: () => import('@/views/Redirect/Redirect.vue'),
        meta: {}
      }
    ],
    meta: {
      hidden: true,
      noTagsView: true
    }
  },
  {
    path: '/',
    component: Layout,
    redirect: '/index',
    name: 'Home',
    meta: {},
    children: [
      {
        path: 'index',
        component: () => import('@/views/Home/Index.vue'),
        name: 'Index',
        meta: {
          title: 'router.home',
          icon: 'ep:home-filled',
          noCache: false,
          affix: true
        }
      }
    ]
  },
  {
    path: '/user',
    component: Layout,
    name: 'UserInfo',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'profile',
        component: () => import('@/views/Profile/Index.vue'),
        name: 'Profile',
        meta: {
          canTo: true,
          hidden: true,
          noTagsView: false,
          icon: 'ep:user',
          title: 'common.profile',
          viewKey: 'Profile' // 社交繫結回撥後會去掉地址中的 code 等引數，使用穩定的頁面例項標識，避免重建頁面
        }
      },
      {
        path: 'notify-message',
        component: () => import('@/views/system/notify/my/index.vue'),
        name: 'MyNotifyMessage',
        meta: {
          canTo: true,
          hidden: true,
          noTagsView: false,
          icon: 'ep:message',
          title: '我的站內信'
        }
      }
    ]
  },
  {
    path: '/dict',
    component: Layout,
    name: 'dict',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'type/data/:dictType',
        component: () => import('@/views/system/dict/data/index.vue'),
        name: 'SystemDictData',
        meta: {
          title: '字典資料',
          noCache: true,
          hidden: true,
          canTo: true,
          icon: '',
          activeMenu: '/system/dict'
        }
      }
    ]
  },
  {
    path: '/codegen',
    component: Layout,
    name: 'CodegenEdit',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'edit',
        component: () => import('@/views/infra/codegen/EditTable.vue'),
        name: 'InfraCodegenEditTable',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          icon: 'ep:edit',
          title: '修改產生設定',
          activeMenu: 'infra/codegen/index'
        }
      }
    ]
  },
  {
    path: '/job',
    component: Layout,
    name: 'JobL',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'job-log',
        component: () => import('@/views/infra/job/logger/index.vue'),
        name: 'InfraJobLog',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          icon: 'ep:edit',
          title: '排程日誌',
          activeMenu: 'infra/job/index'
        }
      }
    ]
  },
  {
    path: '/login',
    component: () => import('@/views/Login/Login.vue'),
    name: 'Login',
    meta: {
      hidden: true,
      title: 'router.login',
      noTagsView: true
    }
  },
  {
    path: '/report/aj/dashboard/designer',
    component: () => import('@/views/report/ajreport/dashboard/designer/index.vue'),
    name: 'ReportAjDashboardDesigner',
    meta: {
      hidden: true,
      title: '大屏設計器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/dashboard/viewer',
    component: () => import('@/views/report/ajreport/dashboard/viewer/index.vue'),
    name: 'ReportAjDashboardViewer',
    meta: {
      hidden: true,
      title: '大屏預覽',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/excel/designer',
    component: () => import('@/views/report/ajreport/document/excel/designer/index.vue'),
    name: 'ReportAjExcelDesigner',
    meta: {
      hidden: true,
      title: 'Excel 報表設計器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/excel/viewer',
    component: () => import('@/views/report/ajreport/document/excel/viewer/index.vue'),
    name: 'ReportAjExcelViewer',
    meta: {
      hidden: true,
      title: 'Excel 報表預覽',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/word/designer',
    component: () => import('@/views/report/ajreport/document/word/designer/index.vue'),
    name: 'ReportAjWordDesigner',
    meta: {
      hidden: true,
      title: 'Word 報表設計器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/word/viewer',
    component: () => import('@/views/report/ajreport/document/word/viewer/index.vue'),
    name: 'ReportAjWordViewer',
    meta: {
      hidden: true,
      title: 'Word 報表預覽',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/pdf/designer',
    component: () => import('@/views/report/ajreport/document/pdf/designer/index.vue'),
    name: 'ReportAjPdfDesigner',
    meta: {
      hidden: true,
      title: 'PDF 報表設計器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/pdf/viewer',
    component: () => import('@/views/report/ajreport/document/pdf/viewer/index.vue'),
    name: 'ReportAjPdfViewer',
    meta: {
      hidden: true,
      title: 'PDF 報表預覽',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/print/designer',
    component: () => import('@/views/report/ajreport/print/designer/index.vue'),
    name: 'ReportAjPrintDesigner',
    meta: {
      hidden: true,
      title: '列印範本設計器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/print/viewer',
    component: () => import('@/views/report/ajreport/print/viewer/index.vue'),
    name: 'ReportAjPrintViewer',
    meta: {
      hidden: true,
      title: '列印範本預覽',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/share-link/:shareCode',
    component: () => import('@/views/report/ajreport/share/link/index.vue'),
    name: 'ReportAjShareLink',
    meta: {
      hidden: true,
      title: '報表分享',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/member',
    component: Layout,
    name: 'MemberCenter',
    meta: { hidden: true },
    children: [
      {
        path: 'user/detail/:id',
        name: 'MemberUserDetail',
        meta: {
          title: '會員詳情',
          noCache: true,
          hidden: true
        },
        component: () => import('@/views/member/user/detail/index.vue')
      }
    ]
  },
  {
    path: '/sso',
    component: () => import('@/views/Login/Login.vue'),
    name: 'SSOLogin',
    meta: {
      hidden: true,
      title: 'router.login',
      noTagsView: true
    }
  },
  {
    path: '/social-login',
    component: () => import('@/views/Login/SocialLogin.vue'),
    name: 'SocialLogin',
    meta: {
      hidden: true,
      title: 'router.socialLogin',
      noTagsView: true
    }
  },
  {
    path: '/403',
    component: () => import('@/views/Error/403.vue'),
    name: 'NoAccess',
    meta: {
      hidden: true,
      title: '403',
      noTagsView: true
    }
  },
  {
    path: '/404',
    component: () => import('@/views/Error/404.vue'),
    name: 'NoFound',
    meta: {
      hidden: true,
      title: '404',
      noTagsView: true
    }
  },
  {
    path: '/500',
    component: () => import('@/views/Error/500.vue'),
    name: 'Error',
    meta: {
      hidden: true,
      title: '500',
      noTagsView: true
    }
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/views/Error/404.vue'),
    name: '',
    meta: {
      title: '404',
      hidden: true,
      breadcrumb: false
    }
  }
]

export default remainingRouter
