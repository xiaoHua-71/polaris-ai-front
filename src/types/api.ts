export interface HelloResponse {
  app: string
  message: string
}

export interface ApiErrorResponse {
  code: string
  message: string
  traceId?: string | null
}

export interface ChatRequest {
  message: string
  conversationId: string
}

export interface ChatResponse {
  content: string
}

export interface RagRequest {
  message: string
}

export interface RagSource {
  source: string
  title: string
  chunkIndex: number | null
  score: number | null
}

export interface RagResponse {
  content: string
  sources: RagSource[]
}

export interface ExtractRequest {
  message: string
}

export interface ExtractedPerson {
  name: string | null
  age: number | null
  city: string | null
  occupation: string | null
}

export interface ChatStreamDelta {
  content: string
}

export interface ChatStreamDone {
  conversationId: string
}

export interface ChatStreamError {
  message: string
}

export type ChatRole = 'user' | 'assistant'

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  createdAt: string
}
