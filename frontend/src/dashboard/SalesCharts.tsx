import { useId } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Dot,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCalendarDate, money } from '../format'
import type { FunnelStep, Month } from './types'

const monthShort = (value: string) => formatCalendarDate(value, { month: 'short' })
const monthLong = (value: string) => formatCalendarDate(value, { month: 'long', year: 'numeric' })
const axisTick = { fill: 'var(--muted)' }
const tooltipStyle = {
  backgroundColor: 'var(--surface)',
  borderColor: 'var(--chart-tooltip-border)',
}
const tooltipCursor = { fill: 'var(--chart-cursor)', stroke: 'var(--chart-cursor)' }
const shortUsd = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

function ChartValues({ months, type }: { months: Month[]; type: 'revenue' | 'wins' }) {
  return (
    <details className="chart-values">
      <summary>{type === 'revenue' ? 'Monthly revenue values' : 'Monthly deal counts'}</summary>
      <ul>
        {months.map((month) => (
          <li key={month.month}>
            <span>{monthLong(month.month)}</span>
            <strong className="numeric">
              {type === 'revenue' ? money(month.revenue_cents) : month.count}
            </strong>
          </li>
        ))}
      </ul>
    </details>
  )
}

function RevenueChart({ months }: { months: Month[] }) {
  const id = useId()
  const latest = months.at(-1)
  const points = months.map((month) => ({ ...month, plotRevenue: Number(month.revenue_cents) }))
  const tickStep =
    Math.max(1, Math.ceil(Math.max(0, ...points.map((point) => point.plotRevenue)) / 3_000_000)) *
    1_000_000
  const ticks = [0, tickStep, 2 * tickStep, 3 * tickStep]
  return (
    <section className="panel revenue-chart" aria-labelledby={id}>
      <div className="section-heading">
        <h2 id={id}>Revenue won</h2>
        <span className="muted chart-period">Last 6 months</span>
      </div>
      {latest && (
        <p className="chart-stat">
          <strong>{money(latest.revenue_cents)}</strong> in {monthShort(latest.month)}
        </p>
      )}
      <div className="chart-plot" aria-hidden="true">
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart
            data={points}
            margin={{ left: 0, right: 15, top: 20, bottom: 0 }}
            accessibilityLayer={false}
          >
            <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="4 4" vertical={false} />
            <XAxis
              dataKey="month"
              tickFormatter={monthShort}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              width={67}
              ticks={ticks}
              domain={[0, 3 * tickStep]}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `USD ${shortUsd.format(Number(value) / 100).toLowerCase()}`}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              itemStyle={{ color: 'var(--chart-line)' }}
              cursor={tooltipCursor}
              labelFormatter={(label) => monthLong(String(label))}
              formatter={(_, _name, point) => [money(point.payload.revenue_cents), 'Revenue won']}
            />
            <Area
              type="linear"
              dataKey="plotRevenue"
              stroke="var(--chart-line)"
              strokeWidth={2.5}
              fill="var(--chart-area)"
              fillOpacity={1}
              activeDot={{ stroke: 'var(--surface)' }}
              dot={({ cx, cy, index }) => (
                <Dot
                  key={index}
                  cx={cx}
                  cy={cy}
                  r={index === months.length - 1 ? 5 : 3.5}
                  fill={index === months.length - 1 ? 'var(--green)' : 'var(--surface)'}
                  stroke="var(--chart-line)"
                  strokeWidth={2.5}
                />
              )}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <ChartValues months={months} type="revenue" />
    </section>
  )
}

function WinsChart({ months }: { months: Month[] }) {
  const id = useId()
  return (
    <section className="panel wins-chart" aria-labelledby={id}>
      <div className="section-heading">
        <h2 id={id}>Deals won</h2>
        <span className="muted chart-period">Last 6 months</span>
      </div>
      <p className="chart-stat">
        <strong>{months.reduce((sum, month) => sum + month.count, 0)}</strong> deals closed
      </p>
      <div className="chart-plot" aria-hidden="true">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart
            data={months}
            margin={{ top: 22, right: 0, left: 0, bottom: 0 }}
            accessibilityLayer={false}
          >
            <XAxis
              dataKey="month"
              tickFormatter={monthShort}
              tick={axisTick}
              tickLine={false}
              axisLine={{ stroke: 'var(--chart-axis)' }}
            />
            <YAxis
              hide
              domain={[0, (maximum: number) => Math.max(3, maximum)]}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              itemStyle={{ color: 'var(--chart-wins-tooltip-ink)' }}
              cursor={tooltipCursor}
              labelFormatter={(label) => monthLong(String(label))}
              formatter={(value) => [value, 'Deals won']}
            />
            <Bar
              dataKey="count"
              radius={[4, 4, 0, 0]}
              maxBarSize={35}
              minPointSize={1}
              isAnimationActive={false}
            >
              {months.map((month, index) => (
                <Cell
                  key={month.month}
                  fill={
                    month.count === 0
                      ? 'transparent'
                      : index === months.length - 1
                        ? 'var(--green)'
                        : 'var(--gold)'
                  }
                />
              ))}
              <LabelList dataKey="count" position="top" fill="var(--ink)" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartValues months={months} type="wins" />
    </section>
  )
}

export function SalesFunnel({ steps }: { steps: FunnelStep[] }) {
  const maximum = Math.max(1, ...steps.map((step) => Number(step.value_cents)))
  return (
    <section className="panel funnel-chart" aria-labelledby="funnel-heading">
      <div className="list-heading">
        <h2 id="funnel-heading">Sales funnel</h2>
      </div>
      <p className="muted">Value of deals that entered each stage. Deals can start at any stage.</p>
      <ul className="funnel-rows">
        {steps.map((step) => (
          <li className="funnel-row" key={step.stage} data-stage={step.stage}>
            <span>{step.stage}</span>
            <div className="funnel-track" aria-hidden="true">
              <div style={{ width: `${(Number(step.value_cents) / maximum) * 100}%` }} />
            </div>
            <strong className="numeric">{money(step.value_cents)}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function SalesCharts({ months }: { months: Month[] }) {
  return (
    <>
      <RevenueChart months={months} />
      <WinsChart months={months} />
    </>
  )
}
