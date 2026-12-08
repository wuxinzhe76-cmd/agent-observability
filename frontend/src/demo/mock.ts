// 在线演示（GitHub Pages）使用的 Mock 数据
// 真实运行时（本地/服务器）不会加载本文件

type MockPayload = { status: 'success'; data: unknown[] }

const T0 = new Date('2026-12-08T10:00:00+08:00').getTime()
const at = (offsetMs: number): string => new Date(T0 + offsetMs).toISOString()

const traces = [
  {
    trace_id: 'demo-rag-0001',
    span_id: 'span-root',
    parent_span_id: '',
    name: 'rag_agent',
    start_time: at(0),
    end_time: at(1280),
    duration_ms: 1280,
    attributes: '{"agent":"interview-coach","session":"demo-session-01"}',
    created_at: at(1280),
  },
  {
    trace_id: 'demo-rag-0001',
    span_id: 'span-retrieve',
    parent_span_id: 'span-root',
    name: 'tool:retrieve_docs',
    start_time: at(30),
    end_time: at(190),
    duration_ms: 160,
    attributes: '{"tool_type":"rag","top_k":5,"hits":5}',
    created_at: at(190),
  },
  {
    trace_id: 'demo-rag-0001',
    span_id: 'span-llm',
    parent_span_id: 'span-root',
    name: 'llm_call',
    start_time: at(200),
    end_time: at(1100),
    duration_ms: 900,
    attributes: '{"model":"MiniMax-M3","provider":"minimax","input_tokens":512,"output_tokens":486,"stream":true}',
    created_at: at(1100),
  },
  {
    trace_id: 'demo-rag-0001',
    span_id: 'span-memory',
    parent_span_id: 'span-root',
    name: 'memory_write',
    start_time: at(1120),
    end_time: at(1200),
    duration_ms: 80,
    attributes: '{"store":"milvus","collection":"agent_memory"}',
    created_at: at(1200),
  },
  {
    trace_id: 'demo-agent-0002',
    span_id: 'span-root-2',
    parent_span_id: '',
    name: 'tool_agent',
    start_time: at(3600000),
    end_time: at(3600000 + 2240),
    duration_ms: 2240,
    attributes: '{"agent":"mcp-tool-agent"}',
    created_at: at(3600000 + 2240),
  },
  {
    trace_id: 'demo-agent-0002',
    span_id: 'span-tool-weather',
    parent_span_id: 'span-root-2',
    name: 'tool:get_weather',
    start_time: at(3600060),
    end_time: at(3600280),
    duration_ms: 220,
    attributes: '{"tool_type":"mcp","server":"weather-mcp"}',
    created_at: at(3600280),
  },
  {
    trace_id: 'demo-agent-0002',
    span_id: 'span-llm-2',
    parent_span_id: 'span-root-2',
    name: 'llm_call',
    start_time: at(3600300),
    end_time: at(3602100),
    duration_ms: 1800,
    attributes: '{"model":"DeepSeek-Chat","provider":"deepseek","input_tokens":286,"output_tokens":640,"stream":false}',
    created_at: at(3602100),
  },
  {
    trace_id: 'demo-agent-0003',
    span_id: 'span-root-3',
    parent_span_id: '',
    name: 'chat_agent',
    start_time: at(7200000),
    end_time: at(7200000 + 180),
    duration_ms: 180,
    attributes: '{"status":"error"}',
    created_at: at(7200000 + 180),
  },
]

const prompts = [
  {
    trace_id: 'demo-rag-0001',
    span_id: 'span-llm',
    model_name: 'MiniMax-M3',
    prompt: '请结合检索到的面试题，说明 Redis 持久化机制中 RDB 与 AOF 的区别。',
    response:
      'RDB 是某一时刻的全量快照，恢复快但可能丢失最后一次快照后的数据；AOF 追加写命令，数据更完整但文件更大、恢复更慢。生产环境通常采用 RDB + AOF 混合持久化。',
    input_tokens: 512,
    output_tokens: 486,
    latency_ms: 900,
    stream: true,
    status: 'success',
    error: '',
    created_at: at(1100),
  },
  {
    trace_id: 'demo-agent-0002',
    span_id: 'span-llm-2',
    model_name: 'DeepSeek-Chat',
    prompt: '调用天气工具后，如果接口超时应该如何降级？',
    response: '使用超时 + 重试 + 兜底话术：先重试一次，仍失败则返回缓存结果或提示用户稍后再试。',
    input_tokens: 286,
    output_tokens: 640,
    latency_ms: 1800,
    stream: false,
    status: 'success',
    error: '',
    created_at: at(3602100),
  },
]

const toolCalls = [
  {
    trace_id: 'demo-rag-0001',
    span_id: 'span-retrieve',
    tool_name: 'retrieve_docs',
    tool_type: 'rag',
    input_data: '{"query":"Redis 持久化"}',
    output_data: '{"hits":5,"top_score":0.86}',
    duration_ms: 160,
    status: 'success',
    error: '',
    attributes: '{"collection":"interview_arena_qa","top_k":5}',
    created_at: at(190),
  },
  {
    trace_id: 'demo-agent-0002',
    span_id: 'span-tool-weather',
    tool_name: 'get_weather',
    tool_type: 'mcp',
    input_data: '{"city":"Shanghai"}',
    output_data: '{"temperature":18,"weather":"cloudy"}',
    duration_ms: 220,
    status: 'success',
    error: '',
    attributes: '{"server":"weather-mcp"}',
    created_at: at(3600280),
  },
]

