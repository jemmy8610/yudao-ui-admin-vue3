import request from '@/config/axios'

/** 學生課程資訊 */
export interface Demo03Course {
  id?: number // 編號
  studentId?: number // 學生編號
  name?: string // 名字
  score?: number // 分數
}

/** 學生班級資訊 */
export interface Demo03Grade {
  id?: number // 編號
  studentId?: number // 學生編號
  name?: string // 名字
  teacher?: string // 班主任
}

/** 學生資訊 */
export interface Demo03Student {
  id?: number // 編號
  name?: string // 名字
  sex?: number // 性別
  birthday?: string | number // 出生日期
  description?: string // 簡介
}

// 學生 API
export const Demo03StudentApi = {
  // 查詢學生分頁
  getDemo03StudentPage: async (params: any) => {
    return await request.get({ url: `/infra/demo03-student-erp/page`, params })
  },

  // 查詢學生詳情
  getDemo03Student: async (id: number) => {
    return await request.get({ url: `/infra/demo03-student-erp/get?id=` + id })
  },

  // 新增學生
  createDemo03Student: async (data: Demo03Student) => {
    return await request.post({ url: `/infra/demo03-student-erp/create`, data })
  },

  // 修改學生
  updateDemo03Student: async (data: Demo03Student) => {
    return await request.put({ url: `/infra/demo03-student-erp/update`, data })
  },

  // 刪除學生
  deleteDemo03Student: async (id: number) => {
    return await request.delete({ url: `/infra/demo03-student-erp/delete?id=` + id })
  },

  /** 批次刪除學生 */
  deleteDemo03StudentList: async (ids: number[]) => {
    return await request.delete({
      url: `/infra/demo03-student-erp/delete-list?ids=${ids.join(',')}`
    })
  },

  // 匯出學生 Excel
  exportDemo03Student: async (params) => {
    return await request.download({ url: `/infra/demo03-student-erp/export-excel`, params })
  },

  // ==================== 子表（學生課程） ====================

  // 獲得學生課程分頁
  getDemo03CoursePage: async (params) => {
    return await request.get({ url: `/infra/demo03-student-erp/demo03-course/page`, params })
  },
  // 新增學生課程
  createDemo03Course: async (data: Demo03Course) => {
    return await request.post({ url: `/infra/demo03-student-erp/demo03-course/create`, data })
  },

  // 修改學生課程
  updateDemo03Course: async (data: Demo03Course) => {
    return await request.put({ url: `/infra/demo03-student-erp/demo03-course/update`, data })
  },

  // 刪除學生課程
  deleteDemo03Course: async (id: number) => {
    return await request.delete({ url: `/infra/demo03-student-erp/demo03-course/delete?id=` + id })
  },

  /** 批次刪除學生課程 */
  deleteDemo03CourseList: async (ids: number[]) => {
    return await request.delete({
      url: `/infra/demo03-student-erp/demo03-course/delete-list?ids=${ids.join(',')}`
    })
  },

  // 獲得學生課程
  getDemo03Course: async (id: number) => {
    return await request.get({ url: `/infra/demo03-student-erp/demo03-course/get?id=` + id })
  },

  // ==================== 子表（學生班級） ====================

  // 獲得學生班級分頁
  getDemo03GradePage: async (params) => {
    return await request.get({ url: `/infra/demo03-student-erp/demo03-grade/page`, params })
  },
  // 新增學生班級
  createDemo03Grade: async (data: Demo03Grade) => {
    return await request.post({ url: `/infra/demo03-student-erp/demo03-grade/create`, data })
  },

  // 修改學生班級
  updateDemo03Grade: async (data: Demo03Grade) => {
    return await request.put({ url: `/infra/demo03-student-erp/demo03-grade/update`, data })
  },

  // 刪除學生班級
  deleteDemo03Grade: async (id: number) => {
    return await request.delete({ url: `/infra/demo03-student-erp/demo03-grade/delete?id=` + id })
  },

  /** 批次刪除學生班級 */
  deleteDemo03GradeList: async (ids: number[]) => {
    return await request.delete({
      url: `/infra/demo03-student-erp/demo03-grade/delete-list?ids=${ids.join(',')}`
    })
  },

  // 獲得學生班級
  getDemo03Grade: async (id: number) => {
    return await request.get({ url: `/infra/demo03-student-erp/demo03-grade/get?id=` + id })
  }
}
