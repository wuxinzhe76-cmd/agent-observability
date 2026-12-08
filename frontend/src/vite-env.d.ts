/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 为 true 时启用 Mock 数据（GitHub Pages 演示） */
  readonly VITE_DEMO_MODE?: string
  /** 构建产物部署路径，默认 /agent/ */
  readonly VITE_BASE_PATH?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
