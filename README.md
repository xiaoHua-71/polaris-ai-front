# Polaris AI Front

北极星前端骨架，用于验证 [polaris-ai](../polaris-ai) 的 Spring AI 接口链路：多轮流式对话、结构化抽取、工具对话与 RAG 知识库问答。

## 技术栈

| 组件 | 版本 |
|---|---|
| React | 19.3 |
| Markdown | react-markdown + remark-gfm |
| TypeScript | 7.0 |
| Vite | 8.3 |
| Ant Design | 6.7 |
| React Router | 7.18 |
| Axios | 1.21 |
| Zustand | 5.1 |
| Node.js | 22.17（Vite 8 要求 20.19+ / 22.12+） |

## 启动

先启动后端（端口 `8103`，上下文路径 `/api`）：

```bash
cd ../polaris-ai
export JAVA_HOME=/e/Java/jdk-21.0.5
export DEEPSEEK_API_KEY=<your-key>
mvn spring-boot:run
```

再启动前端：

```bash
npm install
npm run dev
```

打开 `http://localhost:5174`。开发服务器把 `/api` 代理到 `http://localhost:8103`，前端代码里只写 `/api/...`，不出现后端地址。

## 脚本

| 命令 | 作用 |
|---|---|
| `npm run dev` | 启动开发服务器（5174） |
| `npm run build` | 类型检查 + 生产构建 |
| `npm run preview` | 预览构建产物 |
| `npm run lint` | Oxlint 检查 |

## 目录

```
polaris-ai-front
├── public/favicon.svg
├── src
│   ├── api
│   │   ├── client.ts          # Axios 实例、统一错误、baseURL=/api
│   │   ├── chat.ts            # /hello、/chat、/chat/tools、/chat/extract、/rag/chat 封装
│   │   ├── chatStream.ts      # /chat/stream SSE 流式接口
│   │   └── mcp.ts             # /api/mcp MCP streamable HTTP（JSON-RPC 2.0）客户端
│   ├── components
│   │   ├── AppShell.tsx       # 顶栏、导航、页脚
│   │   └── BackendStatus.tsx  # 后端连通性检测
│   ├── pages
│   │   ├── ChatPage.tsx       # 多轮流式对话页
│   │   ├── ToolChatPage.tsx   # 工具对话页（同步）
│   │   ├── ExtractPage.tsx    # 结构化抽取页
│   │   ├── RagChatPage.tsx    # RAG 知识库问答页
│   │   ├── McpPage.tsx        # MCP 工具调用页（initialize/list/call + 原始日志）
│   │   └── AboutPage.tsx      # 项目进度与技术栈
│   ├── stores
│   │   └── chatStore.ts       # 会话 ID、消息持久化、流状态与取消
│   ├── styles/global.css      # 全局样式
│   ├── types/api.ts           # 接口类型
│   ├── App.tsx                # 路由表
│   └── main.tsx               # AntD ConfigProvider + Router 入口
├── index.html
├── vite.config.ts             # 5174 端口、/api 代理、@ 别名
└── tsconfig.app.json
```

## 当前接口契约

聊天主链路使用 SSE；普通 JSON 接口没有统一响应包：

```json
GET  /api/hello  -> { "app": "polaris-ai", "message": "Hello, Polaris!" }
POST /api/chat/stream -> SSE: delta { "content": "..." },
                         done { "conversationId": "..." },
                         error { "message": "..." }
POST /api/chat       -> { "content": "..." }     // 同步备用，请求含 message、conversationId
POST /api/chat/tools -> { "content": "..." }     // 工具对话，请求同上
POST /api/chat/extract -> { "name": ..., "age": ..., "city": ..., "occupation": ... }
                                                    // 无记忆；400 参数错误，422 解析失败/全空
POST /api/rag/chat -> { "content": "...", "sources": [...] } // 无记忆；请求仅含 message
POST /api/mcp     -> MCP streamable HTTP（JSON-RPC 2.0）     // initialize / tools/list / tools/call
```

前端为每个会话维护稳定的 `conversationId`，并在本地保存已展示消息；刷新后恢复当前会话。发送过程中可停止生成，停止后保留已收到的部分文本。assistant 回复按 Markdown/GFM 渲染；流式主链路使用原生 `fetch` + `ReadableStream`。

如果后端后续引入 `{ code, data, message }` 响应包，只需要改 `src/api/client.ts` 的响应拦截器和两处接口泛型。

## 当前范围

- ✅ 工程骨架：路由、布局、API 层、Zustand 状态、Ant Design 主题
- ✅ 多轮流式对话：`POST /api/chat/stream`，支持停止生成与本地展示记录
- ✅ 结构化抽取：`POST /api/chat/extract`，字段展示 + 原始 JSON + 400/422 中文提示
- ✅ 工具对话：`POST /api/chat/tools`，模型自主调用时间 / 计算工具
- ✅ RAG 知识库问答：`POST /api/rag/chat`，同步回答 + 检索来源；无多轮记忆
- ✅ MCP 工具调用：`POST /api/mcp`，浏览器原生 fetch 完成 initialize / tools/list / tools/call，展示原始 JSON-RPC 交换日志
- ✅ 错误响应与可观测性：统一错误体 `{code,message,traceId}` 展示（M8）
- ✅ 后端连通性状态灯：调用 `GET /api/hello`

## M4 / M5 页面验收

- 页面：`/extract`（结构化抽取）、`/tools`（工具对话）。
- 涉及 `src/types/api.ts`、`src/api/chat.ts`、`src/pages/ExtractPage.tsx`、`src/pages/ToolChatPage.tsx`、`App.tsx`、`AppShell.tsx`。
- 2026-11-17：`npm run lint` 与 `npm run build` 均通过；通过 Vite 代理实测 `/api/chat/extract`（200 / 422）与 `/api/chat/tools`（200，时间 + 计算均正确）。
- 浏览器内点击级验收仍建议按 [6-结构化抽取](docs/6-结构化抽取.md) 与 [7-工具对话](docs/7-工具对话.md) 的清单执行。

## M3 流式改造验收

涉及 `src/types/api.ts`、`src/api/chatStream.ts`、`src/stores/chatStore.ts`、`src/pages/ChatPage.tsx`。`npm run lint` 与 `npm run build` 均通过；真实后端流式交互需在后端 8103 启动后按 [M3 验收清单](docs/5-流式对接.md#56-验收清单)执行。

> 与 star-knowledge-assistant 的 Vue 前端不同，本项目按当前选型使用 React + Ant Design，不做代码复用，只在文档层面对照。
