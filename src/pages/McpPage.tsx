import { useMemo, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Collapse,
  Descriptions,
  Empty,
  Input,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import {
  ApiOutlined,
  DisconnectOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { describeError } from '@/api/client'
import type { ErrorDetails } from '@/api/client'
import { mcpCallTool, mcpInitialize, mcpListTools } from '@/api/mcp'
import type { McpSession } from '@/api/mcp'
import type { McpCallToolResult, McpExchange, McpTool } from '@/types/api'

interface ToolState {
  loading: boolean
  result?: McpCallToolResult
  error?: ErrorDetails
}

function defaultInput(toolName: string, property: string): string {
  if (toolName === 'getCurrentTime' && property === 'zoneId') return 'Asia/Shanghai'
  if (toolName === 'calculate' && property === 'expression') return '(12+3)*4'
  return ''
}

function resultText(result: McpCallToolResult): string {
  return result.content
    .map((item) => (typeof item.text === 'string' ? item.text : ''))
    .filter(Boolean)
    .join('\n')
}

export default function McpPage() {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected'>('idle')
  const [session, setSession] = useState<McpSession | null>(null)
  const [tools, setTools] = useState<McpTool[]>([])
  const [error, setError] = useState<ErrorDetails | null>(null)
  const [inputs, setInputs] = useState<Record<string, Record<string, string>>>({})
  const [toolStates, setToolStates] = useState<Record<string, ToolState>>({})
  const [exchanges, setExchanges] = useState<McpExchange[]>([])

  const recordExchange = (exchange: McpExchange) => {
    setExchanges((prev) => [exchange, ...prev])
  }

  const connect = async () => {
    if (status === 'connecting') return
    setStatus('connecting')
    setError(null)
    setSession(null)
    setTools([])
    setToolStates({})
    try {
      const nextSession = await mcpInitialize(recordExchange)
      const nextTools = await mcpListTools(nextSession.sessionId, recordExchange)
      const initialInputs: Record<string, Record<string, string>> = {}
      for (const tool of nextTools) {
        const values: Record<string, string> = {}
        for (const property of Object.keys(tool.inputSchema?.properties ?? {})) {
          values[property] = defaultInput(tool.name, property)
        }
        initialInputs[tool.name] = values
      }
      setSession(nextSession)
      setTools(nextTools)
      setInputs(initialInputs)
      setStatus('connected')
    } catch (connectError) {
      setError(describeError(connectError))
      setStatus('idle')
    }
  }

  const disconnect = () => {
    setSession(null)
    setTools([])
    setToolStates({})
    setError(null)
    setStatus('idle')
  }

  const callTool = async (tool: McpTool) => {
    if (!session) return
    const values = inputs[tool.name] ?? {}
    const args: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(values)) {
      const trimmed = value.trim()
      if (trimmed) args[key] = trimmed
    }
    setToolStates((prev) => ({ ...prev, [tool.name]: { loading: true } }))
    try {
      const result = await mcpCallTool(session.sessionId, tool.name, args, recordExchange)
      setToolStates((prev) => ({ ...prev, [tool.name]: { loading: false, result } }))
    } catch (callError) {
      setToolStates((prev) => ({
        ...prev,
        [tool.name]: { loading: false, error: describeError(callError) },
      }))
    }
  }

  const logItems = useMemo(
    () =>
      exchanges.map((exchange, index) => ({
        key: `${exchange.at}-${index}`,
        label: (
          <Space size={8}>
            <Tag color="blue">{exchange.method}</Tag>
            <Typography.Text type="secondary">
              {new Date(exchange.at).toLocaleTimeString()}
            </Typography.Text>
          </Space>
        ),
        children: (
          <div className="mcp-log-body">
            <Typography.Text strong>请求</Typography.Text>
            <pre className="mcp-code">{JSON.stringify(exchange.request, null, 2)}</pre>
            <Typography.Text strong>响应</Typography.Text>
            <pre className="mcp-code">{JSON.stringify(exchange.response, null, 2)}</pre>
          </div>
        ),
      })),
    [exchanges],
  )

  return (
    <section className="mcp-page">
      <div className="page-toolbar">
        <div>
          <Typography.Title level={4}>MCP 工具调用</Typography.Title>
          <Typography.Text type="secondary">
            POST /api/mcp · streamable HTTP · JSON-RPC 2.0 · 复用 M5 的两个只读工具
          </Typography.Text>
        </div>
        <Space>
          {session && (
            <Button icon={<DisconnectOutlined />} onClick={disconnect}>
              断开
            </Button>
          )}
          <Button
            type="primary"
            icon={<ApiOutlined />}
            loading={status === 'connecting'}
            onClick={() => void connect()}
          >
            {session ? '重新连接' : '连接 MCP 服务端'}
          </Button>
        </Space>
      </div>

      {error && (
        <Alert
          className="mcp-error"
          type="error"
          showIcon
          closable
          message="MCP 连接失败"
          description={<ErrorDescription message={error.message} traceId={error.traceId} />}
          onClose={() => setError(null)}
        />
      )}

      {!session ? (
        <div className="mcp-empty">
          <Empty
            image={<ApiOutlined className="mcp-empty-icon" />}
            description={
              <Typography.Paragraph type="secondary">
                点击「连接 MCP 服务端」完成 initialize 握手，随后 tools/list 拉取工具列表。
                页面用原生 fetch 直接调用 MCP 协议端点，可展开下方日志查看完整 JSON-RPC 交换。
              </Typography.Paragraph>
            }
          >
            {status === 'connecting' && <Spin />}
          </Empty>
        </div>
      ) : (
        <div className="mcp-stack">
          <Card title="连接信息" className="mcp-card">
            <Descriptions
              column={2}
              items={[
                {
                  key: 'server',
                  label: '服务端',
                  children: `${session.initialize.serverInfo.name} v${session.initialize.serverInfo.version}`,
                },
                {
                  key: 'protocol',
                  label: '协议版本',
                  children: session.initialize.protocolVersion,
                },
                {
                  key: 'session',
                  label: '会话 ID',
                  children: <Typography.Text code>{session.sessionId.slice(0, 8)}…</Typography.Text>,
                },
                {
                  key: 'tools',
                  label: '工具数',
                  children: tools.length,
                },
              ]}
            />
            {session.initialize.instructions && (
              <Typography.Paragraph type="secondary" className="mcp-instructions">
                {session.initialize.instructions}
              </Typography.Paragraph>
            )}
          </Card>

          <Card title={`工具（${tools.length}）`} className="mcp-card">
            <div className="mcp-tool-list">
              {tools.map((tool) => {
                const state = toolStates[tool.name]
                const properties = Object.entries(tool.inputSchema?.properties ?? {})
                const required = new Set(tool.inputSchema?.required ?? [])
                return (
                  <div className="mcp-tool" key={tool.name}>
                    <div className="mcp-tool-head">
                      <Typography.Text strong>{tool.name}</Typography.Text>
                      {tool.description && (
                        <Typography.Text type="secondary" className="mcp-tool-desc">
                          {tool.description}
                        </Typography.Text>
                      )}
                    </div>

                    {properties.length > 0 && (
                      <div className="mcp-tool-form">
                        {properties.map(([property, schema]) => (
                          <label className="mcp-field" key={property}>
                            <span className="mcp-field-label">
                              {property}
                              {required.has(property) && <Typography.Text type="danger"> *</Typography.Text>}
                              {schema.type && <Tag>{schema.type}</Tag>}
                            </span>
                            <Input
                              value={inputs[tool.name]?.[property] ?? ''}
                              placeholder={schema.description}
                              onChange={(event) =>
                                setInputs((prev) => ({
                                  ...prev,
                                  [tool.name]: {
                                    ...(prev[tool.name] ?? {}),
                                    [property]: event.target.value,
                                  },
                                }))
                              }
                              onPressEnter={() => void callTool(tool)}
                            />
                          </label>
                        ))}
                      </div>
                    )}

                    <Button
                      type="primary"
                      ghost
                      icon={<ThunderboltOutlined />}
                      loading={state?.loading}
                      onClick={() => void callTool(tool)}
                    >
                      调用 tools/call
                    </Button>

                    {state?.error && (
                      <Alert
                        className="mcp-tool-result"
                        type="error"
                        showIcon
                        message="调用失败"
                        description={<ErrorDescription message={state.error.message} traceId={state.error.traceId} />}
                      />
                    )}

                    {state?.result && (
                      <div className="mcp-tool-result">
                        <Space size={8}>
                          <Tag color={state.result.isError ? 'red' : 'green'}>
                            {state.result.isError ? 'isError' : 'ok'}
                          </Tag>
                          <Typography.Text type="secondary">
                            {state.result.content.length} 条 content
                          </Typography.Text>
                        </Space>
                        <pre className="mcp-code mcp-result-text">{resultText(state.result)}</pre>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </Card>

          <Card
            title={`JSON-RPC 交换日志（${exchanges.length}）`}
            className="mcp-card"
            extra={
              exchanges.length > 0 && (
                <Button size="small" onClick={() => setExchanges([])}>
                  清空
                </Button>
              )
            }
          >
            {exchanges.length === 0 ? (
              <Typography.Text type="secondary">发起一次调用后，这里会显示请求与响应。</Typography.Text>
            ) : (
              <Collapse accordion items={logItems} />
            )}
          </Card>
        </div>
      )}
    </section>
  )
}

function ErrorDescription({ message, traceId }: { message: string; traceId?: string }) {
  return (
    <>
      <div>{message}</div>
      {traceId && (
        <Typography.Text type="secondary" className="error-trace-id">
          traceId: {traceId}
        </Typography.Text>
      )}
    </>
  )
}
