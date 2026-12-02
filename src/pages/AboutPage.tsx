import { Card, Descriptions, Space, Tag, Timeline, Typography } from 'antd'

const FRONTEND_STACK = ['React 19', 'TypeScript 7', 'Vite 8', 'Ant Design 6', 'React Router 7', 'Axios', 'Zustand']
const BACKEND_STACK = ['Spring Boot 4.1.2', 'Spring AI 2.0.2', 'DeepSeek deepseek-chat']

const MILESTONES = [
  { color: 'green', content: 'M0 项目骨架 · 已完成' },
  { color: 'green', content: 'M1 最小对话闭环 · 已完成' },
  { color: 'green', content: 'M2 多轮对话与会话记忆 · 已完成' },
  { color: 'green', content: 'M3 SSE 流式输出与停止生成 · 已完成' },
  { color: 'green', content: 'M4 结构化信息抽取 · 已完成' },
  { color: 'green', content: 'M5 模型工具调用 · 已完成' },
  { color: 'green', content: 'M6 RAG 知识检索 · 已完成' },
  { color: 'green', content: 'M7 MCP 服务端 · 已完成' },
  { color: 'green', content: 'M8 错误响应与可观测性 · 已完成' },
  { color: 'green', content: 'M9 前端演示 · 已完成' },
]

export default function AboutPage() {
  return (
    <section className="about-page">
      <div className="about-hero">
        <Tag color="blue">Polaris AI</Tag>
        <Typography.Title level={2}>北极星</Typography.Title>
        <Typography.Paragraph type="secondary">
          基于 Spring AI 的个人实验项目，已跑通多轮流式对话、结构化抽取、模型工具调用、RAG 知识库问答与 MCP 协议端点。
        </Typography.Paragraph>
      </div>

      <Space orientation="vertical" size={16} className="about-stack">
        <Card title="当前进度">
          <Timeline items={MILESTONES} />
        </Card>

        <Card title="技术栈">
          <Descriptions
            column={1}
            items={[
              {
                key: 'frontend',
                label: '前端',
                children: (
                  <Space wrap size={[6, 6]}>
                    {FRONTEND_STACK.map((item) => (
                      <Tag key={item}>{item}</Tag>
                    ))}
                  </Space>
                ),
              },
              {
                key: 'backend',
                label: '后端',
                children: (
                  <Space wrap size={[6, 6]}>
                    {BACKEND_STACK.map((item) => (
                      <Tag key={item}>{item}</Tag>
                    ))}
                  </Space>
                ),
              },
              {
                key: 'proxy',
                label: '开发代理',
                children: <Typography.Text code>/api → http://localhost:8103</Typography.Text>,
              },
            ]}
          />
        </Card>

        <Card title="已接入接口">
          <Descriptions
            column={1}
            items={[
              {
                key: 'hello',
                label: 'GET /api/hello',
                children: '连通性检测，页面右上角的状态灯使用该接口。',
              },
              {
                key: 'chat-stream',
                label: 'POST /api/chat/stream',
                children: 'SSE 多轮对话，支持增量输出、停止生成和会话记忆。',
              },
              {
                key: 'chat',
                label: 'POST /api/chat',
                children: '同步对话备用接口，请求含 message、conversationId，响应 { content }。',
              },
              {
                key: 'tools',
                label: 'POST /api/chat/tools',
                children: '同步工具对话，模型可调用时间查询和算术计算工具。',
              },
              {
                key: 'extract',
                label: 'POST /api/chat/extract',
                children: '无记忆的结构化抽取，返回姓名、年龄、城市和职业字段。',
              },
              {
                key: 'rag',
                label: 'POST /api/rag/chat',
                children: '无记忆的同步知识库问答，请求仅含 message，响应 { content, sources }；展示回答与检索来源。',
              },
              {
                key: 'mcp',
                label: 'POST /api/mcp',
                children: 'MCP streamable HTTP（JSON-RPC 2.0）端点；页面直接完成 initialize / tools/list / tools/call，并展示原始交换日志。',
              },
            ]}
          />
        </Card>

        <Card title="后续计划">
          <Typography.Paragraph type="secondary" className="about-last">
            M0–M9 已全部完成：后端提供对话、记忆、流式、结构化、工具、RAG、MCP 与可观测性能力，前端为各能力提供最小验证页面。后续可选方向包括鉴权、记忆清理、检索 rerank 与分布式 tracing。
          </Typography.Paragraph>
        </Card>
      </Space>
    </section>
  )
}
