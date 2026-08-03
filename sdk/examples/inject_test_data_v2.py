"""
修正版测试数据灌入脚本 - 正确使用 span_type 和统一 trace_id
"""
import asyncio
import os
import sys
import time
import random
import json
from datetime import datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "sdk"))

from agent_insight_sdk import (
    TraceContext,
    SessionSDK,
    TraceAPI,
    AsyncBatchUploader,
    SpanData,
    set_current_context,
    clear_current_context,
)

BACKEND_URL = os.getenv("AGENT_INSIGHT_BACKEND", "http://localhost:8000")

async def inject_data():
    print(f"后端地址: {BACKEND_URL}")
    uploader = AsyncBatchUploader(backend_url=BACKEND_URL, batch_size=3)
    await uploader.start()

    models = ["gpt-4o", "gpt-4o-mini", "claude-3.5-sonnet", "deepseek-chat", "qwen-72b"]
    tools = ["calculator", "web_search", "rag_query", "code_executor", "file_reader"]
    agents = ["demo-agent", "rag-agent", "coding-agent", "mcp-agent"]

    for i in range(10):
        agent_name = random.choice(agents)
        model = random.choice(models)
        trace_id = f"trace-{i+1:04d}-{random.randint(100000,999999)}"
        session_id = f"session-{i+1:04d}-{random.randint(100000,999999)}"

        # 1. Trace spans (span_type="trace")
        now = datetime.now()
        trace_spans = [
            {"trace_id": trace_id, "span_id": f"span-{i+1}-root", "parent_span_id": "", "name": f"agent_flow_{i+1}", "start_time": now.isoformat(), "end_time": now.isoformat(), "span_type": "trace", "attributes": {"agent": agent_name}},
            {"trace_id": trace_id, "span_id": f"span-{i+1}-llm-1", "parent_span_id": f"span-{i+1}-root", "name": f"llm_call_round1_{i+1}", "start_time": now.isoformat(), "end_time": now.isoformat(), "span_type": "trace", "attributes": {"model": model, "round": 1}},
            {"trace_id": trace_id, "span_id": f"span-{i+1}-llm-2", "parent_span_id": f"span-{i+1}-root", "name": f"llm_call_round2_{i+1}", "start_time": now.isoformat(), "end_time": now.isoformat(), "span_type": "trace", "attributes": {"model": model, "round": 2}},
        ]
        await uploader.submit_batch(trace_spans) if hasattr(uploader, 'submit_batch') else [await uploader.submit(s) for s in trace_spans]

        # 2. LLM Metrics (span_type="llm_metrics")
        for round_num in [1, 2]:
            metrics_span = SpanData(
                trace_id=trace_id,
                span_id=f"span-{i+1}-llm-{round_num}",
                parent_span_id=f"span-{i+1}-root",
                name=f"llm_metrics_round{round_num}",
                start_time=now.isoformat(),
                end_time=now.isoformat(),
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

        # 3. Prompt logs (span_type="prompt") - top-level fields
        prompt_data = {
            "trace_id": trace_id,
            "span_id": f"span-{i+1}-llm-1",
            "span_type": "prompt",
            "model_name": model,
            "prompt": f"用户问题 #{i+1}: 请帮我分析一下微服务架构的优缺点，包括服务拆分原则、数据一致性方案和运维挑战。",
            "response": f"微服务架构分析：\n\n优点：\n1. 服务独立部署，故障隔离\n2. 技术栈灵活，可按需选型\n3. 独立扩展，资源利用率高\n4. 团队自治，开发效率提升\n\n缺点：\n1. 分布式事务复杂，需要 Saga 或 TCC\n2. 服务间通信增加延迟\n3. 运维成本高，需要完善监控\n4. 数据一致性需要最终一致方案\n\n建议：根据团队规模和业务复杂度决定是否拆分。",
            "input_tokens": random.randint(100, 500),
            "output_tokens": random.randint(100, 800),
            "latency_ms": random.uniform(200, 1500),
            "stream": random.choice([True, False]),
            "status": "success",
            "error": "",
        }
        await uploader.submit(prompt_data)

        # 4. Tool calls (span_type="tool_call") - top-level fields, NOT "tool"
        num_tools = random.randint(1, 3)
        for j in range(num_tools):
            tool_name = random.choice(tools)
            tool_data = {
                "trace_id": trace_id,
                "span_id": f"span-{i+1}-tool-{j+1}",
                "span_type": "tool_call",
                "tool_name": tool_name,
                "tool_type": random.choice(["math", "search", "retrieval", "code", "io"]),
                "input_data": json.dumps({"query": f"microservice analysis {i+1}", "context": "architecture review"}, ensure_ascii=False),
                "output_data": json.dumps({"result": f"found {random.randint(3, 15)} relevant items", "score": random.uniform(0.7, 0.99)}, ensure_ascii=False),
                "duration_ms": random.uniform(10, 500),
                "status": random.choice(["success", "success", "success", "error"]),
                "error": "" if random.random() > 0.2 else "Connection timeout",
                "attributes": {"round": j+1},
            }
            await uploader.submit(tool_data)

        # 5. Session (span_type="session")
        session_data = {
            "trace_id": trace_id,
            "session_id": session_id,
            "span_type": "session",
            "agent_name": agent_name,
            "user_input": f"用户问题 #{i+1}: 请帮我分析一下微服务架构的优缺点，包括服务拆分原则、数据一致性方案和运维挑战。这是第{i+1}个测试会话，用于验证Agent可观测性系统的完整功能。",
            "final_response": f"微服务架构分析完成。共进行了 {num_tools} 次工具调用和 2 轮 LLM 推理。主要结论：微服务适合大型团队，需要完善的CI/CD和监控体系。",
            "total_spans": 2 + num_tools,
            "total_tokens": random.randint(500, 3000),
            "total_cost_usd": random.uniform(0.005, 0.1),
            "duration_ms": random.uniform(1000, 5000),
            "status": "completed",
        }
        await uploader.submit(session_data)

        print(f"  Session {i+1}/10 完成 (agent={agent_name}, model={model}, tools={num_tools}, trace={trace_id[:20]})")

    await asyncio.sleep(2)
    await uploader.stop()
    print("\n✅ 测试数据灌入完成！")


if __name__ == "__main__":
    asyncio.run(inject_data())
