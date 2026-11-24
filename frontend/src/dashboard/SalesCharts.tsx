import { useId } from 'react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { calendarDate, money } from '../format'
import type { FunnelStep, Month } from './types'

const monthShort = (value: string) => calendarDate(value).toLocaleDateString('en-GB', { month: 'short' })
const monthLong = (value: string) => calendarDate(value).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

function ChartValues({ months, type }: { months: Month[]; type: 'revenue' | 'wins' }) {
  return <details className="chart-values">
    <summary>{type === 'revenue' ? 'Monthly revenue values' : 'Monthly deal counts'}</summary>
    <ul>{months.map(month => <li key={month.month}>
      <span>{monthLong(month.month)}</span>
      <strong className="numeric">{type === 'revenue' ? money(month.revenue_cents) : month.count}</strong>
    </li>)}</ul>
  </details>
}

function RevenueChart({ months }: { months: Month[] }) {
  const id = useId()
  const latest = months.at(-1)
  return <section className="panel revenue-chart" aria-labelledby={id}>
    <div className="section-heading"><h2 id={id}>Revenue won</h2><span className="muted chart-period">Last 6 months</span></div>
    {latest && <p className="chart-stat"><strong>{money(latest.revenue_cents)}</strong> in {monthShort(latest.month)}</p>}
    <div className="chart-plot" aria-hidden="true">
      <ResponsiveContainer width="100%" height={174}>
        <AreaChart data={months} margin={{ left: 8, right: 14, top: 12, bottom: 3 }} accessibilityLayer={false}>
          <CartesianGrid stroke="#e3ebed" strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="month" tickFormatter={monthShort} tickLine={false} axisLine={false} />
          <YAxis width={76} tickLine={false} axisLine={false} tickFormatter={value =>
            `USD ${Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(value) / 100)}`
          } />
          <Tooltip labelFormatter={label => monthLong(String(label))} formatter={value => [money(Number(value)), 'Revenue won']} />
          <Area type="linear" dataKey="revenue_cents" stroke="#078069" strokeWidth={2} fill="#d9f7ee"
            dot={{ r: 3, fill: '#fff' }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
    <ChartValues months={months} type="revenue" />
  </section>
}

function WinsChart({ months }: { months: Month[] }) {
  const id = useId()
  return <section className="panel wins-chart" aria-labelledby={id}>
    <div className="section-heading"><h2 id={id}>Deals won</h2><span className="muted chart-period">Last 6 months</span></div>
    <p className="chart-stat"><strong>{months.reduce((sum, month) => sum + month.count, 0)}</strong> deals closed</p>
    <div className="chart-plot" aria-hidden="true">
      <ResponsiveContainer width="100%" height={174}>
        <BarChart data={months} margin={{ top: 22, right: 4, left: 4, bottom: 3 }} accessibilityLayer={false}>
          <XAxis dataKey="month" tickFormatter={monthShort} tickLine={false} axisLine={false} />
          <YAxis hide domain={[0, (maximum: number) => Math.max(1, maximum)]} allowDecimals={false} />
          <Tooltip labelFormatter={label => monthLong(String(label))} formatter={value => [value, 'Deals won']} />
          <Bar dataKey="count" fill="#ffc145" radius={[4, 4, 0, 0]} maxBarSize={42} isAnimationActive={false}>
            <LabelList dataKey="count" position="top" fill="#073b4c" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
    <ChartValues months={months} type="wins" />
  </section>
}

export function SalesFunnel({ steps }: { steps: FunnelStep[] }) {
  const maximum = Math.max(1, ...steps.map(step => step.value_cents))
  return <section className="panel funnel-chart" aria-labelledby="funnel-heading">
    <h2 id="funnel-heading">Sales funnel</h2>
    <p className="muted">Value of deals that entered each stage. Deals can start at any stage.</p>
    <ul className="funnel-rows">{steps.map(step => <li className="funnel-row" key={step.stage} data-stage={step.stage}>
      <span>{step.stage}</span>
      <div className="funnel-track" aria-hidden="true"><div style={{ width: `${step.value_cents / maximum * 100}%` }} /></div>
      <strong className="numeric">{money(step.value_cents)}</strong>
    </li>)}</ul>
  </section>
}

export function SalesCharts({ months }: { months: Month[] }) {
  return <><RevenueChart months={months} /><WinsChart months={months} /></>
}
