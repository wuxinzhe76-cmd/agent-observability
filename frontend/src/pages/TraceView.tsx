import { useState, useEffect } from 'react'
import type {
  Trace,
  WaterfallItem,
  ApiResponse,
} from '../types'

const API_BASE = '/agent-api/v1'

/** 带有 children 的 span 树节点 */
interface SpanNode extends Trace {
  children: SpanNode[]
}

/**
 * 链路跟踪页
 * <p>
 * 一条链路 = 一次用户 Query（面试开始/回答、RAG 问答、QuickAsk），
 * 不再包含登录等普通 HTTP 请求。
 * 每个 Span 展示其输入与输出，只保留有用内容，不展示原始属性表。
 */
function TraceView() {
  const [selectedTrace, setSelectedTrace] = useState<string | null>(null)
  const [traceList, setTraceList] = useState<Trace[]>([])
  const [traces, setTraces] = useState<Trace[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_BASE}/traces`)
      .then(res => res.json() as Promise<ApiResponse<Trace>>)
      .then(data => {
        if (data.status === 'success') {
          setTraceList(uniqueRootTraces(data.data || []))
        }
      })
      .catch(err => console.error('Failed to load traces:', err))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedTrace) return
    fetch(`${API_BASE}/traces?trace_id=${selectedTrace}`)
      .then(res => res.json() as Promise<ApiResponse<Trace>>)
      .then(data => {
        if (data.status === 'success') setTraces(data.data || [])
      })
      .catch(err => console.error('Failed to load trace detail:', err))
  }, [selectedTrace])

  const waterfallData = buildWaterfall(traces)

  return (
    <div>
      <h2 className="page-title">链路跟踪 (Trace View)</h2>

      <div className="trace-selector">
        <select
          value={selectedTrace ?? ''}
          onChange={e => setSelectedTrace(e.target.value)}
        >
          <option value="">选择一条用户 Query 链路...</option>
          {traceList.map(t => (
            <option key={t.trace_id} value={t.trace_id}>
              {t.trace_id.slice(0, 8)}... - {t.name} ({new Date(t.start_time).toLocaleString()})
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="loading">加载中...</div>
      ) : !selectedTrace ? (
        <div className="loading">请选择一条用户 Query 链路查看瀑布图</div>
      ) : (
        <div className="waterfall">
          {waterfallData.length === 0 ? (
            <div className="loading">暂无数据</div>
          ) : (
            waterfallData.map(item => (
              <div className="waterfall-row" key={item.spanId}>
                <div className="waterfall-item">
                  <div className="waterfall-label" title={item.name}>
                    {'  '.repeat(item.depth)}{item.name}
                  </div>
                  <div className="waterfall-bar-container">
                    <div
                      className={`waterfall-bar ${item.type}`}
                      style={{
                        left: `${item.offsetPercent}%`,
                        width: `${Math.max(item.durationPercent, 2)}%`,
                      }}
                    >
                      {item.durationPercent > 10 ? `${item.durationMs.toFixed(0)}ms` : ''}
                    </div>
                  </div>
                  <div className="waterfall-duration">{item.durationMs.toFixed(1)}ms</div>
                </div>

                {(item.input || item.output) && (
                  <div className="waterfall-io">
                    <div className="io-meta">
                      {item.model && <span className="io-tag model">{item.model}</span>}
                      {item.status && (
                        <span className={`io-tag ${item.status === 'FAILURE' ? 'error' : 'ok'}`}>
                          {item.status}
                        </span>
                      )}
                    </div>
                    {item.input && (
                      <div className="io-block">
                        <span className="io-label">输入</span>
                        <pre className="io-text">{formatContent(item.input)}</pre>
                      </div>
                    )}
                    {item.output && (
                      <div className="io-block">
                        <span className="io-label">输出</span>
                        <pre className="io-text">{formatContent(item.output)}</pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

// ---- helpers ----

/** 每条链路只取根 Span（parent_span_id 为空），避免下拉框出现子 Span 名称 */
function uniqueRootTraces(data: Trace[]): Trace[] {
  const map = new Map<string, Trace>()
  data.forEach(t => {
    const existing = map.get(t.trace_id)
    if (!existing || (!t.parent_span_id && existing.parent_span_id)) {
      map.set(t.trace_id, t)
    }
  })
  return Array.from(map.values())
}

/** 只提取 input/output 等有用字段，忽略原始属性表 */
function parseAttributes(raw: string | Record<string, unknown> | undefined): Record<string, unknown> {
  if (!raw) return {}
  if (typeof raw === 'object') return raw
  try {
    return JSON.parse(raw || '{}')
  } catch {
    return {}
  }
}

/** JSON 字符串格式化；普通文本原样展示 */
function formatContent(text: string): string {
  const trimmed = text.trim()
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    return text
  }
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2)
  } catch {
    return text
  }
}

function buildWaterfall(traces: Trace[]): WaterfallItem[] {
  if (traces.length === 0) return []

  const times = traces.flatMap(t => [
    new Date(t.start_time).getTime(),
    new Date(t.end_time).getTime(),
  ])
  const globalStart = Math.min(...times)
  const globalEnd = Math.max(...times)
  const totalDuration = globalEnd - globalStart || 1

  const spanMap = new Map<string, SpanNode>()
  traces.forEach(t => {
    spanMap.set(t.span_id, { ...t, children: [] })
  })

  const roots: SpanNode[] = []
  traces.forEach(t => {
    const span = spanMap.get(t.span_id)!
    if (t.parent_span_id && spanMap.has(t.parent_span_id)) {
      spanMap.get(t.parent_span_id)!.children.push(span)
    } else {
      roots.push(span)
    }
  })

  const result: WaterfallItem[] = []

  function flatten(spans: SpanNode[], depth: number): void {
    spans.forEach(span => {
      const start = new Date(span.start_time).getTime()
      const end = new Date(span.end_time).getTime()
      const durationMs = end - start
      const offsetPercent = ((start - globalStart) / totalDuration) * 100
      const durationPercent = (durationMs / totalDuration) * 100

      const attrs = parseAttributes(span.attributes)
      let type: WaterfallItem['type'] = 'trace'
      if (span.name === 'llm_call' || span.name === 'llm_metrics' || attrs.model || attrs.model_name) type = 'llm'
      else if (span.name?.startsWith('tool:') || span.name?.includes('tool')) type = 'tool'

      const input = typeof attrs.input === 'string' ? attrs.input : ''
      const output = typeof attrs.output === 'string' ? attrs.output : ''
      const model = typeof attrs.model === 'string' ? attrs.model : undefined
      const status = typeof attrs.error === 'string' && attrs.error
        ? 'FAILURE'
        : (typeof attrs.status === 'string' ? attrs.status : undefined)

      result.push({
        spanId: span.span_id,
        name: span.name || 'unknown',
        type,
        depth,
        offsetPercent,
        durationPercent,
        durationMs,
        status,
        model,
        input,
        output,
      })

      flatten(span.children, depth + 1)
    })
  }

  flatten(roots, 0)
  return result
}

export default TraceView
