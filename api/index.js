import express from 'express'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  HttpError,
  createTask,
  deleteTask,
  listTasks,
  mode,
  updateTask,
} from '../server/store.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()

app.use(express.json())

// 简易 CORS（前端开发时走 Vite 代理，部署同源，这里只是兜底）
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

app.get('/api/health', (req, res) => {
  res.json({ ok: true, mode, time: new Date().toISOString() })
})

app.get('/api/tasks', async (req, res, next) => {
  try {
    const data = await listTasks()
    res.json({ data })
  } catch (err) {
    next(err)
  }
})

app.post('/api/tasks', async (req, res, next) => {
  try {
    const data = await createTask(req.body || {})
    res.status(201).json({ data })
  } catch (err) {
    next(err)
  }
})

app.patch('/api/tasks/:id', async (req, res, next) => {
  try {
    const data = await updateTask(req.params.id, req.body || {})
    res.json({ data })
  } catch (err) {
    next(err)
  }
})

app.delete('/api/tasks/:id', async (req, res, next) => {
  try {
    const data = await deleteTask(req.params.id)
    res.json({ data })
  } catch (err) {
    next(err)
  }
})

app.use('/api', (req, res) => {
  res.status(404).json({ error: '接口不存在' })
})

// 本地运行时同时托管前端构建产物
const distDir = path.resolve(__dirname, '../client/dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('*', (req, res) => res.sendFile(path.join(distDir, 'index.html')))
}

// 统一错误处理
app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message })
  }
  console.error('[api error]', err)
  const message =
    err?.code === 'PGRST205' || /relation .* does not exist/i.test(err?.message || '')
      ? 'tasks 表不存在，请先在 Supabase SQL Editor 执行建表语句'
      : /row-level security/i.test(err?.message || '')
        ? '被 RLS 策略拦截，请先执行开放读写策略的 SQL'
        : err?.message || '服务器内部错误'
  res.status(500).json({ error: message })
})

export default app
