const download0 = (data: Blob, fileName: string, mineType: string) => {
  // 建立 blob
  const blob = new Blob([data], { type: mineType })
  // 建立 href 超連結，點選進行下載
  window.URL = window.URL || window.webkitURL
  const href = URL.createObjectURL(blob)
  const downA = document.createElement('a')
  downA.href = href
  downA.download = fileName
  downA.click()
  // 銷燬超連線
  window.URL.revokeObjectURL(href)
}

const download = {
  // 下載檔案方法
  file: (data: Blob, fileName: string, mineType = 'application/octet-stream') => {
    download0(data, fileName, mineType)
  },
  // 下載 Excel 方法
  excel: (data: Blob, fileName: string) => {
    download0(data, fileName, 'application/vnd.ms-excel')
  },
  // 下載 Word 方法
  word: (data: Blob, fileName: string) => {
    download0(data, fileName, 'application/msword')
  },
  // 下載 Zip 方法
  zip: (data: Blob, fileName: string) => {
    download0(data, fileName, 'application/zip')
  },
  // 下載 Html 方法
  html: (data: Blob, fileName: string) => {
    download0(data, fileName, 'text/html')
  },
  // 下載 Markdown 方法
  markdown: (data: Blob, fileName: string) => {
    download0(data, fileName, 'text/markdown')
  },
  // 下載 Json 方法
  json: (data: Blob, fileName: string) => {
    download0(data, fileName, 'application/json')
  },
  // 下載 PPTX 方法
  pptx: (data: Blob, fileName: string) => {
    download0(
      data,
      fileName,
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    )
  },
  // 下載 PDF 方法
  pdf: (data: Blob, fileName: string) => {
    download0(data, fileName, 'application/pdf')
  },
  // 下載圖片（允許跨域）
  image: ({
    url,
    canvasWidth,
    canvasHeight,
    drawWithImageSize = true
  }: {
    url: string
    canvasWidth?: number // 指定畫布寬度
    canvasHeight?: number // 指定畫布高度
    drawWithImageSize?: boolean // 將圖片繪製在畫布上時帶上圖片的寬高值, 預設是要帶上的
  }) => {
    const image = new Image()
    image.setAttribute('crossOrigin', 'anonymous') // 跨域圖片按 CORS 載入，否則畫布被汙染、無法匯出
    image.src = url
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = canvasWidth || image.width
      canvas.height = canvasHeight || image.height
      const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
      if (drawWithImageSize) {
        ctx.drawImage(image, 0, 0, image.width, image.height)
      } else {
        ctx.drawImage(image, 0, 0)
      }
      const url = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      a.download = 'image.png'
      a.click()
    }
  },
  // 下載 Base64 圖片（將 base64 轉為檔案並觸發下載）
  base64Image: (base64: string, fileName: string) => {
    const file = download.base64ToFile(base64, fileName)
    download0(file, file.name, file.type)
  },
  base64ToFile: (base64: any, fileName: string) => {
    // 將base64按照 , 進行分割 將字首  與後續內容分隔開
    const data = base64.split(',')
    // 利用正規表示式 從字首中取得圖片的型別資訊（image/png、image/jpeg、image/webp等）
    const type = data[0].match(/:(.*?);/)[1]
    // 從圖片的型別資訊中 取得具體的檔案格式字尾（png、jpeg、webp）
    const suffix = type.split('/')[1]
    // 使用atob()對base64資料進行解碼  結果是一個檔案資料流 以字串的格式輸出
    const bstr = window.atob(data[1])
    // 取得解碼結果字串的長度
    let n = bstr.length
    // 根據解碼結果字串的長度建立一個等長的整形數字陣列
    // 但在建立時 所有元素初始值都為 0
    const u8arr = new Uint8Array(n)
    // 將整形陣列的每個元素填充為解碼結果字串對應位置字元的UTF-16 編碼單元
    while (n--) {
      // charCodeAt()：取得給定索引處字元對應的 UTF-16 程式碼單元
      u8arr[n] = bstr.charCodeAt(n)
    }

    // 將File檔案物件返回給方法的呼叫者
    return new File([u8arr], `${fileName}.${suffix}`, {
      type: type
    })
  }
}

export default download
