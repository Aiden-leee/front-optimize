import { onCLS, onINP, onLCP, onFCP, onTTFB, type Metric } from 'web-vitals'

declare global {
  interface Window {
    __WEB_VITALS__?: Record<string, number>
  }
}

/**
 * Core Web Vitals를 수집해 콘솔과 window.__WEB_VITALS__ 에 기록한다.
 * 측정 시: 브라우저 콘솔에서 `copy(window.__WEB_VITALS__)` 로 값을 복사할 수 있다.
 */
export function reportWebVitals() {
  window.__WEB_VITALS__ = {}

  const handler = (metric: Metric) => {
    window.__WEB_VITALS__![metric.name] = Math.round(metric.value * 100) / 100
    console.log(`[web-vitals] ${metric.name}:`, metric.value)
  }

  onCLS(handler)
  onINP(handler)
  onLCP(handler)
  onFCP(handler)
  onTTFB(handler)
}
/*
{
  "TTFB": 6.1, 서버반응 정상은 0.8초 이하 (서버 요청 처리 및 db조회 시간)
  "FCP": 68,   초기로딩 정상은 1.8초 이하 (페이지 렌더링 시작 시간)
  "CLS": 0,    로딩 중 화면 요소 떨림 위치 바뀌는 시각적 불안정성 0에 가까우면 좋음
  "LCP": 400,  페이지에서 가장 큰 콘텐츠 (메인 이미지, 텍스트 등)
  "INP": 0     사용자가 클릭하거나 타이핑 시 화면 반응 속도 200ms 이하 정상
}
*/