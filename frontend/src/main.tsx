import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { installDemoFetch } from './demo/installDemoFetch'
import './index.css'

// GitHub Pages 在线演示时开启：拦截 API 请求并返回 Mock 数据
installDemoFetch()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
