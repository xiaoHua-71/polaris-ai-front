import { apiClient } from '@/api/client'
import type {
  ChatRequest,
  ChatResponse,
  ExtractRequest,
  ExtractedPerson,
  HelloResponse,
  RagRequest,
  RagResponse,
} from '@/types/api'

export async function fetchHello(): Promise<HelloResponse> {
  const { data } = await apiClient.get<HelloResponse>('/hello')
  return data
}

export async function postChat(payload: ChatRequest): Promise<ChatResponse> {
  const { data } = await apiClient.post<ChatResponse>('/chat', payload)
  return data
}

export async function postRagChat(payload: RagRequest): Promise<RagResponse> {
  const { data } = await apiClient.post<RagResponse>('/rag/chat', { message: payload.message })
  return data
}

export async function postChatTools(payload: ChatRequest): Promise<ChatResponse> {
  const { data } = await apiClient.post<ChatResponse>('/chat/tools', payload)
  return data
}

export async function postExtract(payload: ExtractRequest): Promise<ExtractedPerson> {
  const { data } = await apiClient.post<ExtractedPerson>('/chat/extract', payload)
  return data
}
