import CryptoJS from 'crypto-js'
import { JSEncrypt } from 'jsencrypt'

/**
 * API 加解密工具類
 * 支援 AES 和 RSA 加密演算法
 */

// 從環境變數取得配置
const API_ENCRYPT_ENABLE = import.meta.env.VITE_APP_API_ENCRYPT_ENABLE === 'true'
const API_ENCRYPT_HEADER = import.meta.env.VITE_APP_API_ENCRYPT_HEADER || 'X-Api-Encrypt'
const API_ENCRYPT_ALGORITHM = import.meta.env.VITE_APP_API_ENCRYPT_ALGORITHM || 'AES'
const API_ENCRYPT_REQUEST_KEY = import.meta.env.VITE_APP_API_ENCRYPT_REQUEST_KEY || '' // AES金鑰 或 RSA公鑰
const API_ENCRYPT_RESPONSE_KEY = import.meta.env.VITE_APP_API_ENCRYPT_RESPONSE_KEY || '' // AES金鑰 或 RSA私鑰

/**
 * AES 加密工具類
 */
export class AES {
  /**
   * AES 加密
   * @param data 要加密的資料
   * @param key 加密金鑰
   * @returns 加密後的字串
   */
  static encrypt(data: string, key: string): string {
    try {
      if (!key) {
        throw new Error('AES 加密金鑰不能為空')
      }
      if (key.length !== 32) {
        throw new Error(`AES 加密金鑰長度必須為 32 位，目前長度: ${key.length}`)
      }

      const keyUtf8 = CryptoJS.enc.Utf8.parse(key)
      const encrypted = CryptoJS.AES.encrypt(data, keyUtf8, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7
      })
      return encrypted.toString()
    } catch (error) {
      console.error('AES 加密失敗:', error)
      throw error
    }
  }

  /**
   * AES 解密
   * @param encryptedData 加密的資料
   * @param key 解密金鑰
   * @returns 解密後的字串
   */
  static decrypt(encryptedData: string, key: string): string {
    try {
      if (!key) {
        throw new Error('AES 解密金鑰不能為空')
      }
      if (key.length !== 32) {
        throw new Error(`AES 解密金鑰長度必須為 32 位，目前長度: ${key.length}`)
      }
      if (!encryptedData) {
        throw new Error('AES 解密資料不能為空')
      }

      const keyUtf8 = CryptoJS.enc.Utf8.parse(key)
      const decrypted = CryptoJS.AES.decrypt(encryptedData, keyUtf8, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7
      })
      const result = decrypted.toString(CryptoJS.enc.Utf8)
      if (!result) {
        throw new Error('AES 解密結果為空，可能是金鑰錯誤或資料損壞')
      }
      return result
    } catch (error) {
      console.error('AES 解密失敗:', error)
      throw error
    }
  }
}

/**
 * RSA 加密工具類
 */
export class RSA {
  /**
   * RSA 加密
   * @param data 要加密的資料
   * @param publicKey 公鑰（必需）
   * @returns 加密後的字串
   */
  static encrypt(data: string, publicKey: string): string | false {
    try {
      if (!publicKey) {
        throw new Error('RSA 公鑰不能為空')
      }

      const encryptor = new JSEncrypt()
      encryptor.setPublicKey(publicKey)
      const result = encryptor.encrypt(data)
      if (result === false) {
        throw new Error('RSA 加密失敗，可能是公鑰格式錯誤或資料過長')
      }
      return result
    } catch (error) {
      console.error('RSA 加密失敗:', error)
      throw error
    }
  }

  /**
   * RSA 解密
   * @param encryptedData 加密的資料
   * @param privateKey 私鑰（必需）
   * @returns 解密後的字串
   */
  static decrypt(encryptedData: string, privateKey: string): string | false {
    try {
      if (!privateKey) {
        throw new Error('RSA 私鑰不能為空')
      }
      if (!encryptedData) {
        throw new Error('RSA 解密資料不能為空')
      }

      const encryptor = new JSEncrypt()
      encryptor.setPrivateKey(privateKey)
      const result = encryptor.decrypt(encryptedData)
      if (result === false) {
        throw new Error('RSA 解密失敗，可能是私鑰錯誤或資料損壞')
      }
      return result
    } catch (error) {
      console.error('RSA 解密失敗:', error)
      throw error
    }
  }
}

/**
 * API 加解密主類
 */
export class ApiEncrypt {
  /**
   * 取得加密頭名稱
   */
  static getEncryptHeader(): string {
    return API_ENCRYPT_HEADER
  }

  /**
   * 加密請求資料
   * @param data 要加密的資料
   * @returns 加密後的資料
   */
  static encryptRequest(data: any): string {
    if (!API_ENCRYPT_ENABLE) {
      return data
    }

    try {
      const jsonData = typeof data === 'string' ? data : JSON.stringify(data)

      if (API_ENCRYPT_ALGORITHM.toUpperCase() === 'AES') {
        if (!API_ENCRYPT_REQUEST_KEY) {
          throw new Error('AES 請求加密金鑰未配置')
        }
        return AES.encrypt(jsonData, API_ENCRYPT_REQUEST_KEY)
      } else if (API_ENCRYPT_ALGORITHM.toUpperCase() === 'RSA') {
        if (!API_ENCRYPT_REQUEST_KEY) {
          throw new Error('RSA 公鑰未配置')
        }
        const result = RSA.encrypt(jsonData, API_ENCRYPT_REQUEST_KEY)
        if (result === false) {
          throw new Error('RSA 加密失敗')
        }
        return result
      } else {
        throw new Error(`不支援的加密演算法: ${API_ENCRYPT_ALGORITHM}`)
      }
    } catch (error) {
      console.error('請求資料加密失敗:', error)
      throw error
    }
  }

  /**
   * 解密響應資料
   * @param encryptedData 加密的響應資料
   * @returns 解密後的資料
   */
  static decryptResponse(encryptedData: string): any {
    if (!API_ENCRYPT_ENABLE) {
      return encryptedData
    }

    try {
      let decryptedData: string | false = ''
      if (API_ENCRYPT_ALGORITHM.toUpperCase() === 'AES') {
        if (!API_ENCRYPT_RESPONSE_KEY) {
          throw new Error('AES 響應解密金鑰未配置')
        }
        decryptedData = AES.decrypt(encryptedData, API_ENCRYPT_RESPONSE_KEY)
      } else if (API_ENCRYPT_ALGORITHM.toUpperCase() === 'RSA') {
        if (!API_ENCRYPT_RESPONSE_KEY) {
          throw new Error('RSA 私鑰未配置')
        }
        decryptedData = RSA.decrypt(encryptedData, API_ENCRYPT_RESPONSE_KEY)
        if (decryptedData === false) {
          throw new Error('RSA 解密失敗')
        }
      } else {
        throw new Error(`不支援的解密演算法: ${API_ENCRYPT_ALGORITHM}`)
      }

      if (!decryptedData) {
        throw new Error('解密結果為空')
      }

      // 嘗試解析為 JSON，如果失敗則返回原字串
      try {
        return JSON.parse(decryptedData)
      } catch {
        return decryptedData
      }
    } catch (error) {
      console.error('響應資料解密失敗:', error)
      throw error
    }
  }
}
