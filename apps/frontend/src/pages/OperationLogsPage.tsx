import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Table from "../components/Table";
import api from "../lib/api";

type OperationLog = {
  id: string;
  username?: string | null;
  role?: "SYS_ADMIN" | "PROPERTY_ADMIN" | null;
  action: string;
  resource: string;
  details?: Record<string, unknown> | null;
  createdAt: string;
};

type PaginatedResponse<T> = {
  data: T[];
  meta: {
    total: number;
    page: number;
    size: number;
    totalPages: number;
  };
};

const pageSize = 20;

const ROLE_LABELS: Record<string, string> = {
  SYS_ADMIN: "系统管理员",
  PROPERTY_ADMIN: "物业管理员"
};

const ACTION_LABELS: Record<string, string> = {
  "Create User": "新增用户",
  "Update User": "更新用户",
  "Delete User": "删除用户",
  "Reset User Password": "重置用户密码",
  "Update User Status": "调整用户状态",
  "Create Community": "新增小区",
  "Update Community": "更新小区",
  "Delete Community": "删除小区",
  "Export Communities": "导出小区列表",
  "Create Company": "新增企业",
  "Update Company": "更新企业",
  "Create Rectification Notice": "发起整改通知",
  "Accept Rectification": "物业接单整改",
  "Report Rectification Measures": "提交整改报告",
  "Review Rectification": "审核整改结果",
  "Export Rectification": "导出整改通知书",
  "Create Electricity Merchant": "新增电费商户",
  "Update Electricity Merchant": "更新电费商户",
  "Delete Electricity Merchant": "删除电费商户",
  "Create Electricity Record": "录入电费记录",
  "Update Electricity Record": "更新电费记录",
  "Delete Electricity Record": "删除电费记录",
  "Import Electricity Records": "批量导入电费记录",
  "Export Electricity Records": "导出电费记录",
  "Create Fee Rule": "新增物业费规则",
  "Update Fee Rule": "更新物业费规则",
  "Delete Fee Rule": "删除物业费规则",
  "Create Property Bill": "生成物业费账单",
  "Update Property Bill": "更新物业费账单",
  "Update Property Bill Status": "调整账单状态",
  "Export Property Bills": "导出物业费账单"
};

const RESOURCE_LABELS: Record<string, string> = {
  user: "用户",
  community: "小区",
  company: "企业",
  rectification: "整改",
  "electricity-merchant": "电费商户",
  "electricity-record": "用电记录",
  "property-fee-rule": "物业费规则",
  "property-bill": "物业费账单"
};

const formatDate = (value: string) => new Date(value).toLocaleString("zh-CN", { hour12: false });

type LogsSummary = {
  range: { start: string; end: string };
  byDate: Array<{ date: string; count: number }>;
  topUsers: Array<{ label: string; count: number }>;
  topResources: Array<{ label: string; count: number }>;
};

