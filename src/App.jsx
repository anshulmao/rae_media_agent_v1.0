import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Sidebar } from './components/layout/Sidebar'
import { Header } from './components/layout/Header'
import { CreatorPage } from './pages/CreatorPage'
import { KnowledgeBasePage } from './pages/KnowledgeBasePage'
import { AdminControlPanel } from './pages/AdminControlPanel'
import { AppProvider } from './context/AppContext'

import { AgentSelector } from './pages/AgentSelector'

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <AppProvider>
      <Router>
        <div className="app-container" style={{ display: 'flex', minHeight: '100vh', width: '100%' }}>
          <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

          <div
            className="main-content"
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              transition: 'margin-left 0.3s ease',
              marginLeft: sidebarOpen ? '260px' : '80px',
              width: `calc(100% - ${sidebarOpen ? '260px' : '80px'})`
            }}
          >
            <Header />
            <main style={{ flex: 1, padding: '24px 24px 160px 24px', overflowY: 'auto' }}>
              <div className="content-wrapper" style={{ maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
                <Routes>
                  <Route path="/creator" element={<Navigate to="/creator/select" replace />} />
                  <Route path="/creator/select" element={<AgentSelector />} />
                  <Route path="/creator/generate" element={<CreatorPage />} />
                  <Route path="/admin" element={<KnowledgeBasePage />} />
                  <Route path="/control-panel" element={<AdminControlPanel />} />
                  <Route path="/" element={<Navigate to="/creator/select" replace />} />
                </Routes>
              </div>
            </main>
          </div>
        </div>
      </Router>
    </AppProvider>
  )
}

export default App
