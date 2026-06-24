import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

interface ChartDatum {
  category: string
  sales: number
}

/**
 * 무거운 recharts를 별도 청크로 분리하기 위한 컴포넌트.
 * OptimizedDashboard에서 React.lazy로 동적 import 한다.
 */
export default function CategoryChart({ data }: { data: ChartDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="category" />
        <YAxis />
        <Tooltip />
        <Bar dataKey="sales" fill="#10b981" />
      </BarChart>
    </ResponsiveContainer>
  )
}
