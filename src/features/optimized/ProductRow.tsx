import { memo } from 'react'
import type { Product } from '../../data/types.ts'
import { formatNumber, formatWon } from '../../lib/format.ts'

interface Props {
  product: Product
  top: number
  height: number
}

const STATUS_MAP = {
  selling: { text: '판매중', cls: 'ok' },
  soldout: { text: '품절', cls: 'warn' },
  hidden: { text: '숨김', cls: 'muted-badge' },
} as const

/**
 * React.memo로 감싼 행 컴포넌트.
 * 가상화된 행은 위치(top)만 바뀌므로, props가 동일하면 리렌더를 건너뛴다.
 */
function ProductRowBase({ product: p, top, height }: Props) {
  const s = STATUS_MAP[p.status]
  return (
    <div
      className="row row-virtual"
      style={{ transform: `translateY(${top}px)`, height }}
    >
      <span>
        {/* 지연 로딩 + 비동기 디코딩으로 초기 부담 제거 */}
        <img
          src={p.thumbnail}
          width={40}
          height={40}
          alt={p.name}
          loading="lazy"
          decoding="async"
        />
      </span>
      <span className="name">{p.name}</span>
      <span className="muted">{p.sku}</span>
      <span>{p.category}</span>
      <span>{formatWon(p.price)}</span>
      <span>{formatNumber(p.stock)}</span>
      <span>{formatNumber(p.sales)}</span>
      <span>
        <span className={`status ${s.cls}`}>{s.text}</span>
      </span>
    </div>
  )
}

export const ProductRow = memo(ProductRowBase)
