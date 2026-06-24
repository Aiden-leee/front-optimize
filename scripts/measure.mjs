#!/usr/bin/env node
/**
 * 프로덕션 빌드 결과물의 번들 청크 크기와 소스 LOC를 자동 집계하는 스크립트.
 *
 * 측정 항목:
 *  1. dist/assets 내 각 JS/CSS 청크의 raw / gzip 크기
 *  2. Before(v1) / After(v2) 화면별 전용 청크 합계
 *  3. features/legacy vs features/optimized 소스 코드 줄 수(LOC)
 *
 * 사용법: npm run build && npm run measure
 */
import { gzipSync } from 'node:zlib'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, extname } from 'node:path'

const ROOT = process.cwd()
const DIST = join(ROOT, 'dist', 'assets') // Vite 빌드 산출물 경로

/** 바이트 → KB (소수점 1자리) */
function kb(bytes) {
  return Math.round((bytes / 1024) * 10) / 10
}

/** 버퍼를 gzip 압축한 뒤 KB로 변환 (실제 전송 크기에 가까운 지표) */
function gzipKb(buf) {
  return kb(gzipSync(buf).length)
}

/** 디렉터리를 재귀 순회해 모든 파일 경로를 반환 */
function walk(dir) {
  const out = []
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}

/** 지정 디렉터리 내 .ts / .tsx 파일의 총 줄 수를 집계 (유지보수성 지표) */
function countLoc(dir) {
  let lines = 0
  for (const f of walk(dir)) {
    if (['.ts', '.tsx'].includes(extname(f))) {
      lines += readFileSync(f, 'utf8').split('\n').length
    }
  }
  return lines
}

// ── 번들 분석 ──────────────────────────────────────────────────────────────
if (!existsSync(DIST)) {
  console.error('✗ dist/assets 가 없습니다. 먼저 `npm run build` 를 실행하세요.')
  process.exit(1)
}

// dist/assets 내 JS/CSS 청크만 대상 (index.html 등 제외)
const files = readdirSync(DIST).filter((f) => /\.(js|css)$/.test(f))

let total = 0       // 전체 번들 raw 합계
let totalGz = 0     // 전체 번들 gzip 합계
let legacy = 0      // Before(v1) 화면 전용 청크 raw 합계
let legacyGz = 0
let optimized = 0   // After(v2) 화면 전용 청크 raw 합계
let optimizedGz = 0

const rows = []
for (const f of files) {
  const buf = readFileSync(join(DIST, f))
  const raw = buf.length
  const gz = gzipSync(buf).length
  total += raw
  totalGz += gz

  // Vite가 생성한 청크 파일명으로 화면별 분류
  // LegacyDashboard → /legacy 경로 전용
  if (/Legacy/i.test(f)) {
    legacy += raw
    legacyGz += gz
  }
  // OptimizedDashboard + 하위 컴포넌트(ProductRow, CategoryChart) → /optimized 경로 전용
  if (/Optimized|ProductRow|CategoryChart/i.test(f)) {
    optimized += raw
    optimizedGz += gz
  }
  rows.push({ file: f, raw: kb(raw), gzip: kb(gz) })
}

// raw 크기 내림차순 정렬 (가장 큰 청크부터 출력)
rows.sort((a, b) => b.raw - a.raw)

console.log('\n=== 번들 청크 (raw / gzip, KB) ===')
for (const r of rows) {
  console.log(`${r.raw.toString().padStart(8)}  ${r.gzip.toString().padStart(7)}  ${r.file}`)
}

console.log('\n=== 화면별 청크 합계 (gzip KB) ===')
console.log(`Before(v1) Legacy 화면 전용 청크 : ${kb(legacyGz)}`)
console.log(`After(v2)  Optimized 화면 전용 청크: ${kb(optimizedGz)}`)
console.log(`전체 번들 합계                    : raw ${kb(total)} / gzip ${kb(totalGz)}`)

// ── 소스 LOC (유지보수성 지표) ───────────────────────────────────────────────
const legacyLoc = countLoc(join(ROOT, 'src', 'features', 'legacy'))
const optimizedLoc = countLoc(join(ROOT, 'src', 'features', 'optimized'))
console.log('\n=== 소스 LOC (features) ===')
console.log(`legacy   : ${legacyLoc} lines`)
console.log(`optimized: ${optimizedLoc} lines`)
