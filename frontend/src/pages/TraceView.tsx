import { useState, useEffect } from 'react'
import type {
  Trace,
  WaterfallItem,
  ApiResponse,
} from '../types'

const API_BASE = '/agent-api/v1'

/** 树形渲染节点：保留瀑布图定位信息，并携带子 Span */
interface RenderSpan extends WaterfallItem {
  children: RenderSpan[]
  isRoot: boolean
}

/**
 * 链路跟踪页
 * <p>
 * 一条链路 = 一次用户 Query（面试开始/回答、RAG 问答、QuickAsk）。
 * 展示顺序遵循真实执行顺序：节点输入 → 子步骤（Tool/LLM）→ 节点输出，
 * 根节点的最终结果放在所有子步骤之后，避免"结果出现在 Prompt 之前"的错觉。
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

  const tree = buildTraceTree(traces)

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
          {tree.length === 0 ? (
            <div className="loading">暂无数据</div>
          ) : (
            tree.map(node => <SpanNodeView key={node.spanId} node={node} />)
          )}
        </div>
      )}
    </div>
  )
}

/**
 * 递归渲染一个 Span：
 * 1. 节点行 + 输入；
 * 2. 子步骤（按开始时间顺序）；
 * 3. 节点输出（根节点标记为最终汇总输出）。
 */
function SpanNodeView({ node }: { node: RenderSpan }) {
  const meta = (
    <div className="io-meta">
      {node.model && <span className="io-tag model">{node.model}</span>}
      {node.status && (
        <span className={`io-tag ${node.status === 'FAILURE' ? 'error' : 'ok'}`}>
          {node.status}
        </span>
      )}
    </div>
  )

  return (
    <>
      <div className="waterfall-row">
        <div className="waterfall-item">
          <div className="waterfall-label" title={node.name}>
            {'  '.repeat(node.depth)}{node.name}
          </div>
          <div className="waterfall-bar-container">
            <div
              className={`waterfall-bar ${node.type}`}
              style={{
                left: `${node.offsetPercent}%`,
                width: `${Math.max(node.durationPercent, 2)}%`,
              }}
            >
              {node.durationPercent > 10 ? `${node.durationMs.toFixed(0)}ms` : ''}
            </div>
          </div>
          <div className="waterfall-duration">{node.durationMs.toFixed(1)}ms</div>
        </div>

        {(node.input || node.output) && (
          <div className="waterfall-io">
            {meta}
            {node.input && <IoBlock label="输入" text={node.input} />}
          </div>
        )}
      </div>

      {node.children.map(child => <SpanNodeView key={child.spanId} node={child} />)}

      {node.output && (
        <div className={`waterfall-io${node.isRoot ? ' aggregate' : ''}`}>
          <IoBlock label={node.isRoot ? '最终输出（汇总）' : '输出'} text={node.output} />
        </div>
      )}
    </>
  )
}

/** 统一的输入/输出文本块，只展示有用内容 */
function IoBlock({ label, text }: { label: string; text: string }) {
  return (
    <div className="io-block">
      <span className="io-label">{label}</span>
      <pre className="io-text">{formatContent(text)}</pre>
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

/**
 * 构建 Span 树（按 start_time 正序），并计算瀑布图定位。
 * 子 Span 顺序 = 实际开始时间顺序，保证 Tool 在 LLM 之前/之后与真实执行一致。
 */
function buildTraceTree(traces: Trace[]): RenderSpan[] {
  if (traces.length === 0) return []

  const sorted = [...traces].sort(
    (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime(),
  )
  const times = sorted.flatMap(t => [
    new Date(t.start_time).getTime(),
    new Date(t.end_time).getTime(),
  ])
  const globalStart = Math.min(...times)
  const globalEnd = Math.max(...times)
  const totalDuration = globalEnd - globalStart || 1

  const spanMap = new Map<string, RenderSpan>()
  sorted.forEach(t => {
    const start = new Date(t.start_time).getTime()
    const end = new Date(t.end_time).getTime()
    const durationMs = end - start
    const attrs = parseAttributes(t.attributes)

    let type: WaterfallItem['type'] = 'trace'
    if (t.name === 'llm_call' || t.name === 'llm_metrics' || attrs.model || attrs.model_name) type = 'llm'
    else if (t.name?.startsWith('tool:') || t.name?.includes('tool')) type = 'tool'

    const input = typeof attrs.input === 'string' ? attrs.input : ''
    const output = typeof attrs.output === 'string' ? attrs.output : ''
    const model = typeof attrs.model === 'string' ? attrs.model : undefined
    const status = typeof attrs.error === 'string' && attrs.error
      ? 'FAILURE'
      : (typeof attrs.status === 'string' ? attrs.status : undefined)

    spanMap.set(t.span_id, {
      spanId: t.span_id,
      name: t.name || 'unknown',
      type,
      depth: 0,
      offsetPercent: ((start - globalStart) / totalDuration) * 100,
      durationPercent: (durationMs / totalDuration) * 100,
      durationMs,
      status,
      model,
      input,
      output,
      children: [],
      isRoot: true,
    })
  })

  const roots: RenderSpan[] = []
  sorted.forEach(t => {
    const node = spanMap.get(t.span_id)!
    if (t.parent_span_id && spanMap.has(t.parent_span_id)) {
      const parent = spanMap.get(t.parent_span_id)!
      node.depth = parent.depth + 1
      node.isRoot = false
      parent.children.push(node)
    } else {
      roots.push(node)
    }
  })

  return roots
}

export default TraceView
