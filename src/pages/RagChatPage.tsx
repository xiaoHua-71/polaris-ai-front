import { useEffect, useRef, useState } from 'react'
import { Alert, Avatar, Button, Input, Space, Tag, Typography } from 'antd'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ClearOutlined, ReadOutlined, RobotOutlined, SendOutlined, UserOutlined } from '@ant-design/icons'
import { postRagChat } from '@/api/chat'
import { describeError } from '@/api/client'
import type { ErrorDetails } from '@/api/client'
import type { RagSource } from '@/types/api'

interface RagMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: RagSource[]
}

export default function RagChatPage() {
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<RagMessage[]>([])
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<ErrorDetails | null>(null)
  const streamRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = streamRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages, sending])

  const submit = async () => {
    const message = draft.trim()
    if (!message || sending) return
    setSending(true)
    setError(null)
    try {
      const response = await postRagChat({ message })
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: 'user', content: message },
        { id: crypto.randomUUID(), role: 'assistant', content: response.content ?? '', sources: response.sources ?? [] },
      ])
      setDraft('')
    } catch (requestError) {
      setError(describeError(requestError))
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="chat-page">
      <div className="page-toolbar">
        <div>
          <Typography.Title level={4}>知识库问答</Typography.Title>
          <Typography.Text type="secondary">
            POST /api/rag/chat · 同步检索生成 · 回答只基于本地知识库；找不到资料时会说明不知道
          </Typography.Text>
        </div>
        {messages.length > 0 && (
          <Button icon={<ClearOutlined />} disabled={sending} onClick={() => { setMessages([]); setError(null) }}>
            清空对话
          </Button>
        )}
      </div>

      <div className="chat-stream" ref={streamRef}>
        {messages.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-empty-icon"><ReadOutlined /></div>
            <Typography.Title level={3}>向本地知识库提问</Typography.Title>
            <Typography.Paragraph type="secondary">
              每次提问独立检索，不会关联此前对话。回答下方会列出命中的资料来源。
            </Typography.Paragraph>
          </div>
        ) : messages.map((message) => (
          <article key={message.id} className={`chat-message chat-message--${message.role}`}>
            <Avatar className="chat-avatar" icon={message.role === 'user' ? <UserOutlined /> : <RobotOutlined />} />
            <div className="chat-bubble">
              {message.role === 'assistant' ? (
                <>
                  {message.content ? (
                    <div className="chat-markdown"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown></div>
                  ) : <Typography.Text type="secondary">未返回内容</Typography.Text>}
                  {message.sources?.length ? (
                    <div className="rag-sources">
                      <Typography.Text strong>来源（{message.sources.length}）</Typography.Text>
                      <div className="rag-source-list">
                        {message.sources.map((source, index) => (
                          <div className="rag-source" key={`${source.source}-${source.chunkIndex}-${index}`}>
                            <Typography.Text strong>{source.title || source.source || '未知来源'}</Typography.Text>
                            <div className="rag-source-meta">
                              {source.source && <Tag>{source.source}</Tag>}
                              {source.chunkIndex != null && <Tag>切片 {source.chunkIndex}</Tag>}
                              {source.score != null && <Tag color="blue">相似度 {(source.score * 100).toFixed(1)}%</Tag>}
                            </div>
                          </div>
                        ))}
                      </div>
                      {message.sources.some((source) => source.score != null) && (
                        <Typography.Text type="secondary" className="rag-score-note">相似度仅用于检索排序，不代表置信度。</Typography.Text>
                      )}
                    </div>
                  ) : <Typography.Text type="secondary" className="rag-no-sources">未检索到资料</Typography.Text>}
                </>
              ) : <Typography.Text className="chat-content">{message.content}</Typography.Text>}
            </div>
          </article>
        ))}
        {sending && <div className="rag-loading"><span className="typing-dot" /><Typography.Text type="secondary">检索并生成中…</Typography.Text></div>}
      </div>

      {error && (
        <Alert
          className="chat-error"
          type="error"
          showIcon
          closable
          message="请求失败"
          description={<ErrorDescription message={error.message} traceId={error.traceId} />}
          onClose={() => setError(null)}
        />
      )}

      <div className="chat-composer">
        <Input.TextArea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="输入问题（最多 2000 字符），Enter 发送，Shift + Enter 换行"
          maxLength={2000}
          showCount
          autoSize={{ minRows: 2, maxRows: 6 }}
          variant="borderless"
          disabled={sending}
          onPressEnter={(event) => { if (!event.shiftKey) { event.preventDefault(); void submit() } }}
        />
        <div className="chat-composer-bar">
          <Typography.Text type="secondary">RAG · 无多轮记忆</Typography.Text>
          <Space><Button type="primary" icon={<SendOutlined />} disabled={sending || !draft.trim()} loading={sending} onClick={() => void submit()}>{sending ? '检索中' : '发送'}</Button></Space>
        </div>
      </div>
    </section>
  )
}

function ErrorDescription({ message, traceId }: { message: string; traceId?: string }) {
  return (
    <>
      <div>{message}</div>
      {traceId && <Typography.Text type="secondary" className="error-trace-id">traceId: {traceId}</Typography.Text>}
    </>
  )
}
