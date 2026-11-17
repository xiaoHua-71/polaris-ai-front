import { useState } from 'react'
import { Alert, Button, Card, Descriptions, Input, Space, Typography } from 'antd'
import { FileSearchOutlined } from '@ant-design/icons'
import { postExtract } from '@/api/chat'
import { ApiError, toErrorMessage } from '@/api/client'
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
  const [error, setError] = useState<string | null>(null)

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
      if (requestError instanceof ApiError && requestError.status === 422) {
        setError('模型输出无法解析，或没有抽取到任何字段（HTTP 422）')
      } else if (requestError instanceof ApiError && requestError.status === 400) {
        setError('输入不能为空，且长度不能超过 2000 字符（HTTP 400）')
      } else if (requestError instanceof ApiError && requestError.status === 500) {
        setError('抽取请求失败，请稍后重试（HTTP 500）')
      } else if (requestError instanceof ApiError && requestError.status) {
        setError(`抽取请求失败（HTTP ${requestError.status}）`)
      } else {
        setError(toErrorMessage(requestError))
      }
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
          description={error}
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
