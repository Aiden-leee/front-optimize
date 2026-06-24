import { lazy, Suspense } from 'react'
import {
  BrowserRouter,
  NavLink,
  Route,
  Routes,
} from 'react-router-dom'
import { Home } from './pages/Home.tsx'

// 라우트 단위 코드 스플리팅 — legacy/optimized 청크가 분리되어 번들 비교가 가능하다.
const LegacyDashboard = lazy(() => import('./features/legacy/LegacyDashboard.tsx'))
const OptimizedDashboard = lazy(
  () => import('./features/optimized/OptimizedDashboard.tsx'),
)

export function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <header className="topbar">
          <div className="brand">Commerce Admin</div>
          <nav className="nav">
            <NavLink to="/" end>
              개요
            </NavLink>
            <NavLink to="/legacy">Before (v1)</NavLink>
            <NavLink to="/optimized">After (v2)</NavLink>
          </nav>
        </header>
        <main className="content">
          <Suspense fallback={<div className="loading">불러오는 중…</div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/legacy" element={<LegacyDashboard />} />
              <Route path="/optimized" element={<OptimizedDashboard />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </BrowserRouter>
  )
}
