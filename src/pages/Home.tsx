import { Link } from 'react-router-dom'

const TECHNIQUES = [
  {
    title: '리스트 가상화 (Windowing)',
    desc: '10,000행 전체 DOM 렌더 → 화면에 보이는 ~20행만 렌더. @tanstack/react-virtual 적용.',
  },
  {
    title: '연산 메모이제이션',
    desc: '데이터 생성·필터·정렬·통계를 useMemo로 캐싱하고, 행은 React.memo로 리렌더 차단.',
  },
  {
    title: '입력 응답성 분리',
    desc: 'useDeferredValue로 검색 입력과 무거운 필터링을 분리해 타이핑 끊김 제거.',
  },
  {
    title: '코드 스플리팅 & 이미지 최적화',
    desc: '라우트/차트 청크 분리 + 썸네일 lazy 로딩으로 초기 로드 비용 절감.',
  },
]

export function Home() {
  return (
    <div className="home">
      <span className="kicker">Frontend Performance Case Study</span>
      <h1 className="home-title">
        대용량 커머스 어드민 대시보드
        <br />
        렌더링 성능 개선기
      </h1>
      <p className="home-lead">
        10,000건의 상품을 다루는 관리자 화면에서 발생한 <b>초기 로딩 지연</b>과{' '}
        <b>검색 입력 끊김</b> 문제를, 가상화·메모이제이션·코드 스플리팅으로 해결한
        Before / After 케이스입니다.
      </p>

      <div className="cta-row">
        <Link className="cta cta-before" to="/legacy">
          Before (v1) 데모 →
        </Link>
        <Link className="cta cta-after" to="/optimized">
          After (v2) 데모 →
        </Link>
      </div>
      <p className="hint">
        두 화면에서 검색창에 타이핑해보고, 스크롤·로딩 차이를 직접 비교해보세요.
        (DevTools Performance / Lighthouse로 수치 확인 가능)
      </p>

      <h2 className="section-title">핵심 개선 기법</h2>
      <div className="cards">
        {TECHNIQUES.map((t) => (
          <div className="card" key={t.title}>
            <h3>{t.title}</h3>
            <p>{t.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
