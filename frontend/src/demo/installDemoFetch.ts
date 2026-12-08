// 在线演示模式：拦截 /agent-api 请求并返回本地 Mock 数据
// 仅在构建时设置 VITE_DEMO_MODE=true 才会生效（GitHub Pages 演示用）

import { mockResponse } from './mock'

const API_PREFIX = '/agent-api/v1'

export function installDemoFetch(): void {
  if (import.meta.env.VITE_DEMO_MODE !== 'true') {
    return
  }

  const originalFetch = window.fetch.bind(window)

  window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url
    const url = new URL(rawUrl, window.location.origin)

    if (url.pathname.startsWith(API_PREFIX)) {
      const path = url.pathname.slice(API_PREFIX.length)
      const payload = mockResponse(path, url.searchParams)
      return Promise.resolve(
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
    }

    return originalFetch(input, init)
  }
}
