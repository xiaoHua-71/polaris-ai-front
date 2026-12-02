import { ApiError } from '@/api/client'
import type {
  McpCallToolResult,
  McpExchange,
  McpInitializeResult,
  McpTool,
} from '@/types/api'

const ENDPOINT = '/api/mcp'
const PROTOCOL_VERSION = '2025-06-18'

let requestSeq = 0

function nextId(): number {
  requestSeq += 1
  return requestSeq
}

interface JsonRpcError {
  code: number
  message: string
  data?: unknown
}

interface JsonRpcMessage<T> {
  jsonrpc?: string
  id?: number | string | null
  result?: T
  error?: JsonRpcError
}

type ExchangeHandler = (exchange: McpExchange) => void

function baseHeaders(sessionId?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    // The MCP streamable HTTP server answers some calls with JSON and others with SSE.
    Accept: 'application/json, text/event-stream',
  }
  if (sessionId) headers['Mcp-Session-Id'] = sessionId
  return headers
}

// Responses arrive either as raw JSON or as an SSE frame (`event:message` + `data:{...}`).
function extractJsonBody(text: string): string | null {
  const dataLines = text
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart())
  if (dataLines.length) return dataLines.join('\n') || null
  const trimmed = text.trim()
  return trimmed.startsWith('{') ? trimmed : null
}

function parseJsonRpc<T>(text: string): JsonRpcMessage<T> {
  const payload = extractJsonBody(text)
  if (!payload) throw new ApiError('MCP 返回为空')
  try {
    return JSON.parse(payload) as JsonRpcMessage<T>
  } catch {
    throw new ApiError('MCP 返回不是合法 JSON-RPC')
  }
}

async function sendRpc<T>(
  body: Record<string, unknown>,
  method: string,
  sessionId: string | undefined,
  onExchange?: ExchangeHandler,
): Promise<{ result: T; responseSessionId: string | null }> {
  let response: Response
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: baseHeaders(sessionId),
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError('无法连接后端服务，请确认 http://localhost:8103 已启动')
  }

  const responseSessionId = response.headers.get('Mcp-Session-Id')
  const text = await response.text()

  if (!response.ok) {
    throw new ApiError(
      `MCP 请求失败（HTTP ${response.status}）`,
      response.status,
      `MCP_HTTP_${response.status}`,
    )
  }

  const message = parseJsonRpc<T>(text)
  onExchange?.({ method, request: body, response: message, at: new Date().toISOString() })

  if (message.error) {
    throw new ApiError(
      `MCP 错误（${message.error.code}）：${message.error.message}`,
      response.status,
      `MCP_${message.error.code}`,
    )
  }
  if (message.result === undefined) {
    throw new ApiError('MCP 响应缺少 result 字段')
  }
  return { result: message.result, responseSessionId }
}

async function notifyInitialized(sessionId: string): Promise<void> {
  try {
    await fetch(ENDPOINT, {
      method: 'POST',
      headers: baseHeaders(sessionId),
      body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    })
  } catch {
    // A notification has no response; a transport hiccup here is non-fatal.
  }
}

export interface McpSession {
  sessionId: string
  initialize: McpInitializeResult
}

export async function mcpInitialize(onExchange?: ExchangeHandler): Promise<McpSession> {
  const request = {
    jsonrpc: '2.0',
    id: nextId(),
    method: 'initialize',
    params: {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'polaris-web', version: '0.0.1' },
    },
  }
  const { result, responseSessionId } = await sendRpc<McpInitializeResult>(
    request,
    'initialize',
    undefined,
    onExchange,
  )
  if (!responseSessionId) {
    throw new ApiError('MCP 服务端未返回 Mcp-Session-Id，无法继续')
  }
  await notifyInitialized(responseSessionId)
  return { sessionId: responseSessionId, initialize: result }
}

export async function mcpListTools(
  sessionId: string,
  onExchange?: ExchangeHandler,
): Promise<McpTool[]> {
  const request = { jsonrpc: '2.0', id: nextId(), method: 'tools/list', params: {} }
  const { result } = await sendRpc<{ tools: McpTool[] }>(
    request,
    'tools/list',
    sessionId,
    onExchange,
  )
  return result.tools ?? []
}

export async function mcpCallTool(
  sessionId: string,
  name: string,
  args: Record<string, unknown>,
  onExchange?: ExchangeHandler,
): Promise<McpCallToolResult> {
  const request = {
    jsonrpc: '2.0',
    id: nextId(),
    method: 'tools/call',
    params: { name, arguments: args },
  }
  const { result } = await sendRpc<McpCallToolResult>(
    request,
    `tools/call · ${name}`,
    sessionId,
    onExchange,
  )
  return result
}
