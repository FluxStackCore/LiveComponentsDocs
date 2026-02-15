import { Routes, Route } from 'react-router'
import { LiveComponentsProvider } from '@/core/client'
import { AppLayout } from './components/AppLayout'
import { LiveDocsPage } from './pages/LiveDocsPage'

function AppContent() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<LiveDocsPage />} />
        <Route path="*" element={<LiveDocsPage />} />
      </Route>
    </Routes>
  )
}

function App() {
  return (
    <LiveComponentsProvider
      autoConnect={true}
      reconnectInterval={1000}
      maxReconnectAttempts={5}
      heartbeatInterval={30000}
      debug={false}
    >
      <AppContent />
    </LiveComponentsProvider>
  )
}

export default App
