# 物业管理系统设计文档

> 基于 `PRD.txt`（2025-11-13）整理的系统级设计，涵盖架构、模块、数据、接口、UI 及非功能方案，为后续开发与评审提供基准。

## 1. 设计目标
- 实现系统管理员 & 物业管理员双角色平台，覆盖企业、用户、小区、整改、电/物业费及统计全流程。
- 保障暗色现代化体验、统一组件库与交互一致性。
- 提供可扩展的数据层、权限控制与日志，以满足监管合规及后续功能演进。

## 2. 技术架构

| 层级 | 技术栈 | 说明 |
|------|--------|------|
| 客户端 | React + Vite + TypeScript + Tailwind CSS | SPA，暗色主题；TanStack Router 组织路由，TanStack Query 处理数据请求与缓存；Zustand 保存鉴权与全局提示状态。 |
| 服务端 | NestJS + TypeScript | 模块化设计；集成 class-validator、Prisma (PostgreSQL)；内置 Swagger；任务队列使用 BullMQ（Redis）处理导出等耗时任务。 |
| 数据层 | Supabase PostgreSQL | 通过 Prisma schema 管理；采用 Supabase Storage 存放整改附件、导出文件；数据库连接串来自 PRD。 |
| 鉴权 | 自建 JWT（HS256）+ bcrypt | 登录后签发 Access/Refresh Token；Token 中携带 role/companyId；所有 API 通过守卫校验。 |
| 日志/监控 | Winston + 日志表（operation_logs） + Supabase 监控 | 记录敏感操作；暴露基础健康检查。 |

> 部署：前端静态资源托管（如 Vercel/S3+CloudFront），后端 & 队列服务部署在 Node 18+ 环境（可选 Docker Compose：app + Postgres + Redis）。

## 3. 模块拆解

### 3.1 通用
- **认证与用户会话**：登录、退出、密码修改；Token 刷新；重置密码生成默认 `123456` 并强制首登修改。
- **多条件列表组件**：统一搜索、筛选、分页组件；后端标准化 `page/size/sort` 协议。
- **操作日志**：包装服务层方法捕获 `actorId/actorRole/action/resource/payload`。

### 3.2 系统管理员
1. **企业管理**：CRUD、党支部条件字段、唯一社会统一代码校验。
2. **用户管理**：系统/物业两类用户；物业账号需绑定企业；重置密码/删除/禁用；二次确认。
3. **小区管理（只读）**：全量查看；按企业筛选；无编辑入口。
4. **整改通知**：创建任务、问题列表；审核通过/驳回；导出 WORD。
5. **数据统计**：全平台指标（企业、小区、整改、费用）；支持时间维度筛选。

### 3.3 物业管理员
1. **小区管理**：录入及维护小区信息（户数、车位、电梯、经纬度等）；附件上传。
2. **电费管理**：电价商户、电费记录、批量导入（CSV/Excel）。
3. **物业费管理**：收费规则、账单生成、缴费状态（可迭代）。
4. **整改响应**：接收任务、提交措施、上传现场图片，查看审核状态与导出。
5. **数据统计（企业视角）**：仅显示本企业小区、费用、整改指标。

### 3.4 支撑服务
- **通知中心**：未来可接入站内信/邮件；现阶段以系统消息形式呈现。
- **文档导出服务**：根据模板填充整改数据生成 DOCX，缓存 10 分钟。
- **批处理任务**：BullMQ 处理导出、批量导入校验等耗时操作。

## 4. 数据与模型

> Prisma schema 中定义，以下为核心表及扩展字段。

1. `companies`
   - `id (uuid)`、`name`、`legal_person`、`legal_phone`、`leader`、`leader_phone`、`unified_code` (unique)。
   - 党组织：`has_party (boolean)`、`party_type (enum: single/joint)`、`party_member_count (int)`。
   - 索引：`unified_code`、`name`.

