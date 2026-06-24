import type { Product, ProductStatus } from './types'

const CATEGORIES = [
  '의류',
  '전자제품',
  '식품',
  '뷰티',
  '가구',
  '도서',
  '스포츠',
  '완구',
  '반려동물',
  '자동차용품',
]

const ADJECTIVES = [
  '프리미엄',
  '베이직',
  '한정판',
  '시그니처',
  '데일리',
  '클래식',
  '모던',
  '컴팩트',
  '울트라',
  '에코',
]

const NOUNS = [
  '티셔츠',
  '노트북',
  '커피',
  '세럼',
  '의자',
  '소설',
  '러닝화',
  '블록',
  '사료',
  '방향제',
]

const STATUSES: ProductStatus[] = ['selling', 'selling', 'selling', 'soldout', 'hidden']

// 결정론적 난수(시드 고정) — 측정 재현성을 위해 매번 동일한 데이터를 생성한다.
function mulberry32(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * 외부 의존성 없이 항상 표시되는 로컬 SVG 썸네일(data URI)을 생성한다.
 * 시드로 색상이 결정되어 상품마다 다른 색의 썸네일이 나온다.
 */
function makeThumbnail(seed: number, label: string): string {
  const hue = (seed * 47) % 360
  const bg = `hsl(${hue},58%,46%)`
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'>` +
    `<rect width='40' height='40' rx='6' fill='${bg}'/>` +
    `<text x='20' y='21' font-size='18' fill='#fff' font-family='sans-serif'` +
    ` text-anchor='middle' dominant-baseline='central'>${label}</text>` +
    `</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/**
 * 대용량 상품 목록을 생성한다.
 * @param count 생성할 상품 수 (기본 10,000)
 */
export function generateProducts(count = 10_000): Product[] {
  const rand = mulberry32(20260622)
  const products: Product[] = []

  for (let i = 0; i < count; i++) {
    const category = CATEGORIES[Math.floor(rand() * CATEGORIES.length)]
    const adj = ADJECTIVES[Math.floor(rand() * ADJECTIVES.length)]
    const noun = NOUNS[Math.floor(rand() * NOUNS.length)]
    const status = STATUSES[Math.floor(rand() * STATUSES.length)]
    const price = Math.floor(rand() * 490_000) + 10_000
    const daysAgo = Math.floor(rand() * 720)
    const createdAt = new Date(Date.now() - daysAgo * 86_400_000)
      .toISOString()
      .slice(0, 10)

    products.push({
      id: i + 1,
      name: `${adj} ${noun} ${i + 1}`,
      sku: `SKU-${String(i + 1).padStart(6, '0')}`,
      category,
      price,
      stock: status === 'soldout' ? 0 : Math.floor(rand() * 500),
      status,
      sales: Math.floor(rand() * 5_000),
      rating: Math.round((rand() * 4 + 1) * 10) / 10,
      // 외부 네트워크 의존 없이 항상 표시되는 로컬 SVG 썸네일
      thumbnail: makeThumbnail(i + 1, noun.charAt(0)),
      createdAt,
    })
  }

  return products
}

export { CATEGORIES }
