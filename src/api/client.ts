import axios from 'axios'
import type { ApiErrorResponse } from '@/types/api'

export class ApiError extends Error {
  readonly status?: number
  readonly code?: string
  readonly traceId?: string

  constructor(message: string, status?: number, code?: string, traceId?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.traceId = traceId ?? undefined
  }
}

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 60_000,
  headers: { 'Content-Type': 'application/json' },
})

function extractMessage(data: unknown): string | null {
  if (typeof data === 'string' && data.trim()) return data
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>
    for (const key of ['message', 'error', 'detail']) {
      const value = record[key]
      if (typeof value === 'string' && value.trim()) return value
    }
  }
  return null
}

export function extractApiError(data: unknown): ApiErrorResponse | null {
  if (!data || typeof data !== 'object') return null
  const record = data as Record<string, unknown>
  if (typeof record.message !== 'string') return null
  return {
    code: typeof record.code === 'string' ? record.code : 'UNKNOWN',
    message: record.message,
    traceId: typeof record.traceId === 'string' ? record.traceId : null,
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status: number | undefined = error.response?.status
    const apiError = extractApiError(error.response?.data)
    const detail = apiError?.message ?? extractMessage(error.response?.data)
    const backendUnavailable = status === 502 && !detail
    const fallback = backendUnavailable || !error.response
      ? '无法连接后端服务，请确认 http://localhost:8103 已启动'
      : `请求失败（HTTP ${status ?? '未知'}）`
    return Promise.reject(new ApiError(detail ?? fallback, status, apiError?.code, apiError?.traceId ?? undefined))
  },
)

export interface ErrorDetails {
  message: string
  traceId?: string
  code?: string
}

export function describeError(error: unknown): ErrorDetails {
  if (error instanceof ApiError) {
    return { message: error.message, traceId: error.traceId, code: error.code }
  }
  return { message: error instanceof Error ? error.message : '发生未知错误' }
}

export function toErrorMessage(error: unknown): string {
  return describeError(error).message
}
