import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from '@/components/AppShell'
import AboutPage from '@/pages/AboutPage'
import ChatPage from '@/pages/ChatPage'
import ExtractPage from '@/pages/ExtractPage'
import ToolChatPage from '@/pages/ToolChatPage'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<ChatPage />} />
        <Route path="tools" element={<ToolChatPage />} />
        <Route path="extract" element={<ExtractPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
