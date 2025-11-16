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
