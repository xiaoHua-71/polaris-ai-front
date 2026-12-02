import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from '@/components/AppShell'
import AboutPage from '@/pages/AboutPage'
import ChatPage from '@/pages/ChatPage'
import ExtractPage from '@/pages/ExtractPage'
import ToolChatPage from '@/pages/ToolChatPage'
import RagChatPage from '@/pages/RagChatPage'
import McpPage from '@/pages/McpPage'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<ChatPage />} />
        <Route path="tools" element={<ToolChatPage />} />
        <Route path="extract" element={<ExtractPage />} />
        <Route path="rag" element={<RagChatPage />} />
        <Route path="mcp" element={<McpPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
