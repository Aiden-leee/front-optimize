import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { generateProducts, CATEGORIES } from '../../data/products.ts'
import type { Product } from '../../data/types.ts'
import { formatNumber, formatWon } from '../../lib/format.ts'

/**
 * ⚠️ v1 (Before) — 의도적으로 비효율적으로 구현한 버전.
 *
 * 안티패턴 모음:
 *  1) 렌더링마다 10,000건 데이터를 재생성 (useMemo 없음)
 *  2) 전체 10,000행을 그대로 DOM에 렌더 (가상화 없음)
 *  3) 검색/정렬/통계를 렌더링마다 동기 재계산 (디바운스/메모 없음)
 *  4) 행 컴포넌트 미분리 + 인라인 함수로 매 렌더 재생성
 *  5) 썸네일 10,000장 즉시(eager) 로딩
 *  6) 무거운 차트 라이브러리를 상단에서 정적 import
 */
function LegacyDashboard() {
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState('전체')
  const [sortKey, setSortKey] = useState<keyof Product>('id')

  // (1) 매 렌더마다 10,000건 재생성 — 막대한 낭비
  const products = generateProducts(10_000)

  // (3) 매 렌더마다 필터 + 정렬을 동기로 재계산
  const filtered = products
    .filter((p) => {
      const matchKeyword =
        p.name.toLowerCase().includes(keyword.toLowerCase()) ||
        p.sku.toLowerCase().includes(keyword.toLowerCase())
      const matchCategory = category === '전체' || p.category === category
      return matchKeyword && matchCategory
    })
    .sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      if (typeof av === 'number' && typeof bv === 'number') return bv - av
      return String(av).localeCompare(String(bv))
    })

  // (3) 통계도 매 렌더마다 전체 순회로 재계산
  const totalStock = filtered.reduce((sum, p) => sum + p.stock, 0)
  const totalSales = filtered.reduce((sum, p) => sum + p.sales, 0)
  const avgPrice =
    filtered.length === 0
      ? 0
      : Math.round(filtered.reduce((s, p) => s + p.price, 0) / filtered.length)

  const chartData = CATEGORIES.map((c) => ({
    category: c,
    sales: filtered.filter((p) => p.category === c).reduce((s, p) => s + p.sales, 0),
  }))

  return (
    <div className="dashboard">
      <div className="badge badge-before">Before · v1 (naive)</div>
      <h1>상품 관리</h1>

      <section className="stats">
        <StatCard label="상품 수" value={formatNumber(filtered.length)} />
        <StatCard label="총 재고" value={formatNumber(totalStock)} />
        <StatCard label="총 판매량" value={formatNumber(totalSales)} />
        <StatCard label="평균 가격" value={formatWon(avgPrice)} />
      </section>

      <section className="chart-box">
        <h2>카테고리별 판매량</h2>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="category" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="sales" fill="#6366f1" />
          </BarChart>
        </ResponsiveContainer>
      </section>

      <section className="toolbar">
        <input
          className="search"
          placeholder="상품명 또는 SKU 검색"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="전체">전체 카테고리</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as keyof Product)}
        >
          <option value="id">기본순</option>
          <option value="price">가격순</option>
          <option value="sales">판매량순</option>
          <option value="stock">재고순</option>
        </select>
      </section>

      <div className="table-head">
        <span>이미지</span>
        <span>상품명</span>
        <span>SKU</span>
        <span>카테고리</span>
        <span>가격</span>
        <span>재고</span>
        <span>판매량</span>
        <span>상태</span>
      </div>

      {/* (2) 전체 행을 그대로 렌더 — 수천 개의 DOM 노드 + 이미지 */}
      <div className="table-body">
        {filtered.map((p) => (
          <div className="row" key={p.id}>
            <span>
              {/* (5) eager 로딩 (lazy 없음) */}
              <img src={p.thumbnail} width={40} height={40} alt={p.name} />
            </span>
            <span className="name">{p.name}</span>
            <span className="muted">{p.sku}</span>
            <span>{p.category}</span>
            <span>{formatWon(p.price)}</span>
            <span>{formatNumber(p.stock)}</span>
            <span>{formatNumber(p.sales)}</span>
            <span>
              <StatusBadge status={p.status} />
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  )
}

function StatusBadge({ status }: { status: Product['status'] }) {
  const map = {
    selling: { text: '판매중', cls: 'ok' },
    soldout: { text: '품절', cls: 'warn' },
    hidden: { text: '숨김', cls: 'muted-badge' },
  } as const
  const s = map[status]
  return <span className={`status ${s.cls}`}>{s.text}</span>
}

export default LegacyDashboard
