import 'dotenv/config'
import { mode } from './store.js'
import app from '../api/index.js'

const PORT = process.env.PORT || 3001

app.listen(PORT, () => {
  console.log(`\n  智能任务管理系统已启动`)
  console.log(`  地址：http://localhost:${PORT}`)
  console.log(`  数据模式：${mode === 'supabase' ? 'Supabase 云端数据库' : '本地 JSON 文件（演示模式）'}`)
  console.log(mode === 'supabase' ? '' : '  想连 Supabase：复制 .env.example 为 .env 并填入 URL / KEY 后重启\n')
})
