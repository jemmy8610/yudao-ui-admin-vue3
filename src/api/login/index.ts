import request from '@/config/axios'
import type { RegisterVO, TokenType, UserLoginVO } from './types'

export enum AuthQrcodeStatusEnum {
  WAITING = 0,
  CONFIRMED = 1
}

export interface AuthQrcodeCreateRespVO {
  qrcodeId: string
  secret: string
  qrContent: string
  expiresIn: number
}

export interface AuthQrcodePollRespVO {
  status: AuthQrcodeStatusEnum
  login?: TokenType
}

export interface SmsCodeVO {
  mobile: string
  scene: number
}

export interface SmsLoginVO {
  mobile: string
  code: string
}

// 登入
export const login = (data: UserLoginVO) => {
  return request.post({
    url: '/system/auth/login',
    data,
    headers: {
      isEncrypt: false
    }
  })
}

// 沿用登入頁已選擇的租戶，不攜帶舊登入態。
export const createQrcode = () => {
  return request.post<AuthQrcodeCreateRespVO>({
    url: '/system/auth/create-qrcode',
    headers: { isToken: false }
  })
}

export const pollQrcode = (data: { qrcodeId: string; secret: string }) => {
  return request.post<AuthQrcodePollRespVO>({
    url: '/system/auth/qrcode-login',
    data,
    headers: { isToken: false }
  })
}

// 註冊
export const register = (data: RegisterVO) => {
  return request.post({ url: '/system/auth/register', data })
}

// 使用租戶名，獲得租戶編號
export const getTenantIdByName = (name: string) => {
  return request.get({ url: '/system/tenant/get-id-by-name?name=' + name })
}

// 使用租戶域名，獲得租戶資訊
export const getTenantByWebsite = (website: string) => {
  return request.get({ url: '/system/tenant/get-by-website?website=' + website })
}

// 登出
export const loginOut = () => {
  return request.post({ url: '/system/auth/logout' })
}

// 取得使用者許可權資訊
export const getInfo = () => {
  return request.get({
    url: '/system/auth/get-permission-info',
    headers: {
      isVisitTenant: false
    }
  })
}

//取得登入驗證碼
export const sendSmsCode = (data: SmsCodeVO) => {
  return request.post({ url: '/system/auth/send-sms-code', data })
}

// 簡訊驗證碼登入
export const smsLogin = (data: SmsLoginVO) => {
  return request.post({ url: '/system/auth/sms-login', data })
}

// 社交快捷登入，使用 code 授權碼
export function socialLogin(type: string, code: string, state: string) {
  return request.post({
    url: '/system/auth/social-login',
    data: {
      type,
      code,
      state
    }
  })
}

// 社交授權的跳轉
export const socialAuthRedirect = (type: number, redirectUri: string) => {
  return request.get({
    url: '/system/auth/social-auth-redirect?type=' + type + '&redirectUri=' + redirectUri
  })
}
// 取得驗證圖片以及 token
export const getCode = (data: any) => {
  return request.postOriginal({ url: 'system/captcha/get', data })
}

// 滑動或者點選驗證
export const reqCheck = (data: any) => {
  return request.postOriginal({ url: 'system/captcha/check', data })
}

// 透過簡訊重設密碼
export const smsResetPassword = (data: any) => {
  return request.post({ url: '/system/auth/reset-password', data })
}
