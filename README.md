## 如何快速启动项目（本地开发）

1. **生成 Prisma Client（首次或 schema 变更后执行）**  
   ```bash
   pnpm install
   pnpm --filter @property/backend prisma:generate
   ```
   如果 `.env` 里配置了数据库，这一步会基于 `prisma/schema.prisma` 生成最新的类型，确保后端能访问所有枚举和模型。

2. **启动后端（NestJS + Prisma）**  
   ```bash
   pnpm dev:backend
   ```
   默认监听 `http://localhost:3000`，REST 接口前缀为 `/api/v1`。若需重置数据，可先进入 `apps/backend` 运行 `pnpm exec prisma migrate deploy` 或 `pnpm exec prisma db seed`。

3. **启动前端（React + Vite）**  
   ```bash
   pnpm dev:frontend
   ```
   Vite 会在 `http://localhost:5173` 监听请求，前端会把 API 请求代理到步骤 2 的地址。

# Property Management Platform Monorepo

This workspace uses `pnpm` and contains:

- `apps/frontend`: React + Vite + Tailwind client
- `apps/backend`: NestJS + Prisma API server
- `packages/shared`: Shared types/utilities

## Getting Started
```bash
pnpm install
pnpm dev:frontend
pnpm dev:backend
```



## Desktop (Tauri) 桌面应用构建指南

本项目支持将前端 UI 和后端 API 打包为单个 Windows 可执行文件（便携版），无需安装 Node.js 即可运行。

### 前置要求

