# 智能任务管理系统（练习二 · 完整可运行版）

Node.js + React + Supabase 全栈实现，已按手册要求全部做完：输入框 + 优先级下拉添加任务、列表倒序、优先级标签、完成/删除、按优先级筛选、已完成删除线，数据落 Supabase 云端。

## 已上线信息

| 项目 | 地址 / 值 |
| --- | --- |
| 线上站点 | https://task-manager-seven-cyan-61.vercel.app |
| GitHub 仓库 | https://github.com/zynChina/task-manager |
| Supabase 项目 ID | `tkrgpeukcnnkurbexgsn`（Southeast Asia / Singapore） |
| Vercel 项目 | zyn-china / task-manager |

改完代码 push 到 main，Vercel 会自动重新部署。

![界面预览](./preview.png)

---

## 一、目录结构

```
task-manager/
├── api/index.js            # Express 应用（本地 + Vercel Serverless 共用）
├── server/
│   ├── index.js            # 本地启动入口，同时托管前端构建产物
│   └── store.js            # 数据层：有 Supabase 配置走云端，没配置走本地 JSON
├── client/                 # React + Vite 前端
│   └── src/App.jsx         # 全部界面逻辑
├── supabase/schema.sql     # 建表 + RLS 策略 + 示例数据（一次性执行）
├── vercel.json             # Vercel 构建 / 路由配置
├── .env.example            # 环境变量模板
└── package.json
```

## 二、本地跑起来（3 分钟）

```bash
cd task-manager
npm install
npm install --prefix client
npm --prefix client run build
npm start
```

打开 http://localhost:3001 即可使用。

想边改边看，开两个终端：

```bash
# 终端 1：后端
npm run dev:api
# 终端 2：前端（Vite 已配好 /api 代理）
npm run dev:web
```

> 没配 Supabase 时是「本地演示模式」，数据存在 `data/tasks.json`，功能完全一样，方便先看效果。配好 `.env` 重启就自动切到云端。

## 三、接自己的 Supabase

1. 登录 https://supabase.com → **New Project**
   - Name：`task-manager`
   - Database Password：设一个强密码并记下来
   - Region：`Southeast Asia (Singapore)`
   - 等 1~2 分钟状态变 **Active**

2. 左侧 **SQL Editor → New query**，把 `supabase/schema.sql` 全文粘进去 → **Run**。
   看到 `Success. No rows returned` 即成功（里面已包含建表、RLS 策略、示例数据三段）。

3. 左侧齿轮 **Project Settings → API Keys**，复制两个值：
   - **Project URL**：`https://xxxx.supabase.co`
   - **Publishable key**：`sb_publishable_xxxx`
   > `sb_secret_...` 是保密密钥，绝不能写进前端、不能传 GitHub。

4. 在项目根目录建 `.env`（复制 `.env.example` 改名）：

```env
SUPABASE_URL=https://你的项目ID.supabase.co
SUPABASE_ANON_KEY=sb_publishable_你的key
```

5. 重启 `npm start`，页面右上角标签会从「本地演示」变成「Supabase 云端」；
   去 Supabase 的 **Table Editor → tasks** 能看到你加的数据。

接口自检（可选）：

```bash
curl http://localhost:3001/api/health   # {"ok":true,"mode":"supabase",...}
```

## 四、上传 GitHub

1. GitHub → 右上角 **+ → New repository**
   - Repository name：`task-manager`
   - 选 **Public**（Vercel 免费版需要公开仓库）
   - **不要**勾 Add a README file（避免冲突）
   - Create repository

2. 项目根目录执行（把用户名换成你的）：

```bash
cd task-manager
git init
git add .
git commit -m "init: 智能任务管理系统"
git remote add origin https://github.com/你的用户名/task-manager.git
git branch -M main
git push -u origin main
```

3. 弹窗要求登录时，选 **Sign in with your browser** 授权即可（GitHub 已不支持账号密码 push）。
   或者提前配 SSH key。

4. 推完去仓库页面刷新，确认：
   - 代码文件齐全
   - **没有 `.env`**（`.gitignore` 已排除；万一手滑传了，立刻去 Supabase 轮换 key，再删文件重新提交）

## 五、部署到 Vercel

1. 登录 https://vercel.com → **Add New → Project** → 找到 `task-manager` 仓库 → **Import**
2. Framework Preset 会自动识别；构建命令和输出目录 `vercel.json` 里已经写好，不用改
3. 在 **Environment Variables** 里加两条（名字必须一模一样）：

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | `https://你的项目ID.supabase.co` |
| `SUPABASE_ANON_KEY` | `sb_publishable_你的key` |

4. 点 **Deploy**，1~3 分钟完成，拿到 `https://task-manager-xxx.vercel.app`
5. 打开网址实测：加一条任务 → 回 Supabase Table Editor 能看到 → 关掉浏览器重开数据还在

> 变量名保持 `SUPABASE_ANON_KEY` 不变，值填 `sb_publishable_...` 就行，SDK 两种格式都认。
> 改了环境变量一定要 **Redeploy** 才生效。

## 六、绑定域名（按课要求）

1. Vercel 项目 → **Settings → Domains → Add**
2. 输入 `姓名拼音+序号.rangzijigenghao.online`（例如 `zhangsan01.rangzijigenghao.online`）
3. 按 Vercel 提示到域名服务商加两条解析：
   - **CNAME**：主机记录填你的子域名前缀，记录值 `cname.vercel-dns.com`
   - **TXT**：主机记录 `_vercel`，记录值为 Vercel 给出的校验字符串
4. 回 Vercel 点 **Refresh**，状态变 Valid 即可用新域名访问（HTTPS 证书自动签发）

## 七、验收清单

- [x] 能添加、完成/恢复、删除、按优先级筛选任务
- [x] 列表按创建时间倒序，已完成加删除线且颜色变淡
- [x] 数据落 Supabase，刷新/重开浏览器仍在
- [x] `.env` 不在仓库里
- [x] Vercel 一键部署配置就绪（`vercel.json`）
- [ ] 换成你自己的 Supabase 项目（第三节）
- [ ] push 到你的 GitHub 仓库（第四节）
- [ ] Vercel 部署 + 绑域名（第五、六节）

## 八、常见报错对照

| 报错 | 原因 | 处理 |
| --- | --- | --- |
| `new row violates row-level security policy` | RLS 策略没开全 | 重跑 `schema.sql` 里的 4 条 policy |
| `relation "tasks" does not exist` | 表没建成 | 重跑建表语句，或去 Table Editor 确认 |
| Vercel 页面能开但加任务报错 | 环境变量没配 / 名字拼错 | 检查两条变量名，改完 Redeploy |
| 本地有数据、Vercel 上没有 | 两边连的不是同一个项目 | 核对 `SUPABASE_URL` 里的项目 ID |
| `git push` 要求输密码 | GitHub 不再支持密码推送 | 用浏览器授权或配 SSH key |

## 九、课后拓展（已预留好改法）

- **截止日期**：表加 `due_date date`，前端在任务卡片渲染并判断 `due_date < today && !completed` 标红
- **搜索**：顶部加输入框，用 `tasks.filter(t => t.title.includes(keyword))`
- **统计面板**：`App.jsx` 里已经有 `stats`（总数 / 已完成 / 高优先级待办），扩展即可
- **登录隔离**：接 Supabase Auth，把 policy 改成 `using (auth.uid() = user_id)`，表加 `user_id uuid`

---

技术栈：Node.js 18+ / Express 4 / React 18 / Vite 6 / Supabase JS 2 / Vercel
