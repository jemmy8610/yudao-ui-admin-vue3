import { store } from '@/store'
import { defineStore } from 'pinia'
import { getAccessToken, removeToken } from '@/utils/auth'
import { CACHE_KEY, useCache, deleteUserCache } from '@/hooks/web/useCache'
import { getInfo, loginOut } from '@/api/login'
import { resetRouter } from '@/router'
import { usePermissionStoreWithOut } from './permission'
// 與 tagsView 互相引用：雙方只在 action 執行時取對方 store，模組載入階段不訪問，迴圈引用安全
import { useTagsViewStoreWithOut } from './tagsView'

const { wsCache } = useCache()

// 會話代號：每次清理會話（登出）時遞增。非同步載入開始時記下代號，返回時代號已變，說明期間已登出
// （可能已有其他使用者重新登入），結果作廢，不再寫入使用者資訊、註冊路由或清理登入狀態
let sessionEpoch = 0

export const getSessionEpoch = (): number => sessionEpoch

export const isCurrentSession = (epoch: number): boolean => epoch === sessionEpoch

interface UserVO {
  id: number
  avatar: string
  nickname: string
  deptId: number
}

interface UserInfoVO {
  // USER 快取
  permissions: Set<string>
  roles: string[]
  isSetUser: boolean
  user: UserVO
}

export const useUserStore = defineStore('admin-user', {
  state: (): UserInfoVO => ({
    permissions: new Set<string>(),
    roles: [],
    isSetUser: false,
    user: {
      id: 0,
      avatar: '',
      nickname: '',
      deptId: 0
    }
  }),
  getters: {
    getPermissions(): Set<string> {
      return this.permissions
    },
    getRoles(): string[] {
      return this.roles
    },
    getIsSetUser(): boolean {
      return this.isSetUser
    },
    getUser(): UserVO {
      return this.user
    }
  },
  actions: {
    async setUserInfoAction() {
      if (!getAccessToken()) {
        this.resetState()
        return null
      }
      const epoch = getSessionEpoch()
      let userInfo = wsCache.get(CACHE_KEY.USER)
      if (!userInfo) {
        userInfo = await getInfo()
      } else {
        // 特殊：在有快取的情況下，進行載入。但是即使載入失敗，也不影響後續的操作，保證可以進入系統
        try {
          userInfo = await getInfo()
        } catch (error) {}
      }
      // 載入期間已登出（可能已有其他使用者登入）：丟棄舊結果，不寫入狀態與快取
      if (!isCurrentSession(epoch)) {
        throw new Error('登入會話已結束，丟棄過期的使用者資訊')
      }
      this.permissions = new Set(userInfo.permissions || []) // 兜底為 [] https://t.zsxq.com/xCJew
      this.roles = userInfo.roles
      this.user = userInfo.user
      this.isSetUser = true
      wsCache.set(CACHE_KEY.USER, userInfo)
      wsCache.set(CACHE_KEY.ROLE_ROUTERS, userInfo.menus)
    },
    async setUserAvatarAction(avatar: string) {
      const userInfo = wsCache.get(CACHE_KEY.USER)
      // NOTE: 是否需要像`setUserInfoAction`一樣判斷`userInfo != null`
      this.user.avatar = avatar
      userInfo.user.avatar = avatar
      wsCache.set(CACHE_KEY.USER, userInfo)
    },
    async setUserNicknameAction(nickname: string) {
      const userInfo = wsCache.get(CACHE_KEY.USER)
      // NOTE: 是否需要像`setUserInfoAction`一樣判斷`userInfo != null`
      this.user.nickname = nickname
      userInfo.user.nickname = nickname
      wsCache.set(CACHE_KEY.USER, userInfo)
    },
    // 登出介面失敗（如網路異常、服務不可用）時也清理本地登入態，錯誤仍拋給呼叫方
    async loginOut() {
      try {
        await loginOut()
      } finally {
        this.clearSession()
      }
    },
    // 清理本地會話：token、使用者快取與狀態、頁籤與頁面快取、選單狀態，並重設為初始靜態路由表；
    // 遞增會話代號，使進行中的載入（使用者資訊、選單路由）結果作廢
    clearSession() {
      sessionEpoch++
      removeToken()
      deleteUserCache() // 刪除使用者快取
      this.resetState()
      // 須在 resetState 之後：此時已非登入態，固定標籤一併清空
      useTagsViewStoreWithOut().delAllViews()
      usePermissionStoreWithOut().$reset()
      resetRouter()
    },
    resetState() {
      this.permissions = new Set<string>()
      this.roles = []
      this.isSetUser = false
      this.user = {
        id: 0,
        avatar: '',
        nickname: '',
        deptId: 0
      }
    }
  }
})

export const useUserStoreWithOut = () => {
  return useUserStore(store)
}
