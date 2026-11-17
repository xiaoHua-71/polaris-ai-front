import { useEffect, useRef, useState } from 'react'
import { Alert, Avatar, Button, Input, Space, Typography } from 'antd'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  ClearOutlined,
  RobotOutlined,
  SendOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { postChatTools } from '@/api/chat'
import { ApiError, toErrorMessage } from '@/api/client'
import type { ChatRole } from '@/types/api'

const SUGGESTIONS = [
  '现在上海几点了？',
  '帮我算一下 (12+3)*4',
  '现在纽约几点？再把当前年份乘以 2。',
]

interface Message {
  id: string
  role: ChatRole
  content: string
}

let messageSeq = 0

function createMessage(role: ChatRole, content: string): Message {
  messageSeq += 1
  return { id: `${role}-${Date.now()}-${messageSeq}`, role, content }
}

function getRequestErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status) {
    if (error.status === 400) return '输入不能为空或过长，请检查后重试（HTTP 400）'
    if (error.status === 422) return '请求未能处理，请修改问题后重试（HTTP 422）'
    if (error.status === 500) return '工具对话请求失败，请稍后重试（HTTP 500）'
    return `工具对话请求失败（HTTP ${error.status}）`
  }
  return toErrorMessage(error)
}

export default function ToolChatPage() {
  const [conversationId, setConversationId] = useState(() => crypto.randomUUID())
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const streamRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = streamRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages, sending])

  const submit = async (content = draft) => {
    const text = content.trim()
    if (!text || sending) return
    setDraft('')
    setError(null)
    setMessages((prev) => [...prev, createMessage('user', text)])
    setSending(true)
    try {
      const { content: answer } = await postChatTools({ message: text, conversationId })
      setMessages((prev) => [...prev, createMessage('assistant', answer)])
    } catch (requestError) {
      setError(getRequestErrorMessage(requestError))
    } finally {
      setSending(false)
    }
  }

  const newConversation = () => {
    if (sending) return
    setConversationId(crypto.randomUUID())
    setMessages([])
    setError(null)
  }

  return (
    <section className="chat-page">
      <div className="page-toolbar">
        <div>
          <Typography.Title level={4}>工具对话</Typography.Title>
          <Typography.Text type="secondary">
            POST /api/chat/tools · 模型自主调用工具 · 同步返回
          </Typography.Text>
        </div>
        {messages.length > 0 && (
          <Button icon={<ClearOutlined />} onClick={newConversation} disabled={sending}>
            新会话
          </Button>
        )}
      </div>

      <div className="chat-stream" ref={streamRef}>
        {messages.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">
              <RobotOutlined />
            </div>
            <Typography.Title level={3}>让北极星用工具回答</Typography.Title>
            <Typography.Paragraph type="secondary">
              时间查询和算术计算会由模型自主决定是否调用；工具异常会降级为回答中的说明。
            </Typography.Paragraph>
            <Space wrap className="chat-suggestions">
              {SUGGESTIONS.map((item) => (
                <Button key={item} onClick={() => void submit(item)}>
                  {item}
                </Button>
              ))}
            </Space>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <article
                key={message.id}
                className={`chat-message chat-message--${message.role}`}
              >
                <Avatar
                  className="chat-avatar"
                  icon={message.role === 'user' ? <UserOutlined /> : <RobotOutlined />}
                />
                <div className="chat-bubble">
                  {message.role === 'assistant' ? (
                    <div className="chat-markdown">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <Typography.Text className="chat-content">
                      {message.content}
                    </Typography.Text>
                  )}
                </div>
              </article>
            ))}
            {sending && (
              <article className="chat-message chat-message--assistant">
                <Avatar className="chat-avatar" icon={<RobotOutlined />} />
                <div className="chat-bubble">
                  <div className="chat-bubble--loading" aria-label="正在调用工具">
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </div>
                </div>
              </article>
            )}
          </>
        )}
      </div>

      {error && (
        <Alert
          className="chat-error"
          type="error"
          showIcon
          closable
          message="请求失败"
          description={error}
          onClose={() => setError(null)}
        />
      )}

      <div className="chat-composer">
        <Input.TextArea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="试试需要实时信息或计算的问题，Enter 发送，Shift + Enter 换行"
          autoSize={{ minRows: 2, maxRows: 6 }}
          variant="borderless"
          disabled={sending}
          onPressEnter={(event) => {
            if (!event.shiftKey) {
              event.preventDefault()
              void submit()
            }
          }}
        />
        <div className="chat-composer-bar">
          <Typography.Text type="secondary">工具：getCurrentTime · calculate</Typography.Text>
          <Button
            type="primary"
            icon={<SendOutlined />}
            loading={sending}
            disabled={!sending && !draft.trim()}
            onClick={() => void submit()}
          >
            发送
          </Button>
        </div>
      </div>
    </section>
  )
}
