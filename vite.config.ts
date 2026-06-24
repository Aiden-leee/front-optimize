import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'

// 번들 분석은 ANALYZE=true 일 때만 동작 (stats.html 생성)
const analyze = process.env.ANALYZE === 'true'

export default defineConfig({
  plugins: [
    react(),
    analyze &&
      visualizer({
        filename: 'stats.html',
        gzipSize: true,
        brotliSize: true,
        template: 'treemap',
      }),
  ].filter(Boolean),
  build: {
    // 청크별 크기를 명확히 보기 위해 리포트 활성화
    reportCompressedSize: true,
  },
})
