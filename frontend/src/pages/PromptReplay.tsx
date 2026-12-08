import { useState, useEffect } from 'react'
import type { Trace, PromptLog, ToolCall, ApiResponse } from '../types'

const API_BASE = '/agent-api/v1'
const FETCH_LIMIT = 200

/**
 * Prompt 记录页
 * <p>
 * 打开页面即加载最近的全部 Prompt / Tool 调用记录，
 * 不再要求先选择某条链路（之前的空页面就是被这个交互挡住的）。
 * 链路下拉框仅作为可选的筛选条件。
 */
function PromptRecords() {
  const [traces, setTraces] = useState<Trace[]>([])
  const [selectedTrace, setSelectedTrace] = useState<string>('')
  const [prompts, setPrompts] = useState<PromptLog[]>([])
  const [toolCalls, setToolCalls] = useState<ToolCall[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_BASE}/traces?limit=${FETCH_LIMIT}`)
      .then(res => res.json() as Promise<ApiResponse<Trace>>)
      .then(data => {
        if (data.status === 'success') {
          setTraces(uniqueRootTraces(data.data || []))
        }
      })
      .catch(err => console.error('Failed to load traces:', err))
  }, [])

  useEffect(() => {
    setLoading(true)
    const suffix = selectedTrace ? `&trace_id=${selectedTrace}` : ''
    Promise.all([
      fetch(`${API_BASE}/prompts?limit=${FETCH_LIMIT}${suffix}`)
        .then(res => res.json() as Promise<ApiResponse<PromptLog>>),
      fetch(`${API_BASE}/tool-calls?limit=${FETCH_LIMIT}${suffix}`)
        .then(res => res.json() as Promise<ApiResponse<ToolCall>>),
    ])
      .then(([promptData, toolData]) => {
        setPrompts(promptData.status === 'success' ? promptData.data || [] : [])
        setToolCalls(toolData.status === 'success' ? toolData.data || [] : [])
      })
      .catch(err => console.error('Failed to load prompt records:', err))
      .finally(() => setLoading(false))
  }, [selectedTrace])

  return (
    <div>
      <h2 className="page-title">Prompt 记录 (Prompt Log)</h2>

      <div className="trace-selector">
        <select value={selectedTrace} onChange={e => setSelectedTrace(e.target.value)}>
          <option value="">全部记录（最近 {FETCH_LIMIT} 条）</option>
          {traces.map(t => (
            <option key={t.trace_id} value={t.trace_id}>
              {t.trace_id.slice(0, 8)}... - {t.name} ({new Date(t.start_time).toLocaleString()})
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="loading">加载中...</div>
      ) : (
        <div className="replay-container">
          <section className="replay-section">
            <h3>LLM 调用记录 ({prompts.length})</h3>
            {prompts.length === 0 ? (
              <div className="loading">暂无 LLM 调用记录</div>
            ) : (
              prompts.map((p, idx) => (
                <div className="prompt-card" key={`${p.trace_id}-${p.span_id}-${idx}`}>
                  <div className="prompt-header">
                    <span className="prompt-model">{p.model_name}</span>
                    <span className={`prompt-status ${p.status}`}>{p.status}</span>
                    <span className="prompt-tokens">
                      {p.input_tokens} &rarr; {p.output_tokens} tokens
                    </span>
                    <span className="prompt-latency">{p.latency_ms?.toFixed(0)}ms</span>
                    {p.stream && <span className="prompt-stream">stream</span>}
                    <span className="prompt-trace">trace: {p.trace_id.slice(0, 8)}</span>
                  </div>
                  <div className="prompt-content">
                    <div className="prompt-input">
                      <strong>Prompt:</strong>
                      <pre>{p.prompt}</pre>
                    </div>
                    <div className="prompt-output">
                      <strong>Response:</strong>
                      <pre>{p.response}</pre>
                    </div>
                    {p.error && (
                      <div className="prompt-error">
                        <strong>Error:</strong> {p.error}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="replay-section">
            <h3>Tool 调用记录 ({toolCalls.length})</h3>
            {toolCalls.length === 0 ? (
              <div className="loading">暂无 Tool 调用记录</div>
            ) : (
              toolCalls.map((tc, idx) => {
                const attrs = parseToolAttrs(tc.attributes)
                return (
                  <div className="tool-card" key={`${tc.trace_id}-${tc.span_id}-${idx}`}>
                    <div className="tool-header">
                      <span className="tool-name">{tc.tool_name}</span>
                      <span className="tool-type">{tc.tool_type}</span>
                      {attrs.tool_subtype && (
                        <span className={`tool-subtype ${attrs.tool_subtype}`}>{attrs.tool_subtype}</span>
                      )}
                      <span className={`tool-status ${tc.status}`}>{tc.status}</span>
                      <span className="tool-duration">{tc.duration_ms?.toFixed(0)}ms</span>
                      <span className="prompt-trace">trace: {tc.trace_id.slice(0, 8)}</span>
                    </div>
                    {(attrs.mcp_server || attrs.mcp_tool || attrs.rag_vector_db || attrs.rag_top_k || attrs.rag_recall_count) && (
                      <div className="tool-meta">
                        {attrs.mcp_server && <span className="meta-tag">MCP Server: {attrs.mcp_server}</span>}
                        {attrs.mcp_tool && <span className="meta-tag">MCP Tool: {attrs.mcp_tool}</span>}
                        {attrs.rag_vector_db && <span className="meta-tag">Vector DB: {attrs.rag_vector_db}</span>}
                        {attrs.rag_top_k != null && <span className="meta-tag">Top K: {attrs.rag_top_k}</span>}
                        {attrs.rag_recall_count != null && <span className="meta-tag">Recall: {attrs.rag_recall_count}</span>}
                      </div>
                    )}
                    <div className="tool-content">
                      <div className="tool-input">
                        <strong>Input:</strong>
                        <pre>{tc.input_data}</pre>
                      </div>
                      <div className="tool-output">
                        <strong>Output:</strong>
                        <pre>{tc.output_data}</pre>
                      </div>
                      {tc.error && (
                        <div className="tool-error">
                          <strong>Error:</strong> {tc.error}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default PromptRecords

// ---- helpers ----

/** 每条链路只取根 Span（parent_span_id 为空），用于筛选下拉框 */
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

interface ToolAttrs {
  tool_subtype?: string
  mcp_server?: string
  mcp_tool?: string
  mcp_protocol_version?: string
  rag_vector_db?: string
  rag_top_k?: number
  rag_recall_count?: number
}

function parseToolAttrs(raw: string | Record<string, unknown> | undefined): ToolAttrs {
  if (!raw) return {}
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw
    return parsed || {}
  } catch {
    return {}
  }
}
