#!/usr/bin/env node
/**
 * 렌더링 1회당 발생하는 데이터 연산 비용을 측정하는 벤치마크 스크립트.
 *
 * LegacyDashboard(v1)와 OptimizedDashboard(v2)의 연산 차이를 Node.js 환경에서 재현한다.
 * - v1: 컴포넌트 본문에서 매 렌더마다 generate + filter + sort 전체 반복
 * - v2: useMemo로 데이터 생성은 1회만, 이후 렌더는 filter + sort만 수행
 *
 * 사용법: npm run bench
 */
import { performance } from 'node:perf_hooks'

// src/data/products.ts 와 동일한 목업 상수 (브라우저 없이 순수 연산만 측정)
const CATEGORIES = ['의류', '전자제품', '식품', '뷰티', '가구', '도서', '스포츠', '완구', '반려동물', '자동차용품']
const ADJ = ['프리미엄', '베이직', '한정판', '시그니처', '데일리', '클래식', '모던', '컴팩트', '울트라', '에코']
const NOUN = ['티셔츠', '노트북', '커피', '세럼', '의자', '소설', '러닝화', '블록', '사료', '방향제']
const STATUS = ['selling', 'selling', 'selling', 'soldout', 'hidden']

/**
 * 결정론적 난수 생성기 (mulberry32).
 * 시드를 고정하면 실행할 때마다 같은 상품 목록이 나와 측정 결과를 재현할 수 있다.
 */
function mulberry32(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * LegacyDashboard의 generateProducts()와 동일한 역할.
 * v1에서는 이 함수가 렌더마다 호출되어 10,000건 객체를 매번 새로 만든다.
 */
function generate(count) {
  const rand = mulberry32(20260622)
  const arr = []
  for (let i = 0; i < count; i++) {
    const status = STATUS[Math.floor(rand() * STATUS.length)]
    arr.push({
      id: i + 1,
      name: `${ADJ[Math.floor(rand() * ADJ.length)]} ${NOUN[Math.floor(rand() * NOUN.length)]} ${i + 1}`,
      sku: `SKU-${String(i + 1).padStart(6, '0')}`,
      category: CATEGORIES[Math.floor(rand() * CATEGORIES.length)],
      price: Math.floor(rand() * 490000) + 10000,
      stock: status === 'soldout' ? 0 : Math.floor(rand() * 500),
      status,
      sales: Math.floor(rand() * 5000),
      rating: Math.round((rand() * 4 + 1) * 10) / 10,
    })
  }
  return arr
}

/**
 * 검색어 필터 + 정렬 연산.
 * LegacyDashboard / OptimizedDashboard 모두 렌더 시 이 로직이 실행된다.
 * (v2는 useMemo로 의존성이 바뀔 때만 재실행)
 */
function filterSort(products, kw, sortKey) {
  return products
    .filter((p) => p.name.toLowerCase().includes(kw) || p.sku.toLowerCase().includes(kw))
    .sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey]
      if (typeof av === 'number' && typeof bv === 'number') return bv - av
      return String(av).localeCompare(String(bv))
    })
}

const N = 10_000   // 상품 수 (실제 앱과 동일)
const ITER = 30    // 반복 횟수 — 평균값으로 노이즈 완화

// ── Before(v1): 키 입력 1회 = 렌더 1회 = generate + filter + sort 전체 반복 ──
let t0 = performance.now()
for (let i = 0; i < ITER; i++) {
  const data = generate(N)                        // 매번 10,000건 재생성
  filterSort(data, '프리미엄', 'sales')            // 검색·정렬도 매번 재실행
}
const legacyPerRender = (performance.now() - t0) / ITER

// ── After(v2): generate는 최초 1회(useMemo), 이후 렌더는 filter + sort만 ──
const cached = generate(N)                        // useMemo(() => generate(...), []) 에 해당
t0 = performance.now()
for (let i = 0; i < ITER; i++) {
  filterSort(cached, '프리미엄', 'sales')          // 검색어 변경 시에만 재계산
}
const optimizedPerRender = (performance.now() - t0) / ITER

// 소수점 2자리 반올림
const round = (n) => Math.round(n * 100) / 100

console.log(`\n=== 렌더 1회당 데이터 연산 비용 (n=${N}, ${ITER}회 평균) ===`)
console.log(`Before(v1) generate+filter+sort : ${round(legacyPerRender)} ms`)
console.log(`After(v2)  filter+sort (memo)    : ${round(optimizedPerRender)} ms`)
console.log(`개선                            : ${round(legacyPerRender - optimizedPerRender)} ms 절감 (${Math.round((1 - optimizedPerRender / legacyPerRender) * 100)}% ↓)`)
