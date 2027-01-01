export type UserLoginVO = {
  username: string
  password: string
  captchaVerification: string
  socialType?: string
  socialCode?: string
  socialState?: string
}

export type TokenType = {
  id: number // 編號
  accessToken: string // 訪問權杖
  refreshToken: string // 重新整理權杖
  userId: number // 使用者編號
  userType: number //使用者型別
  clientId: string //客戶端編號
  expiresTime: number //過期時間
}

export type UserVO = {
  id: number
  username: string
  nickname: string
  deptId: number
  email: string
  mobile: string
  sex: number
  avatar: string
  loginIp: string
  loginDate: string
}

export type RegisterVO = {
  tenantName: string
  username: string
  password: string
  captchaVerification: string
}