1. **安装 Rust**  
   访问 [rustup.rs](https://rustup.rs/) 安装 Rust 工具链

2. **安装 WebView2**（Windows 10/11 通常已内置）  
   如未安装，访问 [WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)

3. **安装 pnpm**  
   ```bash
   npm install -g pnpm
   ```

### 构建步骤

#### 1. 打包后端

```bash
cd apps/backend
pnpm install
pnpm run build-tauri
```

此命令会：
- 使用 esbuild 将后端代码打包为单个 `main.bundle.js` 文件（约 3.5MB）
- 复制 Prisma 客户端和引擎（唯一的运行时依赖）
- 输出到 `apps/backend/dist/tauri-bundle/` 目录
- 最终后端大小约 33MB

#### 2. 准备后端环境配置

复制打包后的后端到便携版目录：

```powershell
# 创建便携版目录
New-Item -ItemType Directory -Path "C:\PropertyManager-Portable\backend" -Force

# 复制后端文件
Copy-Item -Recurse "apps\backend\dist\tauri-bundle\*" "C:\PropertyManager-Portable\backend\"

# 配置数据库连接
# 编辑 C:\PropertyManager-Portable\backend\.env
# 设置 DATABASE_URL 为你的 PostgreSQL 连接字符串
```

**.env 配置示例：**
```env
PORT=4000
NODE_ENV=production
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=2h
```

#### 3. 下载 Node.js 便携版

```powershell
# 下载 Node.js v18+ Windows 64-bit Binary (.zip)
# 访问 https://nodejs.org/en/download/

# 解压到便携版目录
Expand-Archive -Path "node-v18.x.x-win-x64.zip" -DestinationPath "C:\PropertyManager-Portable"
Rename-Item "C:\PropertyManager-Portable\node-v18.x.x-win-x64" "node"
```

#### 4. 构建前端（Tauri）

```bash
# 回到项目根目录
cd ../..

# 安装前端依赖
cd apps/frontend
pnpm install

# 构建前端静态文件
pnpm build

# 编译 Tauri 桌面应用
cd src-tauri
cargo build --release
```

编译完成后，可执行文件位于：  
`apps/frontend/src-tauri/target/release/property_manager.exe`

#### 5. 组装便携版

```powershell
# 复制主程序
Copy-Item "apps\frontend\src-tauri\target\release\property_manager.exe" "C:\PropertyManager-Portable\PropertyManager.exe"

# 最终目录结构：
# C:\PropertyManager-Portable\
# ├── PropertyManager.exe      (约 5MB，Tauri 前端应用)
# ├── backend\                  (约 33MB，后端服务)
# │   ├── index.cjs
# │   ├── main.bundle.js
# │   ├── .env
# │   ├── node_modules\.prisma\
# │   └── prisma\
# └── node\                     (约 83MB，Node.js 运行时)
#     ├── node.exe
#     └── ...
```

### 运行便携版

**双击 `PropertyManager.exe` 即可启动应用！**

应用会自动：
1. 启动后端服务（监听 `http://127.0.0.1:4000`）
2. 加载前端界面
3. 使用便携版 Node.js 运行时（无需系统安装）

**默认登录账号：**
- 用户名：`idilxat`
- 密码：`Ds200604`

### 便携版特性

✅ **完全独立**：无需安装 Node.js、数据库等环境  
✅ **单文件启动**：双击 EXE 即可运行  
✅ **跨机器部署**：整个文件夹可直接复制到其他 Windows 机器  
✅ **远程数据库**：支持连接云端 PostgreSQL（如 Neon、Supabase）  
✅ **总大小约 120-150MB**（含 Node.js 运行时）

### 故障排查

**问题：双击 EXE 后没有反应**
- 检查 `backend/.env` 文件是否存在
- 检查数据库连接是否正确（可在 PowerShell 测试：`Invoke-WebRequest http://127.0.0.1:4000/api/v1/health`）

**问题：登录失败**
- 确认数据库已执行迁移和种子数据（`pnpm exec prisma migrate deploy` 和 `pnpm exec prisma db seed`）
- 检查 `.env` 中的 `JWT_SECRET` 是否正确

**问题：编译 Rust 失败**
- 确保安装了最新的 Rust 工具链：`rustup update`
- Windows 需要 C++ 构建工具：安装 Visual Studio Build Tools

### 开发模式

如需在开发环境测试 Tauri 应用：

```bash
cd apps/frontend
pnpm tauri dev
```

这会启动热重载的开发服务器，并自动打开桌面窗口。

### 如何运行整套系统
1. **准备环境变量**：复制 `apps/backend/.env.example`（如果存在）到 `.env` 并填写数据库连接（本地默认 PostgreSQL `postgres://postgres:postgres@127.0.0.1:5432/mydb`）。如果使用 Supabase 等云 PostgreSQL，请追加 `?sslmode=require&pgbouncer=true&connection_limit=1` 以确保 Prisma 能够建立连接。

2. **安装依赖**：在仓库根目录执行 `pnpm install`，会同时安装前后端及共享包的依赖。  
3. **初始化数据库**：进入 `apps/backend`，运行 `pnpm exec npx prisma migrate reset --force`，自动重建 schema 并执行 `prisma/seed.ts`，生成默认管理员账号。  
4. **启动后端**：在 `apps/backend` 运行 `pnpm dev:backend`（或 `pnpm start:dev`），NestJS API 默认监听 `http://localhost:3000`，REST 路由前缀为 `/api/v1`。  
5. **启动前端**：在根目录执行 `pnpm dev:frontend`（Vite），访问 `http://localhost:5173`，使用种子数据中的 `idilxat / Ds200604` 登录。  
6. **常见运维**：若数据库字段或 Prisma Client 有更新，重复步骤 3；如需构建生产包，可分别运行 `pnpm build:backend`、`pnpm build:frontend`（或 `pnpm build` 聚合命令），再将 `apps/backend/dist`、`apps/frontend/dist` 部署到目标环境。  
7. **故障排查**：后端控制台输出会写入 `error.txt`（本地约定），UI 中维护页对应 `http://localhost:5173/maintenance`，若出现字段缺失等错误，重新执行迁移即可。

Common scripts:
- `pnpm lint`
- `pnpm test`
- `pnpm build`
- `pnpm prisma:generate`

> CSV import/export is processed entirely in the backend process (no Supabase Storage dependency).

- ### Auth
- `POST /api/v1/auth/login` issues `accessToken` (2h) + `refreshToken` (7d). Use `Authorization: Bearer <accessToken>` for subsequent calls.
- `POST /api/v1/auth/refresh` accepts `refreshToken` and returns a new pair of tokens.
- `POST /api/v1/auth/logout` revokes the provided refresh token (and underlying session).
- `GET /api/v1/auth/sessions` lists active sessions for the current user; `DELETE /api/v1/auth/sessions/:tokenId` revokes a specific session (admins may revoke anyone's).
- Role-based access enforces `SYS_ADMIN` vs `PROPERTY_ADMIN`; property admins automatically scope data by `companyId`.

### Key APIs
- Companies `/api/v1/companies`
- Users `/api/v1/users`
- Communities `/api/v1/communities`
- Electricity `/api/v1/electricity/merchants` & `/api/v1/electricity/records`
- Property fees `/api/v1/fees/rules` & `/api/v1/fees/bills`
- Rectifications `/api/v1/rectifications`
  - `GET /:id/export` streams a dynamically generated Word (.docx) reply once the notice is approved (status PASSED)
- Stats `/api/v1/stats/*`
- Operation logs `/api/v1/operation-logs`
- Database maintenance `/api/v1/maintenance/*` (backup plans & runs, schema changes, data quality rules, archive policies, index insights, audit events)

### Database Maintenance Workflows
1. **自动备份 / 灾备演练**  
   - `GET/POST/PUT /maintenance/backups/plans` 维护全量/增量计划及保留策略  
   - `POST /maintenance/backups/plans/:id/run` 记录一次演练/真实备份的产出（体量、校验和、目标存储、下一次计划时间）  
   - `GET /maintenance/backups/runs` 支持按状态追踪全部备份历史
2. **Schema 版本管理**  
   - `GET/POST /maintenance/schema-changes` 与 `PUT /maintenance/schema-changes/:id/status` 记录变更描述、脚本路径、审批/执行人及是否为破坏性调整
3. **数据质量巡检**  
   - `GET/POST/PUT /maintenance/data-quality/rules` 定义 SQL 规则、严重级别、负责人和标签  
   - `GET /maintenance/data-quality/violations` & `POST /maintenance/data-quality/rules/:id/violations` 报告违规记录、采样数据以及处理闭环
4. **审计与追责**  
   - `GET/POST /maintenance/audit/events` 用于写入/查看包含 before/after 快照、操作者、来源 IP 的审计轨迹（配合 `LogsService` 自动留痕）
5. **历史归档 / 分区策略**  
   - `GET/POST/PUT /maintenance/archive/policies` 定义保留周期、分区列、冷存策略  
   - `POST /maintenance/archive/policies/:id/run` 与 `GET /maintenance/archive/runs` 跟踪每次归档处理的行数与异常
6. **索引与性能巡检**  
   - `GET/POST/PUT /maintenance/index-insights` 维护缺失索引、膨胀索引、热点查询等洞察，并跟踪处置状态

> 所有维护接口均限制 `SYS_ADMIN`，并自动写入 `LogsService` 以形成操作日志链路。

### Project Structure
```
apps/
  frontend/
  backend/
packages/
  shared/
```

See `DESIGN.md` for detailed architecture & sprint plan.

