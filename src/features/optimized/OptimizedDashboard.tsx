import {
  lazy,
  Suspense,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { generateProducts, CATEGORIES } from '../../data/products.ts'
import type { Product } from '../../data/types.ts'
import { formatNumber, formatWon } from '../../lib/format.ts'
import { ProductRow } from './ProductRow.tsx'

// 무거운 차트는 별도 청크로 분리 + 지연 로딩
const CategoryChart = lazy(() => import('./CategoryChart.tsx'))

const ROW_HEIGHT = 56

/**
 * ✅ v2 (After) — 동일한 기능을 최적화한 버전.
 *
 * 적용 기법:
 *  1) useMemo로 데이터 1회만 생성
 *  2) @tanstack/react-virtual 윈도잉 — 화면에 보이는 행만 렌더
 *  3) useDeferredValue로 검색 입력과 무거운 필터링을 분리
 *  4) useMemo로 필터/정렬/통계 캐싱
 *  5) React.memo 행 컴포넌트로 불필요한 리렌더 차단
 *  6) 이미지 lazy 로딩 + 차트 코드 스플리팅
 */
function OptimizedDashboard() {
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState('전체')
  const [sortKey, setSortKey] = useState<keyof Product>('id')

  // (1) 데이터는 최초 1회만 생성
  const products = useMemo(() => generateProducts(10_000), [])

  // (3) 입력값과 실제 필터링 트리거를 분리 — 타이핑 끊김 방지
  const deferredKeyword = useDeferredValue(keyword)

  // (4) 필터/정렬 결과를 의존성이 바뀔 때만 재계산
  const filtered = useMemo(() => {
    const kw = deferredKeyword.toLowerCase()
    const result = products.filter((p) => {
      const matchKeyword =
        p.name.toLowerCase().includes(kw) || p.sku.toLowerCase().includes(kw)
      const matchCategory = category === '전체' || p.category === category
      return matchKeyword && matchCategory
    })
    result.sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      if (typeof av === 'number' && typeof bv === 'number') return bv - av
      return String(av).localeCompare(String(bv))
    })
    return result
  }, [products, deferredKeyword, category, sortKey])

  // (4) 통계도 메모이즈
  const stats = useMemo(() => {
    const totalStock = filtered.reduce((s, p) => s + p.stock, 0)
    const totalSales = filtered.reduce((s, p) => s + p.sales, 0)
    const avgPrice =
      filtered.length === 0
        ? 0
        : Math.round(filtered.reduce((s, p) => s + p.price, 0) / filtered.length)
    return { totalStock, totalSales, avgPrice }
  }, [filtered])

  const chartData = useMemo(
    () =>
      CATEGORIES.map((c) => ({
        category: c,
        sales: filtered
          .filter((p) => p.category === c)
          .reduce((s, p) => s + p.sales, 0),
      })),
    [filtered],
  )

  // (2) 가상화 설정
  const parentRef = useRef<HTMLDivElement>(null)
  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  })

  return (
    <div className="dashboard">
      <div className="badge badge-after">After · v2 (optimized)</div>
      <h1>상품 관리</h1>

      <section className="stats">
        <StatCard label="상품 수" value={formatNumber(filtered.length)} />
        <StatCard label="총 재고" value={formatNumber(stats.totalStock)} />
        <StatCard label="총 판매량" value={formatNumber(stats.totalSales)} />
        <StatCard label="평균 가격" value={formatWon(stats.avgPrice)} />
      </section>

      <section className="chart-box">
        <h2>카테고리별 판매량</h2>
        <Suspense fallback={<div className="loading">차트 로딩…</div>}>
          <CategoryChart data={chartData} />
        </Suspense>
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

      {/* (2) 스크롤 컨테이너 내부에 보이는 행만 렌더 */}
      <div ref={parentRef} className="table-body virtual-scroll">
        <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
          {virtualizer.getVirtualItems().map((item) => (
            <ProductRow
              key={filtered[item.index].id}
              product={filtered[item.index]}
              top={item.start}
              height={ROW_HEIGHT}
            />
          ))}
        </div>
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

export default OptimizedDashboard
