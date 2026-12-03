import { useEffect, useMemo, useRef, useState } from 'react'

const PRIORITIES = ['高', '中', '低']
const FILTERS = ['全部', '高', '中', '低']

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || `请求失败（${res.status}）`)
  return body.data
}

export default function App() {
  const [tasks, setTasks] = useState([])
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState('中')
  const [filter, setFilter] = useState('全部')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState('')
  const [busyId, setBusyId] = useState(null)
  const inputRef = useRef(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const [list, health] = await Promise.all([
          request('/api/tasks'),
          fetch('/api/health').then((r) => r.json()).catch(() => ({})),
        ])
        if (!alive) return
        setTasks(list || [])
        setMode(health.mode || '')
      } catch (e) {
        if (alive) setError(e.message)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const visible = useMemo(
    () => (filter === '全部' ? tasks : tasks.filter((t) => t.priority === filter)),
    [tasks, filter],
  )

  const stats = useMemo(() => {
    const done = tasks.filter((t) => t.completed).length
    return {
      total: tasks.length,
      done,
      highLeft: tasks.filter((t) => t.priority === '高' && !t.completed).length,
    }
  }, [tasks])

  async function handleAdd(e) {
    e?.preventDefault()
    const clean = title.trim()
    if (!clean) {
      setError('先写点任务内容再添加吧')
      inputRef.current?.focus()
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const created = await request('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: clean, priority }),
      })
      setTasks((prev) => [created, ...prev])
      setTitle('')
      setPriority('中')
      inputRef.current?.focus()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function toggleTask(task) {
    setBusyId(task.id)
    setError('')
    try {
      const updated = await request(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: !task.completed }),
      })
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function removeTask(task) {
    setBusyId(task.id)
    setError('')
    try {
      await request(`/api/tasks/${task.id}`, { method: 'DELETE' })
      setTasks((prev) => prev.filter((t) => t.id !== task.id))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="page">
      <div className="glow glow-a" />
      <div className="glow glow-b" />

      <main className="app">
        <header className="head">
          <div>
            <h1>智能任务管理系统</h1>
            <p className="sub">写下今天要做的事，按优先级排好，一条一条干掉它。</p>
          </div>
          <span className={`badge ${mode === 'supabase' ? 'badge-cloud' : 'badge-local'}`}>
            {mode === 'supabase' ? 'Supabase 云端' : '本地演示'}
          </span>
        </header>

        <form className="composer" onSubmit={handleAdd}>
          <input
            ref={inputRef}
            className="composer-input"
            placeholder="要做什么？例如：把操作系统实验报告写完"
            value={title}
            maxLength={200}
            onChange={(e) => {
              setTitle(e.target.value)
              if (error) setError('')
            }}
          />
          <select
            className={`priority-select p-${priority}`}
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            aria-label="优先级"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}优先级
              </option>
            ))}
          </select>
          <button className="btn-add" type="submit" disabled={submitting}>
            {submitting ? '添加中…' : '添加'}
          </button>
        </form>

        {error && <div className="alert">{error}</div>}

        <section className="toolbar">
          <div className="filters">
            {FILTERS.map((f) => (
              <button
                key={f}
                className={`chip ${filter === f ? 'chip-on' : ''}`}
                onClick={() => setFilter(f)}
                type="button"
              >
                {f}
                <span className="chip-count">
                  {f === '全部' ? tasks.length : tasks.filter((t) => t.priority === f).length}
                </span>
              </button>
            ))}
          </div>
          <div className="stats">
            <span>共 {stats.total} 条</span>
            <span className="dot" />
            <span>已完成 {stats.done}</span>
            <span className="dot" />
            <span className={stats.highLeft ? 'warn' : ''}>高优先级待办 {stats.highLeft}</span>
          </div>
        </section>

        <section className="list">
          {loading ? (
            <div className="placeholder">正在加载任务…</div>
          ) : visible.length === 0 ? (
            <div className="placeholder">
              <div className="placeholder-icon">🗒️</div>
              <p>{filter === '全部' ? '还没有任务，从上面添加第一条吧' : `没有「${filter}」优先级的任务`}</p>
            </div>
          ) : (
            <ul>
              {visible.map((task) => (
                <li key={task.id} className={`task ${task.completed ? 'task-done' : ''}`}>
                  <button
                    className={`check ${task.completed ? 'check-on' : ''}`}
                    onClick={() => toggleTask(task)}
                    disabled={busyId === task.id}
                    title={task.completed ? '标记为未完成' : '标记为已完成'}
                    aria-label={task.completed ? '标记为未完成' : '标记为已完成'}
                  >
                    {task.completed ? '✓' : ''}
                  </button>

                  <div className="task-body">
                    <p className="task-title">{task.title}</p>
                    <div className="task-meta">
                      <span className={`tag tag-${task.priority}`}>{task.priority}</span>
                      <span className="task-state">{task.completed ? '已完成' : '进行中'}</span>
                      <span className="task-time">{formatTime(task.created_at)}</span>
                    </div>
                  </div>

                  <div className="task-actions">
                    <button
                      className="btn-ghost"
                      onClick={() => toggleTask(task)}
                      disabled={busyId === task.id}
                    >
                      {task.completed ? '恢复' : '完成'}
                    </button>
                    <button
                      className="btn-danger"
                      onClick={() => removeTask(task)}
                      disabled={busyId === task.id}
                    >
                      删除
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="foot">
          <span>Node.js + React + Supabase</span>
          <span>数据保存在云端，关掉浏览器再打开依然在</span>
        </footer>
      </main>
    </div>
  )
}

function formatTime(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  return sameDay
    ? `今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`
    : `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