const OperationLogsPage = () => {
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [resource, setResource] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | "SYS_ADMIN" | "PROPERTY_ADMIN">("");

  const query = useQuery({
    queryKey: ["operationLogs", page, keyword, resource, roleFilter],
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<OperationLog>>("/operation-logs", {
        params: {
          page,
          size: pageSize,
          keyword: keyword || undefined,
          resource: resource || undefined,
          role: roleFilter || undefined
        }
      });
      return data;
    }
  });

  const pagination = query.data?.meta ?? { total: 0, page: 1, size: pageSize, totalPages: 1 };
  const logs = useMemo(() => query.data?.data ?? [], [query.data]);
  const summaryQuery = useQuery({
    queryKey: ["operationLogs", "summary"],
    queryFn: async () => {
      const { data } = await api.get<LogsSummary>("/operation-logs/summary");
      return data;
    }
  });
  const summary = summaryQuery.data;

  const resourceOptions = useMemo(() => {
    const unique = new Set(logs.map((item) => item.resource));
    return Array.from(unique).filter(Boolean);
  }, [logs]);

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">安全审计</p>
          <h2 className="text-2xl font-semibold text-white">操作日志</h2>
          <p className="text-sm text-slate-400">查看系统关键操作的执行人、时间与影响范围，支持按模块与角色筛选。</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-900/40 px-4 py-3 text-right">
          <p className="text-xs uppercase text-slate-500">累计记录</p>
          <p className="text-2xl font-semibold">{pagination.total ?? 0}</p>
        </div>
      </header>

      <LogsSummaryPanel loading={summaryQuery.isLoading} summary={summary} />

      <div className="grid gap-4 md:grid-cols-4">
        <input
          value={keyword}
          onChange={(event) => {
            setKeyword(event.target.value);
            setPage(1);
          }}
          placeholder="按操作/资源关键字搜索"
          className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-brand md:col-span-2"
        />
        <select
          value={resource}
          onChange={(event) => {
            setResource(event.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-brand"
        >
          <option value="">全部资源</option>
          {resourceOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={roleFilter}
          onChange={(event) => {
            setRoleFilter(event.target.value as typeof roleFilter);
            setPage(1);
          }}
          className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-brand"
        >
          <option value="">所有角色</option>
          <option value="SYS_ADMIN">系统管理员</option>
          <option value="PROPERTY_ADMIN">物业管理员</option>
        </select>
      </div>

      {query.isLoading && <p className="text-sm text-slate-400">日志加载中...</p>}
      {query.error && !query.isLoading && <p className="text-sm text-red-400">日志加载失败，请稍后再试。</p>}

      {!query.isLoading && !query.error && (
        <>
          <Table
            headers={[
              "操作",
              "资源模块",
              "操作人",
              "角色",
              "更多信息",
              <span key="time" className="whitespace-nowrap">
                操作时间
              </span>
            ]}
          >
            {logs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-500">
                  暂无日志记录
                </td>
              </tr>
            )}

            {logs.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-3 font-semibold text-white">
                  {ACTION_LABELS[log.action] ?? log.action}
                </td>
                <td className="px-4 py-3 text-slate-300">{RESOURCE_LABELS[log.resource] ?? log.resource}</td>
                <td className="px-4 py-3 text-slate-300">{log.username ?? "-"}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full border border-white/10 px-2 py-0.5 text-xs text-slate-200">
                    {log.role ? ROLE_LABELS[log.role] : "未知"}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-400">
                  {log.details ? JSON.stringify(log.details) : "—"}
                </td>
                <td className="px-4 py-3 text-slate-300">{formatDate(log.createdAt)}</td>
              </tr>
            ))}
          </Table>

          <div className="flex flex-col gap-2 text-sm text-slate-400 md:flex-row md:items-center md:justify-between">
            <p>
              第 {pagination.page ?? 1} / {pagination.totalPages ?? 1} 页 · 共 {pagination.total ?? 0} 条记录
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page === 1}
                className="rounded-full border border-white/15 px-4 py-1 text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                上一页
              </button>
              <button
                onClick={() => setPage((prev) => Math.min(pagination.totalPages ?? prev + 1, prev + 1))}
                disabled={page >= (pagination.totalPages ?? 1)}
                className="rounded-full border border-white/15 px-4 py-1 text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                下一页
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};

const LogsSummaryPanel = ({ loading, summary }: { loading: boolean; summary?: LogsSummary }) => {
  if (loading) {
    return (
      <section className="rounded-3xl border border-white/10 bg-slate-900/40 px-4 py-6 text-sm text-slate-400">
        日志趋势加载中...
      </section>
    );
  }
  if (!summary) return null;
  const maxCount = Math.max(...summary.byDate.map((item) => item.count), 1);
  return (
    <section className="grid gap-4 rounded-3xl border border-white/10 bg-slate-900/40 p-4 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between text-sm text-slate-400">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">近 7 天操作趋势</p>
            <p className="text-sm text-slate-300">
              {new Date(summary.range.start).toLocaleDateString("zh-CN")} -{" "}
              {new Date(summary.range.end).toLocaleDateString("zh-CN")}
            </p>
          </div>
        </div>
        <div className="mt-4 flex h-32 items-end gap-3">
          {summary.byDate.map((item) => {
            const height = (item.count / maxCount) * 100;
            return (
              <div key={item.date} className="flex flex-1 flex-col items-center">
                <div
                  className="flex w-full items-end justify-center rounded-t-lg bg-gradient-to-t from-sky-500/60 to-cyan-400/80 shadow-inner"
                  style={{ height: `${height || 2}%` }}
                >
                  <span className="text-xs text-white">{item.count}</span>
                </div>
                <span className="mt-2 text-xs text-slate-400">{item.date.slice(5)}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <TopList title="操作最多的用户" items={summary.topUsers} emptyText="暂无用户记录" />
        <TopList title="高频资源模块" items={summary.topResources} emptyText="暂无资源统计" />
      </div>
    </section>
  );
};

const TopList = ({
  title,
  items,
  emptyText
}: {
  title: string;
  items: Array<{ label: string; count: number }>;
  emptyText: string;
}) => (
  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
    <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
    {items.length === 0 ? (
      <p className="mt-4 text-sm text-slate-500">{emptyText}</p>
    ) : (
      <ul className="mt-3 space-y-2 text-sm text-slate-200">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center justify-between">
            <span>
              {index + 1}. {item.label}
            </span>
            <span className="text-xs text-slate-400">{item.count} 次</span>
          </li>
        ))}
      </ul>
    )}
  </div>
);

export default OperationLogsPage;