2. `users`
   - `username` (unique)、`password`、`name`、`phone`、`role (sys_admin|property_admin)`、`company_id (nullable)`、`status (active/disabled)`。
   - 索引：`username`、`company_id`.

3. `communities`
   - 基础字段：`name`、`company_id`、`total_houses`、`actual_houses`、`parking_spots`、`elevators`、`building_count`、`address`、`latitude/longitude`、`cover_image`。
   - 审计：`created_by`、`updated_by`。
   - 索引：`company_id`, `name`.

4. `rectification_notices`
   - `company_id`、`community_id`、`issue_date`、`deadline_days`、`status (pending/accepted/reported/passed/rejected)`、`reject_reason`、`accepted_at`、`reported_at`、`reviewed_at`。
   - 约束：`company_id` 与 `community_id` 必须匹配。

5. `rectification_issues`
   - `notice_id`、`content`、`type (performance/safety/fire/profit/other)`、`rectification_measure`、`measure_attachments (jsonb)`。

6. `electricity_merchants`
   - `community_id`、`name`、`price`、`contact`、`phone`、`billing_cycle`.

7. `electricity_records`
   - `merchant_id`、`record_date`、`meter_reading`、`electricity_used`、`amount`、`evidence_file`。
   - 批量导入记录 `batch_id`，方便追踪。

8. 扩展
   - `property_fees`（规则/标准）、`property_bills`（账单）、`operation_logs`。
   - 视图 `v_company_party_stats`、`v_rectification_summary` 用于统计接口优化。

## 5. API 设计

### 5.1 约束
- RESTful；`/api/v1`.
- 统一响应：`{ data, meta, error }`；错误码区分业务类型（如 `USR_001`）。
- 列表参数：`page (default 1)`、`size (default 20)`、`keyword`、`filters[...]`。
- 鉴权：Header `Authorization: Bearer <token>`。

### 5.2 关键端点

| 模块 | 方法 & 路径 | 说明 |
|------|------------|------|
| Auth | `POST /auth/login` | 账号/密码登录，返回 tokens + 用户信息。 |
|      | `POST /auth/refresh` | 刷新 Token。 |
|      | `PATCH /auth/password` | 修改密码。 |
| Companies | `GET /companies` | 搜索、分页。 |
|           | `POST /companies` | 新增；校验唯一社会统一代码。 |
|           | `PUT /companies/:id` | 编辑。 |
| Users | `GET /users` | 按角色、企业筛选。 |
|       | `POST /users` | 创建系统/物业用户。 |
|       | `PATCH /users/:id/reset-password` | 重置密码。 |
|       | `PATCH /users/:id/status` | 启用/禁用。 |
| Communities | `GET /communities` | 系统管理员全量、物业管理员仅限所属企业。 |
|            | `POST /communities` | 物业管理员新增。 |
| Rectifications | `POST /rectifications` | 系统管理员下发，含问题数组。 |
|                | `PATCH /rectifications/:id/accept` | 物业管理员受理。 |
|                | `PATCH /rectifications/:id/report` | 物业上报整改措施。 |
|                | `PATCH /rectifications/:id/review` | 系统管理员审核（通过/驳回）。 |
|                | `GET /rectifications/:id/export` | 物业管理员导出（通过后）。 |
| Electricity | `POST /electricity-merchants`/`records` | 管理电价商户、录入记录；支持 `POST /records/import` 上传 CSV。 |
| Statistics | `GET /stats/admin` | 全平台指标（按时间、企业聚合）。 |
|            | `GET /stats/property` | 企业内指标。 |
| Logs | `GET /operation-logs` | 按操作人/时间筛选；系统管理员专属。 |

### 5.3 校验与错误处理
- 使用 NestJS pipes 进行 DTO 校验；手机号正则、党员数量 >=0 等。
- 统一异常过滤器，将后端错误映射到自定义错误码。

## 6. 前端信息架构 & UI

