"""
灌入测试数据到 Agent-Observability 后端
不需要 LLM API Key，直接通过 HTTP 接口上报 mock 数据
"""
import asyncio
import sys
import os
import time
import random
from datetime import datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "sdk"))

from agent_insight_sdk import (
    TraceContext,
    SessionSDK,
    ToolSDK,
    TraceAPI,
    AsyncBatchUploader,
    SpanData,
    set_current_context,
    clear_current_context,
)

BACKEND_URL = os.getenv("AGENT_INSIGHT_BACKEND", "http://localhost:8000")

async def inject_data():
    print(f"后端地址: {BACKEND_URL}")
    uploader = AsyncBatchUploader(backend_url=BACKEND_URL, batch_size=5)
    await uploader.start()

    trace_api = TraceAPI(uploader)
    session_sdk = SessionSDK(uploader)

    models = ["gpt-4o", "gpt-4o-mini", "claude-3.5-sonnet", "deepseek-chat", "qwen-72b"]
    tools = ["calculator", "web_search", "rag_query", "code_executor", "file_reader"]
    agents = ["demo-agent", "rag-agent", "coding-agent", "mcp-agent"]

    # 生成 10 个 Session，每个有多个 Span
    for i in range(10):
        agent_name = random.choice(agents)
        model = random.choice(models)

        # 开始 Session
        sess = session_sdk.start_session(
            name=f"session_{i+1}",
            agent_name=agent_name,
            user_input=f"用户问题 #{i+1}: 请帮我分析一下微服务架构的优缺点",
        )

        # 根 Span
        root_ctx = trace_api.start_trace(name=f"agent_flow_{i+1}")
        set_current_context(root_ctx)

        # LLM 调用 Span
        llm_span = trace_api.start_span(
            name=f"llm_call_{i+1}",
            attributes={"model": model, "round": 1},
        )
        time.sleep(random.uniform(0.1, 0.3))
        trace_api.end_span(llm_span, span_type="trace")

        # LLM 指标 Span
        metrics_span = SpanData(
            trace_id=sess.session_id,
            span_id=llm_span.span_id,
            parent_span_id=llm_span.parent_span_id,
            name="llm_metrics",
            start_time=datetime.utcnow().isoformat(),
            end_time=datetime.utcnow().isoformat(),
            span_type="llm_metrics",
            attributes={
                "model_name": model,
                "provider": random.choice(["openai", "anthropic", "deepseek", "alibaba"]),
                "prefill_ms": random.uniform(50, 300),
                "decode_ms": random.uniform(100, 800),
                "input_tokens": random.randint(100, 2000),
                "output_tokens": random.randint(50, 1000),
                "tps": random.uniform(500, 5000),
                "cost_usd": random.uniform(0.001, 0.05),
            },
        )
        await uploader.submit(metrics_span)

        # Prompt 日志 Span
        prompt_span = SpanData(
            trace_id=sess.session_id,
            span_id=f"prompt_{i+1}",
            parent_span_id=llm_span.span_id,
            name="prompt_log",
            start_time=datetime.utcnow().isoformat(),
            end_time=datetime.utcnow().isoformat(),
            span_type="prompt",
            attributes={
                "model_name": model,
                "prompt": f"请分析微服务架构的优缺点。问题编号: {i+1}",
                "response": f"微服务架构的优点包括：1. 服务独立部署 2. 技术栈灵活 3. 可独立扩展。缺点包括：1. 分布式复杂性 2. 数据一致性挑战 3. 运维成本高。",
                "input_tokens": random.randint(100, 500),
                "output_tokens": random.randint(100, 800),
                "latency_ms": random.uniform(200, 1500),
                "stream": random.choice([True, False]),
                "status": "success",
            },
        )
        await uploader.submit(prompt_span)

        # Tool 调用（随机 1-3 个）
        num_tools = random.randint(1, 3)
        for j in range(num_tools):
            tool_name = random.choice(tools)
            tool_span = trace_api.start_span(
                name=f"tool_{tool_name}_{i+1}_{j+1}",
                attributes={"tool": tool_name, "round": j+1},
            )

            # Tool 数据 Span
            tool_data_span = SpanData(
                trace_id=sess.session_id,
                span_id=tool_span.span_id,
                parent_span_id=tool_span.parent_span_id,
                name=f"tool_call_{tool_name}",
                start_time=datetime.utcnow().isoformat(),
                end_time=datetime.utcnow().isoformat(),
                span_type="tool",
                attributes={
                    "tool_name": tool_name,
                    "tool_type": random.choice(["math", "search", "retrieval", "code", "io"]),
                    "input_data": f'{{"query": "microservice architecture {i+1}"}}',
                    "output_data": f'{{"result": "found {random.randint(3, 15)} relevant items"}}',
                    "duration_ms": random.uniform(10, 500),
                    "status": random.choice(["success", "success", "success", "error"]),
                    "error": "" if random.random() > 0.2 else "Connection timeout",
                },
            )
            await uploader.submit(tool_data_span)
            time.sleep(random.uniform(0.05, 0.2))
            trace_api.end_span(tool_span, span_type="trace")

        # 第二轮 LLM 调用
        llm_span2 = trace_api.start_span(
            name=f"llm_call_2_{i+1}",
            attributes={"model": model, "round": 2},
        )
        time.sleep(random.uniform(0.1, 0.2))

        metrics_span2 = SpanData(
            trace_id=sess.session_id,
            span_id=llm_span2.span_id,
            parent_span_id=llm_span2.parent_span_id,
            name="llm_metrics_2",
            start_time=datetime.utcnow().isoformat(),
            end_time=datetime.utcnow().isoformat(),
            span_type="llm_metrics",
            attributes={
                "model_name": model,
                "provider": random.choice(["openai", "anthropic", "deepseek", "alibaba"]),
                "prefill_ms": random.uniform(50, 200),
                "decode_ms": random.uniform(100, 600),
                "input_tokens": random.randint(200, 1500),
                "output_tokens": random.randint(50, 500),
                "tps": random.uniform(800, 4000),
                "cost_usd": random.uniform(0.001, 0.03),
            },
        )
        await uploader.submit(metrics_span2)
        trace_api.end_span(llm_span2, span_type="trace")

        # 结束 Session
        session_sdk.end_session(
            sess,
            final_response=f"微服务架构分析完成。共进行了 {num_tools} 次工具调用和 2 轮 LLM 推理。",
            status="completed",
        )

        clear_current_context()
        print(f"  Session {i+1}/10 完成 (agent={agent_name}, model={model}, tools={num_tools})")

    # 等待所有数据上传完成
    await asyncio.sleep(2)
    await uploader.stop()
    print("\n✅ 测试数据灌入完成！共 10 个 Session，包含 trace/llm_metrics/prompt/tool 多种 Span 类型。")


if __name__ == "__main__":
    asyncio.run(inject_data())
