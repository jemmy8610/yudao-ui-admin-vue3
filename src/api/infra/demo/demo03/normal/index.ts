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
  demo03courses?: Demo03Course[]
  demo03grade?: Demo03Grade
}

// 學生 API
export const Demo03StudentApi = {
  // 查詢學生分頁
  getDemo03StudentPage: async (params: any) => {
    return await request.get({ url: `/infra/demo03-student-normal/page`, params })
  },

  // 查詢學生詳情
  getDemo03Student: async (id: number) => {
    return await request.get({ url: `/infra/demo03-student-normal/get?id=` + id })
  },

  // 新增學生
  createDemo03Student: async (data: Demo03Student) => {
    return await request.post({ url: `/infra/demo03-student-normal/create`, data })
  },

  // 修改學生
  updateDemo03Student: async (data: Demo03Student) => {
    return await request.put({ url: `/infra/demo03-student-normal/update`, data })
  },

  // 刪除學生
  deleteDemo03Student: async (id: number) => {
    return await request.delete({ url: `/infra/demo03-student-normal/delete?id=` + id })
  },

  /** 批次刪除學生 */
  deleteDemo03StudentList: async (ids: number[]) => {
    return await request.delete({
      url: `/infra/demo03-student-normal/delete-list?ids=${ids.join(',')}`
    })
  },

  // 匯出學生 Excel
  exportDemo03Student: async (params) => {
    return await request.download({ url: `/infra/demo03-student-normal/export-excel`, params })
  },

  // ==================== 子表（學生課程） ====================

  // 獲得學生課程列表
  getDemo03CourseListByStudentId: async (studentId) => {
    return await request.get({
      url: `/infra/demo03-student-normal/demo03-course/list-by-student-id?studentId=` + studentId
    })
  },

  // ==================== 子表（學生班級） ====================

  // 獲得學生班級
  getDemo03GradeByStudentId: async (studentId) => {
    return await request.get({
      url: `/infra/demo03-student-normal/demo03-grade/get-by-student-id?studentId=` + studentId
    })
  }
}
