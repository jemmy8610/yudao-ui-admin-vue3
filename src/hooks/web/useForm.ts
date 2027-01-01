import { computed, ref, toRaw, type Ref } from 'vue'

/**
 * 可選的無 UI 表單狀態 hook（名稱與匯出對齊上游 packages/hooks/src/useForm.ts，來源 c7f8db52d、14d2bec7b）
 *
 * - 不依賴任何表單元件例項，不是舊的 schema Form 註冊 hook；業務表單直接使用 el-form
 * - values / dirty / reset 只處理頂層欄位（淺複製、Object.is 比較），不做巢狀深比較
 * - 0、false 是合法的非空值；本檔案的 required 只把 null / undefined / 空白字串 / 空陣列視為空
 * - 本地保留的修復：reset 代次隔離舊驗證與提交、驗證序號單調遞增、dirty 兩側取原始物件比較
 * - 不加入自動匯入；el-form 規則中自動匯入的 required 仍來自 @/utils/formRules
 */
export type FormModel = object
export type FormField<Model extends FormModel> = Extract<keyof Model, string>
export type FormValidatorResult = string | string[] | null | undefined

export type FormValidator<Value = unknown, Model extends FormModel = FormModel> = (
  value: Value,
  values: Readonly<Model>
) => FormValidatorResult | Promise<FormValidatorResult>

export type FormRules<Model extends FormModel> = Partial<{
  [Field in FormField<Model>]:
    FormValidator<Model[Field], Model> | FormValidator<Model[Field], Model>[]
}>

export type FormErrors<Model extends FormModel> = Partial<Record<FormField<Model>, string[]>>

export type FormErrorInput<Model extends FormModel> = Partial<
  Record<FormField<Model>, string | string[] | null | undefined>
>

export interface UseFormOptions<Model extends FormModel> {
  initialValues: Model
  rules?: FormRules<Model>
}

type FieldInput<Model extends FormModel> = FormField<Model> | readonly FormField<Model>[]

const toArray = <Value>(value: Value | readonly Value[]) =>
  (Array.isArray(value) ? value : [value]) as readonly Value[]

const clone = <Model extends FormModel>(values: Model) => ({ ...values }) as Model

const message = (value: string | (() => string)) => (typeof value === 'function' ? value() : value)

/**
 * 本 hook 的必填驗證函式（與上游同名），需從 @/hooks/web/useForm 顯式匯入；
 * 與自動匯入的 @/utils/formRules required（Element Plus FormItemRule 物件）不是同一個
 */
export const required = (
  errorMessage: string | (() => string) = 'This field is required'
): FormValidator => {
  return (value) => {
    const empty =
      value == null ||
      (typeof value === 'string' && value.trim() === '') ||
      (Array.isArray(value) && value.length === 0)
    return empty ? message(errorMessage) : undefined
  }
}