### 6.1 导航结构
- **登录页**：中央渐变卡片、输入框焦点发光、密码显示切换、登录按钮悬停放大。
- **系统管理员**：仪表盘、企业管理、用户管理、小区查看、整改通知、数据统计、操作日志。
- **物业管理员**：仪表盘、小区管理、电费管理、物业费（迭代）、整改响应、数据统计、个人中心。
- 侧边栏：暗色渐变、选中项高亮、支持折叠；顶部包含 Logo + 当前角色切换提示。

### 6.2 组件规范
- **按钮**：`<Button variant="primary|secondary|ghost" size="md|sm" icon? />`，圆角 12px、渐变背景，悬停 +3% 放大。
- **输入框**：抽象 `<FormField>`，支持校验提示；Modal Form 统一底部按钮区固定。
- **卡片**：统计卡、模块入口卡；彩色背景+轻微阴影；悬停上浮。
- **表格**：基于 TanStack Table；行悬停背景变化；顶部工具栏包含搜索/筛选/导出；列宽可调。
- **Modal**：从顶部淡入；暗色背景；输入分组；适用于新增/编辑/批量导入等操作。
- **图表**：ECharts；曲线图渐变填充，柱状图展示排行榜；暗色主题定制 Tooltip。

### 6.3 关键页面流程
1. **企业管理**：列表 → “新增企业” Modal → 表单分组（基础信息/党组织信息）→ 校验提示 → 保存后 toast。
2. **用户管理**：列表 + 行内操作（重置密码、禁用）；新增用户 Modal 需选择角色 & 企业（仅当物业角色）。
3. **整改流程**：
   - 系统管理员：创建通知（分步表单：基本信息→问题列表）→ 状态时间线。
   - 物业管理员：通知详情支持受理 → 填写措施/上传 → 提交 → 审核结果提示。
   - 导出按钮：仅在 `passed` 状态显示，点击触发后端生成文档，成功后自动下载。
4. **电费管理**：商户列表 + 侧栏详情；记录页面支持批量导入（上传文件→解析预览→提交）。
5. **统计仪表盘**：左右布局；左：企业/整改卡片+趋势图；右：排行榜/整改状态分布 Donut；日期筛选器浮层。

## 7. 权限与安全
- 登录后保存角色信息；系统管理员访问全部接口，物业管理员自动注入 `companyId` 筛选。
- 中间件基于路由元数据校验角色；资源级校验确保物业管理员不能操作他企数据。
- 密码使用 bcrypt 10+ rounds；Token 过期时间：Access 2h、Refresh 7d。
- 操作日志：删除、修改、审核、导出等动作强制写入。
- API 速率限制：`/auth` 路由限制 5 次/分钟；其他敏感接口可按需配置。

## 8. 非功能 & 运维
- **性能**：列表接口分页 + 索引；统计查询依赖预计算视图或 Supabase Materialized View；导出使用队列避免阻塞。
- **可观测性**：健康检查 `/health`，暴露数据库/队列连接状态；Winston + rotating file；可接 Sentry 前端错误上报。
- **部署流程**：CI (GitHub Actions) 执行 lint/test/build；CD 触发容器部署；数据库迁移通过 Prisma migrate。
- **环境区分**：dev/staging/prod，配置由 `.env` 管理，禁止将数据库密码硬编码在仓库中。

## 9. 项目推进建议
1. **Sprint 0**：确认 ER 图 & Swagger 草稿、搭建 mono repo（pnpm workspace：frontend/backend/shared）。
2. **Sprint 1**：完成认证、企业/用户模块 + 基础 UI（系统管理员优先）；落地组件库。
3. **Sprint 2**：小区管理、电费模块、整改流程（含导出）主链路。
4. **Sprint 3**：统计面板、操作日志、批量导入、性能调优。
5. **Sprint 4**：联调、E2E 测试、部署及运维手册。

该设计文档可作为交付基线，后续迭代需同步更新与评审。
