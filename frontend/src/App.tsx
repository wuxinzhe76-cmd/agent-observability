import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import TraceView from './pages/TraceView'
import Timeline from './pages/Timeline'
import PromptReplay from './pages/PromptReplay'
import MetricsCompare from './pages/MetricsCompare'
import StatsDashboard from './pages/StatsDashboard'
import SessionList from './pages/SessionList'
import Leaderboard from './pages/Leaderboard'

const navItems = [
  { to: '/', label: '链路跟踪', index: '01', end: true },
  { to: '/timeline', label: '时间线', index: '02' },
  { to: '/prompt-replay', label: 'Prompt 回放', index: '03' },
  { to: '/sessions', label: 'Session 会话', index: '04' },
  { to: '/metrics', label: '模型效能对比', index: '05' },
  { to: '/stats', label: '统计分析', index: '06' },
  { to: '/leaderboard', label: '排行榜', index: '07' },
]

// 部署路径：本地/服务器为 /agent，GitHub Pages 为 /agent-observability
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'
const isDemo = import.meta.env.VITE_DEMO_MODE === 'true'

function App() {
  return (
    <BrowserRouter basename={basename}>
      <div className="app">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark">AI</div>
            <div className="brand-text">
              <h1>Agent-Insight</h1>
              <p>Telemetry Console</p>
            </div>
          </div>
          {isDemo && <div className="demo-badge">在线演示 · Mock 数据</div>}
          <nav>
            {navItems.map(({ to, label, index, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => isActive ? 'active' : ''}
              >
                <span className="nav-index">{index}</span>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer">
            <span className="pulse-dot" />
            {isDemo ? 'Mock Pipeline' : 'Pipeline Live'}
          </div>
        </aside>
        <main className="main-content">
          <header className="console-bar">
            <div className="crumbs">
              OPS / <span>Realtime Telemetry</span>
            </div>
            <div className="console-status">
              <span className="live-pill">
                <span className="pulse-dot" />
                {isDemo ? 'Mock Feed' : 'Live Feed'}
              </span>
              <span>v0.3.1</span>
            </div>
          </header>
          <Routes>
            <Route path="/" element={<TraceView />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/prompt-replay" element={<PromptReplay />} />
            <Route path="/sessions" element={<SessionList />} />
            <Route path="/metrics" element={<MetricsCompare />} />
            <Route path="/stats" element={<StatsDashboard />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