const sessions = [
  {
    session_id: 'demo-session-01',
    trace_id: 'demo-rag-0001',
    agent_name: 'interview-coach',
    user_input: '解释 Redis 持久化机制',
    final_response: 'RDB 全量快照 + AOF 追加日志，生产常用混合持久化。',
    total_spans: 4,
    total_tokens: 998,
    total_cost_usd: 0.0018,
    duration_ms: 1280,
    status: 'completed',
    created_at: at(1280),
  },
  {
    session_id: 'demo-session-02',
    trace_id: 'demo-agent-0002',
    agent_name: 'mcp-tool-agent',
    user_input: '上海今天天气如何？',
    final_response: '上海当前 18℃，多云。',
    total_spans: 3,
    total_tokens: 926,
    total_cost_usd: 0.0012,
    duration_ms: 2240,
    status: 'completed',
    created_at: at(3600000 + 2240),
  },
  {
    session_id: 'demo-session-03',
    trace_id: 'demo-agent-0003',
    agent_name: 'chat-agent',
    user_input: '（演示失败会话）',
    final_response: '上游模型超时',
    total_spans: 1,
    total_tokens: 0,
    total_cost_usd: 0,
    duration_ms: 180,
    status: 'error',
    created_at: at(7200000 + 180),
  },
]

const metrics = [
  {
    model_name: 'MiniMax-M3',
    provider: 'minimax',
    total_requests: 128,
    avg_prefill_ms: 210,
    avg_decode_ms: 620,
    avg_tps: 86.4,
    total_input_tokens: 65536,
    total_output_tokens: 61440,
    total_cost_usd: 0.42,
  },
  {
    model_name: 'DeepSeek-Chat',
    provider: 'deepseek',
    total_requests: 96,
    avg_prefill_ms: 260,
    avg_decode_ms: 780,
    avg_tps: 72.1,
    total_input_tokens: 41200,
    total_output_tokens: 38900,
    total_cost_usd: 0.21,
  },
  {
    model_name: 'Qwen3-32B',
    provider: 'dashscope',
    total_requests: 54,
    avg_prefill_ms: 340,
    avg_decode_ms: 950,
    avg_tps: 58.6,
    total_input_tokens: 22400,
    total_output_tokens: 19800,
    total_cost_usd: 0.16,
  },
]

const leaderboard = {
  slowest_tool: [
    { tool_name: 'web_search', tool_type: 'mcp', total_calls: 42, avg_duration_ms: 3120.5, max_duration_ms: 8600, error_count: 3, error_rate: 0.071 },
    { tool_name: 'pdf_parse', tool_type: 'mcp', total_calls: 18, avg_duration_ms: 2210.4, max_duration_ms: 5400, error_count: 1, error_rate: 0.056 },
    { tool_name: 'retrieve_docs', tool_type: 'rag', total_calls: 260, avg_duration_ms: 168.2, max_duration_ms: 720, error_count: 2, error_rate: 0.008 },
    { tool_name: 'get_weather', tool_type: 'mcp', total_calls: 35, avg_duration_ms: 220.6, max_duration_ms: 610, error_count: 1, error_rate: 0.029 },
  ],
  most_tokens: [
    { model_name: 'MiniMax-M3', total_input: 65536, total_output: 61440, total_tokens: 126976, request_count: 128 },
    { model_name: 'DeepSeek-Chat', total_input: 41200, total_output: 38900, total_tokens: 80100, request_count: 96 },
    { model_name: 'Qwen3-32B', total_input: 22400, total_output: 19800, total_tokens: 42200, request_count: 54 },
  ],
  most_failed: [
    { tool_name: 'web_search', tool_type: 'mcp', total_calls: 42, error_count: 3, error_rate: 0.071, avg_duration_ms: 3120.5 },
    { tool_name: 'retrieve_docs', tool_type: 'rag', total_calls: 260, error_count: 2, error_rate: 0.008, avg_duration_ms: 168.2 },
    { tool_name: 'pdf_parse', tool_type: 'mcp', total_calls: 18, error_count: 1, error_rate: 0.056, avg_duration_ms: 2210.4 },
    { tool_name: 'get_weather', tool_type: 'mcp', total_calls: 35, error_count: 1, error_rate: 0.029, avg_duration_ms: 220.6 },
  ],
}

export function mockResponse(path: string, params: URLSearchParams): MockPayload {
  const traceId = params.get('trace_id')
  const filterByTrace = <T extends { trace_id: string }>(rows: T[]): T[] =>
    traceId ? rows.filter(row => row.trace_id === traceId) : rows

  switch (path) {
    case '/traces':
      return { status: 'success', data: filterByTrace(traces) }
    case '/prompts':
      return { status: 'success', data: filterByTrace(prompts) }
    case '/tool-calls':
      return { status: 'success', data: filterByTrace(toolCalls) }
    case '/sessions':
      return { status: 'success', data: sessions }
    case '/metrics/compare':
      return { status: 'success', data: metrics }
    case '/leaderboard': {
      const metric = (params.get('metric') || 'slowest_tool') as keyof typeof leaderboard
      return { status: 'success', data: leaderboard[metric] ?? [] }
    }
    default:
      return { status: 'success', data: [] }
  }
}
