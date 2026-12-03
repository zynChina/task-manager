// 数据层：优先使用 Supabase（配置了环境变量时），否则退化为本地 JSON 文件，
// 方便没有数据库时也能把整套功能跑起来看效果。
import fs from 'node:fs/promises'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

const TABLE = 'tasks'
const URL = process.env.SUPABASE_URL
const KEY = process.env.SUPABASE_ANON_KEY

export const mode = URL && KEY ? 'supabase' : 'local'

let supabase = null
if (mode === 'supabase') {
  supabase = createClient(URL, KEY, { auth: { persistSession: false } })
}

/* ---------------- 本地 JSON 存储（演示用） ---------------- */
const DATA_DIR = process.env.DATA_DIR || (process.env.VERCEL ? '/tmp' : path.join(process.cwd(), 'data'))
const DATA_FILE = path.join(DATA_DIR, 'tasks.json')

async function readLocal() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8')
    const list = JSON.parse(raw)
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

async function writeLocal(list) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.writeFile(DATA_FILE, JSON.stringify(list, null, 2), 'utf8')
}

/* ---------------- 统一接口 ---------------- */
export function normalizePriority(p) {
  return ['高', '中', '低'].includes(p) ? p : '中'
}

export async function listTasks() {
  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data
  }
  const list = await readLocal()
  return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

export async function createTask({ title, priority }) {
  const cleanTitle = String(title || '').trim()
  if (!cleanTitle) throw new HttpError(400, '任务标题不能为空')
  if (cleanTitle.length > 200) throw new HttpError(400, '任务标题不能超过 200 个字符')

  const payload = { title: cleanTitle, priority: normalizePriority(priority), completed: false }

  if (mode === 'supabase') {
    const { data, error } = await supabase.from(TABLE).insert(payload).select().single()
    if (error) throw error
    return data
  }

  const list = await readLocal()
  const id = list.reduce((max, t) => Math.max(max, Number(t.id) || 0), 0) + 1
  const row = { id, ...payload, created_at: new Date().toISOString() }
  list.push(row)
  await writeLocal(list)
  return row
}

export async function updateTask(id, { completed }) {
  if (typeof completed !== 'boolean') throw new HttpError(400, 'completed 必须是布尔值')

  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from(TABLE)
      .update({ completed })
      .eq('id', id)
      .select()
      .maybeSingle()
    if (error) throw error
    if (!data) throw new HttpError(404, '任务不存在')
    return data
  }

  const list = await readLocal()
  const row = list.find((t) => String(t.id) === String(id))
  if (!row) throw new HttpError(404, '任务不存在')
  row.completed = completed
  await writeLocal(list)
  return row
}

export async function deleteTask(id) {
  if (mode === 'supabase') {
    const { data, error } = await supabase.from(TABLE).delete().eq('id', id).select().maybeSingle()
    if (error) throw error
    if (!data) throw new HttpError(404, '任务不存在')
    return data
  }

  const list = await readLocal()
  const index = list.findIndex((t) => String(t.id) === String(id))
  if (index === -1) throw new HttpError(404, '任务不存在')
  const [removed] = list.splice(index, 1)
  await writeLocal(list)
  return removed
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