export const useForm = <Model extends FormModel>(options: UseFormOptions<Model>) => {
  let initialValues = clone(options.initialValues)
  const values = ref(clone(initialValues)) as Ref<Model>
  const errors = ref<FormErrors<Model>>({}) as Ref<FormErrors<Model>>
  const touchedFields = ref<FormField<Model>[]>([]) as Ref<FormField<Model>[]>
  const validating = ref(false)
  const submitting = ref(false)
  const submitError = ref<unknown>(null)
  const submitCount = ref(0)

  // 表單代次：reset 後遞增，reset 之前開始的驗證、提交不再寫入狀態
  let epoch = 0
  let activeValidations = 0
  // 驗證序號單調遞增（reset 也不歸零），避免 reset 前的舊驗證與新驗證序號相同而覆蓋結果
  let validationSeq = 0
  const validationVersions = new Map<FormField<Model>, number>()

  const dirtyFields = computed(() => {
    const fields = new Set([
      ...Object.keys(initialValues),
      ...Object.keys(values.value)
    ] as FormField<Model>[])
    // 兩側都取原始物件再比較：初始值為 reactive 時，同一引用不被誤判為已修改
    return [...fields].filter(
      (field) => !Object.is(toRaw(values.value[field]), toRaw(initialValues[field]))
    )
  })
  const dirty = computed(() => dirtyFields.value.length > 0)
  const hasErrors = computed(() =>
    (Object.values(errors.value) as Array<string[] | undefined>).some(
      (messages) => messages && messages.length > 0
    )
  )

  const setValue = <Field extends FormField<Model>>(field: Field, value: Model[Field]) => {
    values.value[field] = value
  }

  const setValues = (nextValues: Partial<Model>) => {
    Object.assign(values.value, nextValues)
  }

  const touch = (fields: FieldInput<Model>) => {
    touchedFields.value = [
      ...new Set([...touchedFields.value, ...toArray(fields)])
    ] as FormField<Model>[]
  }

  const clearErrors = (fields?: FieldInput<Model>) => {
    if (!fields) {
      errors.value = {}
      return
    }

    const nextErrors = { ...errors.value }
    toArray(fields).forEach((field) => delete nextErrors[field])
    errors.value = nextErrors
  }

  const setErrors = (nextErrors: FormErrorInput<Model>) => {
    const merged = { ...errors.value }
    for (const field of Object.keys(nextErrors) as FormField<Model>[]) {
      const fieldMessages = nextErrors[field] as string | string[] | null | undefined
      if (fieldMessages == null || fieldMessages.length === 0) delete merged[field]
      else merged[field] = typeof fieldMessages === 'string' ? [fieldMessages] : fieldMessages
    }
    errors.value = merged
  }

  const validateField = async (field: FormField<Model>) => {
    touch(field)
    const configured = options.rules?.[field]
    const validators = configured
      ? (toArray(configured) as readonly FormValidator<Model[typeof field], Model>[])
      : []
    const currentEpoch = epoch
    const version = ++validationSeq
    validationVersions.set(field, version)
    activeValidations += 1
    validating.value = true

    const fieldErrors: string[] = []
    try {
      for (const validator of validators) {
        try {
          const result = await validator(values.value[field], values.value)
          if (result) fieldErrors.push(...toArray(result))
        } catch (error) {
          fieldErrors.push(error instanceof Error ? error.message : String(error))
        }
      }

      // 只有該欄位最新一次、且 reset 之後開始的驗證可以寫入錯誤
      if (currentEpoch === epoch && validationVersions.get(field) === version) {
        setErrors({ [field]: fieldErrors } as FormErrorInput<Model>)
      }
      return fieldErrors.length === 0
    } finally {
      // reset 已清零計數，舊驗證結束時不再改動
      if (currentEpoch === epoch) {
        activeValidations -= 1
        validating.value = activeValidations > 0
      }
    }
  }

  const validate = async () => {
    const fields = Object.keys(options.rules ?? {}) as FormField<Model>[]
    const results = await Promise.all(fields.map(validateField))
    return results.every(Boolean)
  }

  // 同一時間只允許一次提交；reset 後舊提交的結果、錯誤與結束狀態不影響新的提交
  const submit = async <Result>(handler: (formValues: Model) => Promise<Result> | Result) => {
    if (submitting.value) return undefined

    const currentEpoch = epoch
    submitting.value = true
    submitError.value = null
    submitCount.value += 1
    try {
      if (!(await validate())) return undefined
      if (currentEpoch !== epoch) return undefined
      return await handler(clone(values.value))
    } catch (error) {
      if (currentEpoch === epoch) submitError.value = error
      throw error
    } finally {
      if (currentEpoch === epoch) submitting.value = false
    }
  }

  const reset = (nextValues?: Model) => {
    epoch += 1
    if (nextValues) initialValues = clone(nextValues)
    values.value = clone(initialValues)
    errors.value = {}
    touchedFields.value = []
    submitError.value = null
    submitting.value = false
    activeValidations = 0
    validating.value = false
    validationVersions.clear()
  }

  return {
    state: {
      values,
      errors,
      touchedFields,
      dirtyFields,
      dirty,
      hasErrors,
      validating,
      submitting,
      submitError,
      submitCount
    },
    actions: {
      setValue,
      setValues,
      setErrors,
      clearErrors,
      touch,
      validateField,
      validate,
      submit,
      reset
    }
  }
}
