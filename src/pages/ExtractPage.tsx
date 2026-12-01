import { useState } from 'react'
import { Alert, Button, Card, Descriptions, Input, Space, Typography } from 'antd'
import { FileSearchOutlined } from '@ant-design/icons'
import { postExtract } from '@/api/chat'
import { describeError } from '@/api/client'
import type { ErrorDetails } from '@/api/client'
import type { ExtractedPerson } from '@/types/api'

const SAMPLES = [
  '张三今年30岁，在杭州做后端工程师。',
  '李四昨天来过。',
  '周末和朋友去爬山了。',
]

function display(value: string | number | null): string {
  return value === null || value === '' ? '未提取' : String(value)
}

export default function ExtractPage() {
  const [message, setMessage] = useState('')
  const [result, setResult] = useState<ExtractedPerson | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ErrorDetails | null>(null)

  const submit = async (content = message) => {
    const text = content.trim()
    if (!text || loading) return
    setMessage(text)
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      setResult(await postExtract({ message: text }))
    } catch (requestError) {
      setError(describeError(requestError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="chat-page extract-page">
      <div className="page-toolbar">
        <div>
          <Typography.Title level={4}>结构化抽取</Typography.Title>
          <Typography.Text type="secondary">
            POST /api/chat/extract · 同步 · 无记忆 · 缺失字段为 null
          </Typography.Text>
        </div>
      </div>

      <div className="extract-form">
        <Input.TextArea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="输入一段包含人物信息的文本，例如：张三今年30岁，在杭州做后端工程师。"
          autoSize={{ minRows: 4, maxRows: 10 }}
          maxLength={2000}
          showCount
          disabled={loading}
        />
        <div className="extract-actions">
          <Space wrap>
            {SAMPLES.map((sample) => (
              <Button key={sample} size="small" onClick={() => void submit(sample)} disabled={loading}>
                {sample}
              </Button>
            ))}
          </Space>
          <Button
            type="primary"
            icon={<FileSearchOutlined />}
            loading={loading}
            disabled={!message.trim()}
            onClick={() => void submit()}
          >
            抽取
          </Button>
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          closable
          message="抽取失败"
          description={<ErrorDescription message={error.message} traceId={error.traceId} />}
          onClose={() => setError(null)}
        />
      )}

      {result && (
        <Card className="extract-result" title="抽取结果" size="small">
          <Descriptions
            column={2}
            size="small"
            items={[
              { key: 'name', label: '姓名', children: display(result.name) },
              { key: 'age', label: '年龄', children: display(result.age) },
              { key: 'city', label: '城市', children: display(result.city) },
              { key: 'occupation', label: '职业', children: display(result.occupation) },
            ]}
          />
          <Typography.Text type="secondary">原始 JSON</Typography.Text>
          <pre className="extract-json">{JSON.stringify(result, null, 2)}</pre>
        </Card>
      )}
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
