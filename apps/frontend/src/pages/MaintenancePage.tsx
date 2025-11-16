import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api from "../lib/api";
import Table, { tableActionButtonBase } from "../components/Table";

type MaintenancePlanStatus = "DRAFT" | "ACTIVE" | "PAUSED";
type MaintenanceRunStatus = "PENDING" | "RUNNING" | "SUCCESS" | "FAILED";
type BackupType = "FULL" | "INCREMENTAL" | "SNAPSHOT";

type BackupPlan = {
  id: string;
  name: string;
  type: BackupType;
  scheduleCron: string;
  retentionDays: number;
  storageEndpoint: string;
  storageRegion?: string | null;
  status: MaintenancePlanStatus;
  lastRunAt?: string | null;
  nextRunAt?: string | null;
  lastOutcome?: MaintenanceRunStatus | null;
};

type BackupRun = {
  id: string;
  planId: string;
  status: MaintenanceRunStatus;
  startedAt?: string | null;
  completedAt?: string | null;
  durationMs?: number | null;
  sizeBytes?: number | null;
  artifactUri?: string | null;
  checksum?: string | null;
  failureReason?: string | null;
  plan?: { id: string; name: string };
};

type MaintenanceOverview = {
  backups: {
    plans: number;
    successRate: number;
    lastRun?: { startedAt?: string | null; status: MaintenanceRunStatus; plan: { id: string; name: string } } | null;
  };
  schemaChanges: {
    total: number;
    statusBreakdown: Record<string, number>;
    lastAppliedAt?: string | null;
  };
  dataQuality: {
    activeRules: number;
    openViolations: number;
    lastViolationAt?: string | null;
  };
  archiving: {
    activePolicies: number;
    totalRows: number;
    totalBytes: number;
    lastRun?: { completedAt?: string | null; startedAt?: string | null; policy?: { id: string; name: string } } | null;
  };
  indexes: {
    openIssues: number;
    lastDetectedAt?: string | null;
  };
  audit: {
    lastSevenDays: number;
    latestEvent?: { createdAt?: string | null; action?: string | null; resource?: string | null } | null;
  };
};

type SchemaChange = {
  id: string;
  version: string;
  description: string;
  status: "PROPOSED" | "APPROVED" | "APPLIED" | "ROLLEDBACK" | "REJECTED";
  breaking?: boolean | null;
  scriptPath?: string | null;
  checksum?: string | null;
  appliedBy?: string | null;
  appliedAt?: string | null;
  reviewNotes?: string | null;
  createdAt?: string | null;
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

type PlanFormState = {
  name: string;
  type: BackupType;
  scheduleCron: string;
  retentionDays: string;
  storageEndpoint: string;
  storageRegion: string;
  status: MaintenancePlanStatus;
  nextRunAt: string;
};

type RunFormState = {
  planId: string;
  status: MaintenanceRunStatus;
  startedAt: string;
  completedAt: string;
  durationMs: string;
  sizeBytes: string;
  artifactUri: string;
  checksum: string;
  failureReason: string;
  nextRunAt: string;
};

type SchemaFormState = {
  version: string;
  description: string;
  scriptPath: string;
  checksum: string;
  status: SchemaChange["status"];
  breaking: boolean;
  appliedBy: string;
  appliedAt: string;
  reviewNotes: string;
};

const PAGE_SIZE = 10;

const PLAN_STATUS_LABELS: Record<MaintenancePlanStatus, string> = {
  DRAFT: "草稿",
  ACTIVE: "启用",
  PAUSED: "暂停"
};

const PLAN_STATUS_COLORS: Record<MaintenancePlanStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-800",
  ACTIVE: "bg-green-100 text-green-800",
  PAUSED: "bg-amber-100 text-amber-800"
};

const RUN_STATUS_LABELS: Record<MaintenanceRunStatus, string> = {
  PENDING: "待执行",
  RUNNING: "运行中",
  SUCCESS: "成功",
  FAILED: "失败"
};

const RUN_STATUS_COLORS: Record<MaintenanceRunStatus, string> = {
  PENDING: "bg-slate-100 text-slate-800",
  RUNNING: "bg-blue-100 text-blue-800",
  SUCCESS: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-800"
};

const BACKUP_TYPE_LABELS: Record<BackupType, string> = {
  FULL: "全量",
  INCREMENTAL: "增量",
  SNAPSHOT: "快照"
};

const SCHEMA_STATUS_LABELS: Record<SchemaChange["status"], string> = {
  PROPOSED: "已提议",
  APPROVED: "已审批",
  APPLIED: "已应用",
  ROLLEDBACK: "已回滚",
  REJECTED: "已拒绝"
};

const formatDateTime = (value?: string | Date | null) => {
  if (!value) return "—";
  return new Date(value).toLocaleString("zh-CN", { hour12: false });
};

const toLocalDateTimeInput = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  const iso = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString();
  return iso.slice(0, 16);
};

const formatNumber = (value?: number | null) => {
  if (value === undefined || value === null) return "0";
  return new Intl.NumberFormat("zh-CN").format(value);
};

const formatBytes = (value?: number | null) => {
  if (!value) return "—";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`;
  return `${(value / 1024 / 1024 / 1024).toFixed(1)} GB`;
};

const formatDuration = (ms?: number | null) => {
  if (!ms) return "—";
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remain = seconds % 60;
  if (minutes < 60) return `${minutes}分${remain ? `${remain}s` : ""}`;
  const hours = Math.floor(minutes / 60);
  const remainMin = minutes % 60;
  return `${hours}小时${remainMin ? `${remainMin}分` : ""}`;
};

type PaginationFooterProps = {
  meta: PaginatedResponse<unknown>["meta"];
  page: number;
  onChange: (page: number) => void;
};

const PaginationFooter: React.FC<PaginationFooterProps> = ({ meta, page, onChange }) => {
  const totalPages = Math.max(meta.totalPages, 1);
  const canPrev = page > 1;
  const canNext = page < totalPages;
  const startItem = meta.total === 0 ? 0 : (page - 1) * meta.size + 1;
  const endItem = meta.total === 0 ? 0 : Math.min(page * meta.size, meta.total);
  const rangeLabel = meta.total === 0 ? "0" : `${startItem}-${endItem}`;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 md:text-sm">
      <p>
        共 {meta.total} 条记录，当前显示 {rangeLabel}
      </p>
      <div className="flex items-center gap-2">
        <button
          onClick={() => canPrev && onChange(page - 1)}
          disabled={!canPrev}
          className="rounded-full border border-white/20 px-3 py-1 text-xs text-white transition hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-40"
        >
          上一页
        </button>
        <span className="text-slate-400">
          第 {Math.min(page, totalPages)} / {totalPages} 页
        </span>
        <button
          onClick={() => canNext && onChange(page + 1)}
          disabled={!canNext}
          className="rounded-full border border-white/20 px-3 py-1 text-xs text-white transition hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-40"
        >
          下一页
        </button>
      </div>
    </div>
  );
};

const defaultPlanForm: PlanFormState = {
  name: "",
  type: "FULL",
  scheduleCron: "0 2 * * *",
  retentionDays: "30",
  storageEndpoint: "",
  storageRegion: "",
  status: "ACTIVE",
  nextRunAt: ""
};

const defaultRunForm: RunFormState = {
  planId: "",
  status: "SUCCESS",
  startedAt: "",
  completedAt: "",
  durationMs: "",
  sizeBytes: "",
  artifactUri: "",
  checksum: "",
  failureReason: "",
  nextRunAt: ""
};

const defaultSchemaForm: SchemaFormState = {
  version: "",
  description: "",
  scriptPath: "",
  checksum: "",
  status: "PROPOSED",
  breaking: false,
  appliedBy: "",
  appliedAt: "",
  reviewNotes: ""
};

const MaintenancePage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"overview" | "plans" | "runs" | "schema">("overview");
  const [planPage, setPlanPage] = useState(1);
  const [runsPage, setRunsPage] = useState(1);
  const [planForm, setPlanForm] = useState<PlanFormState>(defaultPlanForm);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [runForm, setRunForm] = useState<RunFormState>(defaultRunForm);
  const [schemaPage, setSchemaPage] = useState(1);
  const [schemaForm, setSchemaForm] = useState<SchemaFormState>(defaultSchemaForm);
  const [editingSchemaId, setEditingSchemaId] = useState<string | null>(null);

  const overviewQuery = useQuery<MaintenanceOverview>({
    queryKey: ["maintenance", "overview"],
    queryFn: async () => {
      const res = await api.get<MaintenanceOverview>("/maintenance/overview");
      return res.data;
    }
  });

  const plansQuery = useQuery<PaginatedResponse<BackupPlan>>({
    queryKey: ["maintenance", "backups", "plans", planPage],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<BackupPlan>>("/maintenance/backups/plans", {
        params: { page: planPage, size: PAGE_SIZE }
      });
      return res.data;
    }
  });

  const plans = plansQuery.data?.data ?? [];
  const planPagination = plansQuery.data?.meta ?? { page: 1, totalPages: 1, total: 0, size: PAGE_SIZE };
  const firstPlanId = plans[0]?.id;

  const runsQuery = useQuery<PaginatedResponse<BackupRun>>({
    queryKey: ["maintenance", "backups", "runs", runsPage, runForm.planId],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<BackupRun>>("/maintenance/backups/runs", {
        params: { page: runsPage, size: PAGE_SIZE, planId: runForm.planId || undefined }
      });
      return res.data;
    }
  });

  const runs = runsQuery.data?.data ?? [];
  const runPagination = runsQuery.data?.meta ?? { page: 1, totalPages: 1, total: 0, size: PAGE_SIZE };

  useEffect(() => {
    if (!runForm.planId && firstPlanId) {
      setRunForm((prev) => ({ ...prev, planId: firstPlanId }));
    }
  }, [firstPlanId, runForm.planId]);

  const schemaQuery = useQuery<PaginatedResponse<SchemaChange>>({
    queryKey: ["maintenance", "schema", schemaPage],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<SchemaChange>>("/maintenance/schema-changes", {
        params: { page: schemaPage, size: PAGE_SIZE }
      });
      return res.data;
    }
  });
  const schemaRows = schemaQuery.data?.data ?? [];
  const schemaPagination = schemaQuery.data?.meta ?? { page: 1, totalPages: 1, total: 0, size: PAGE_SIZE };

  const planMutation = useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: Record<string, unknown> }) => {
      if (id) {
        await api.put(`/maintenance/backups/plans/${id}`, body);
      } else {
        await api.post("/maintenance/backups/plans", body);
      }
    },
    onSuccess: (_data, variables) => {
      toast.success(variables.id ? "备份计划已更新" : "备份计划已创建");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "backups"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "overview"] });
      setPlanForm(defaultPlanForm);
      setEditingPlanId(null);
    },
    onError: (error) => {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message ?? "操作失败，请稍后重试");
    }
  });

  const runMutation = useMutation({
    mutationFn: async ({ planId, body }: { planId: string; body: Record<string, unknown> }) => {
      await api.post(`/maintenance/backups/plans/${planId}/run`, body);
    },
    onSuccess: () => {
      toast.success("执行记录已保存");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "backups"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "overview"] });
      setRunsPage(1);
      setRunForm((prev) => ({ ...defaultRunForm, planId: prev.planId }));
    },
    onError: () => toast.error("记录失败，请稍后重试")
  });

  const schemaMutation = useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: Record<string, unknown> }) => {
      if (id) {
        await api.put(`/maintenance/schema-changes/${id}`, body);
      } else {
        await api.post("/maintenance/schema-changes", body);
      }
    },
    onSuccess: () => {
      toast.success("Schema 变更已保存");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "schema"] });
      setSchemaForm(defaultSchemaForm);
      setEditingSchemaId(null);
    },
    onError: () => toast.error("保存失败，请稍后重试")
  });

  const totalPendingChanges = useMemo(() => {
    const breakdown = overviewQuery.data?.schemaChanges.statusBreakdown ?? {};
    return (breakdown.PROPOSED ?? 0) + (breakdown.APPROVED ?? 0);
  }, [overviewQuery.data]);

  const handleSavePlan = () => {
    if (!planForm.name.trim() || !planForm.scheduleCron.trim() || !planForm.storageEndpoint.trim()) {
      toast.error("请填写计划名称、调度规则和存储位置");
      return;
    }
    planMutation.mutate({
      id: editingPlanId ?? undefined,
      body: {
        name: planForm.name.trim(),
        type: planForm.type,
        scheduleCron: planForm.scheduleCron.trim(),
        retentionDays: Number(planForm.retentionDays) || 1,
        storageEndpoint: planForm.storageEndpoint.trim(),
        storageRegion: planForm.storageRegion.trim() || undefined,
        status: planForm.status,
        nextRunAt: planForm.nextRunAt ? new Date(planForm.nextRunAt).toISOString() : undefined
      }
    });
  };

  const startEditPlan = (plan: BackupPlan) => {
    setEditingPlanId(plan.id);
    setPlanForm({
      name: plan.name,
      type: plan.type,
      scheduleCron: plan.scheduleCron,
      retentionDays: String(plan.retentionDays),
      storageEndpoint: plan.storageEndpoint,
      storageRegion: plan.storageRegion ?? "",
      status: plan.status,
      nextRunAt: toLocalDateTimeInput(plan.nextRunAt)
    });
    setActiveTab("plans");
  };

  const handleToggleStatus = (plan: BackupPlan) => {
    const nextStatus: MaintenancePlanStatus = plan.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    planMutation.mutate({ id: plan.id, body: { status: nextStatus } });
  };

  const handleRecordRun = () => {
    if (!runForm.planId) {
      toast.error("请选择备份计划");
      return;
    }
    runMutation.mutate({
      planId: runForm.planId,
      body: {
        status: runForm.status,
        startedAt: runForm.startedAt ? new Date(runForm.startedAt).toISOString() : undefined,
        completedAt: runForm.completedAt ? new Date(runForm.completedAt).toISOString() : undefined,
        durationMs: runForm.durationMs ? Number(runForm.durationMs) : undefined,
        sizeBytes: runForm.sizeBytes ? Number(runForm.sizeBytes) : undefined,
        artifactUri: runForm.artifactUri.trim() || undefined,
        checksum: runForm.checksum.trim() || undefined,
        failureReason: runForm.failureReason.trim() || undefined,
        nextRunAt: runForm.nextRunAt ? new Date(runForm.nextRunAt).toISOString() : undefined
      }
    });
  };

  const handleSaveSchema = () => {
    if (!schemaForm.version.trim() || !schemaForm.description.trim()) {
      toast.error("请填写版本和描述");
      return;
    }
    schemaMutation.mutate({
      id: editingSchemaId ?? undefined,
      body: {
        version: schemaForm.version.trim(),
        description: schemaForm.description.trim(),
        scriptPath: schemaForm.scriptPath.trim() || undefined,
        checksum: schemaForm.checksum.trim() || undefined,
        status: schemaForm.status,
        breaking: schemaForm.breaking,
        appliedBy: schemaForm.appliedBy.trim() || undefined,
        appliedAt: schemaForm.appliedAt ? new Date(schemaForm.appliedAt).toISOString() : undefined,
        reviewNotes: schemaForm.reviewNotes.trim() || undefined
      }
    });
  };

  const OverviewCards = () => {
    if (overviewQuery.isLoading) {
      return (
        <div className="rounded-2xl border border-white/10 bg-slate-900/30 p-6 text-sm text-slate-300">
          加载中...
        </div>
      );
    }
    const overview = overviewQuery.data;
    if (!overview) {
      return (
        <div className="rounded-2xl border border-white/10 bg-slate-900/30 p-6 text-sm text-slate-300">
          暂无数据
        </div>
      );
    }

    const cards = [
      {
        title: "备份计划",
        value: overview.backups.plans,
        desc: "已配置计划数量"
      },
      {
        title: "备份成功率",
        value: `${Math.round((overview.backups.successRate ?? 0) * 100)}%`,
        desc: overview.backups.lastRun
          ? `最近运行：${formatDateTime(overview.backups.lastRun.startedAt)}`
          : "尚无运行记录"
      },
      {
        title: "待处理变更",
        value: totalPendingChanges,
        desc: overview.schemaChanges.lastAppliedAt ? `最近生效：${formatDateTime(overview.schemaChanges.lastAppliedAt)}` : "暂无生效记录"
      },
      {
        title: "数据质量",
        value: overview.dataQuality.activeRules,
        desc: `未闭环 ${overview.dataQuality.openViolations} 条`
      },
      {
        title: "归档策略",
        value: overview.archiving.activePolicies,
        desc: `累计行数 ${formatNumber(overview.archiving.totalRows)}`
      },
      {
        title: "索引/审计",
        value: overview.indexes.openIssues,
        desc: `近7天审计 ${overview.audit.lastSevenDays} 条`
      }
    ];

    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <div key={card.title} className="rounded-2xl border border-white/10 bg-slate-900/50 p-4 shadow-card">
            <p className="text-sm text-slate-400">{card.title}</p>
            <p className="mt-2 text-3xl font-semibold text-white">{card.value}</p>
            <p className="mt-1 text-xs text-slate-500">{card.desc}</p>
          </div>
        ))}
      </div>
    );
  };

  const BackupPlansSection = () => (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">备份计划</h3>
            <p className="text-sm text-slate-400">查看、编辑数据库备份计划及运行窗口</p>
          </div>
          <div className="text-xs text-slate-400">
            共 {planPagination.total} 条 · 第 {planPagination.page}/{planPagination.totalPages} 页
          </div>
        </div>

        {plansQuery.isLoading ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 text-sm text-slate-300">加载计划中...</div>
        ) : (
          <>
            <Table
              headers={[
                "名称 / 存储位点",
                "类型",
                "调度 & 保留",
                "状态",
                "上次 / 下一次",
                "操作"
              ]}
            >
              {plans.map((plan) => (
                <tr key={plan.id}>
                  <td className="px-4 py-3">
                    <p className="text-base font-semibold text-white">{plan.name}</p>
                    <p className="text-xs text-slate-400">
                      {plan.storageEndpoint}
                      {plan.storageRegion ? ` · ${plan.storageRegion}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-white">
                      {BACKUP_TYPE_LABELS[plan.type]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-200">
                    <p>{plan.scheduleCron}</p>
                    <p className="text-xs text-slate-400">保留 {plan.retentionDays} 天</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${PLAN_STATUS_COLORS[plan.status]}`}
                    >
                      {PLAN_STATUS_LABELS[plan.status]}
                    </span>
                    {plan.lastOutcome && (
                      <p className="mt-1 text-xs text-slate-400">上次结果：{RUN_STATUS_LABELS[plan.lastOutcome]}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-200">
                    <p>上次：{formatDateTime(plan.lastRunAt)}</p>
                    <p className="text-xs text-slate-400">下一次：{formatDateTime(plan.nextRunAt)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <button
                        onClick={() => startEditPlan(plan)}
                        className={`${tableActionButtonBase} border border-white/20 text-white`}
                      >
                        编辑
                      </button>
                      <button
                        onClick={() => handleToggleStatus(plan)}
                        disabled={planMutation.isPending}
                        className={`${tableActionButtonBase} bg-brand text-brand-foreground disabled:opacity-50`}
                      >
                        {plan.status === "ACTIVE" ? "暂停" : "启用"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!plans.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-400">
                    暂无备份计划
                  </td>
                </tr>
              )}
            </Table>

            {planPagination.totalPages > 1 && (
              <div className="flex items-center justify-between text-sm text-slate-300">
                <span>
                  第 {planPagination.page}/{planPagination.totalPages} 页 · 共 {planPagination.total} 条
                </span>
                <div className="space-x-2">
                  <button
                    onClick={() => setPlanPage((prev) => Math.max(1, prev - 1))}
                    disabled={planPage <= 1}
                    className="rounded-full border border-white/20 px-3 py-1 disabled:opacity-50"
                  >
                    上一页
                  </button>
                  <button
                    onClick={() => setPlanPage((prev) => Math.min(planPagination.totalPages, prev + 1))}
                    disabled={planPage >= planPagination.totalPages}
                    className="rounded-full border border-white/20 px-3 py-1 disabled:opacity-50"
                  >
                    下一页
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">{editingPlanId ? "编辑备份计划" : "新增备份计划"}</h3>
              {editingPlanId && <p className="text-xs text-amber-300">当前正在编辑：{planForm.name}</p>}
            </div>
            {editingPlanId && (
              <button
                onClick={() => {
                  setEditingPlanId(null);
                  setPlanForm(defaultPlanForm);
                }}
                className="text-xs text-amber-200 underline underline-offset-4"
              >
                取消编辑
              </button>
            )}
          </div>

          <div className="mt-4 grid gap-4">
            <label className="text-sm text-slate-400">
              计划名称
              <input
                value={planForm.name}
                onChange={(event) => setPlanForm((prev) => ({ ...prev, name: event.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-slate-400">
                备份类型
                <select
                  value={planForm.type}
                  onChange={(event) => setPlanForm((prev) => ({ ...prev, type: event.target.value as BackupType }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                >
                  {(Object.keys(BACKUP_TYPE_LABELS) as BackupType[]).map((key) => (
                    <option key={key} value={key}>
                      {BACKUP_TYPE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-slate-400">
                计划状态
                <select
                  value={planForm.status}
                  onChange={(event) =>
                    setPlanForm((prev) => ({ ...prev, status: event.target.value as MaintenancePlanStatus }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                >
                  {(Object.keys(PLAN_STATUS_LABELS) as MaintenancePlanStatus[]).map((key) => (
                    <option key={key} value={key}>
                      {PLAN_STATUS_LABELS[key]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="text-sm text-slate-400">
              调度规则（CRON）
              <input
                value={planForm.scheduleCron}
                onChange={(event) => setPlanForm((prev) => ({ ...prev, scheduleCron: event.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-slate-400">
                数据保留天数
                <input
                  type="number"
                  min={1}
                  value={planForm.retentionDays}
                  onChange={(event) => setPlanForm((prev) => ({ ...prev, retentionDays: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
              <label className="text-sm text-slate-400">
                下次运行时间（可选）
                <input
                  type="datetime-local"
                  value={planForm.nextRunAt}
                  onChange={(event) => setPlanForm((prev) => ({ ...prev, nextRunAt: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-slate-400">
                存储位置 / 终端
                <input
                  value={planForm.storageEndpoint}
                  onChange={(event) => setPlanForm((prev) => ({ ...prev, storageEndpoint: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
              <label className="text-sm text-slate-400">
                存储区域（可选）
                <input
                  value={planForm.storageRegion}
                  onChange={(event) => setPlanForm((prev) => ({ ...prev, storageRegion: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={handleSavePlan}
              disabled={planMutation.isPending}
              className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-50"
            >
              {planMutation.isPending ? "提交中..." : editingPlanId ? "保存修改" : "创建计划"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingPlanId(null);
                setPlanForm(defaultPlanForm);
              }}
              className="rounded-full border border-white/20 px-4 py-2 text-sm text-slate-200"
            >
              重置
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const RunsSection = () => (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">备份执行记录</h3>
            <p className="text-sm text-slate-400">按计划查看最近执行情况</p>
          </div>
          <div className="text-xs text-slate-400">
            共 {runPagination.total} 条 · 第 {runPagination.page}/{runPagination.totalPages} 页
          </div>
        </div>

        {runsQuery.isLoading ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 text-sm text-slate-300">加载记录中...</div>
        ) : (
          <>
            <Table headers={["备份计划", "状态", "时间", "时长", "产出", "备注"]}>
              {runs.map((run) => (
                <tr key={run.id}>
                  <td className="px-4 py-3">
                    <p className="text-base font-semibold text-white">{run.plan?.name ?? "未知计划"}</p>
                    <p className="text-xs text-slate-400">{run.planId}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${RUN_STATUS_COLORS[run.status]}`}
                    >
                      {RUN_STATUS_LABELS[run.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-200">
                    <p>开始：{formatDateTime(run.startedAt)}</p>
                    <p className="text-xs text-slate-400">结束：{formatDateTime(run.completedAt)}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-200">{formatDuration(run.durationMs)}</td>
                  <td className="px-4 py-3 text-sm text-slate-200">
                    <p>{formatBytes(run.sizeBytes)}</p>
                    {run.artifactUri && <p className="break-all text-xs text-blue-200">{run.artifactUri}</p>}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-200">
                    {run.failureReason ? <span className="text-red-200">{run.failureReason}</span> : run.checksum || "—"}
                  </td>
                </tr>
              ))}
              {!runs.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-400">
                    暂无执行记录
                  </td>
                </tr>
              )}
            </Table>

            {runPagination.totalPages > 1 && (
              <div className="flex items-center justify-between text-sm text-slate-300">
                <span>
                  第 {runPagination.page}/{runPagination.totalPages} 页 · 共 {runPagination.total} 条
                </span>
                <div className="space-x-2">
                  <button
                    onClick={() => setRunsPage((prev) => Math.max(1, prev - 1))}
                    disabled={runsPage <= 1}
                    className="rounded-full border border-white/20 px-3 py-1 disabled:opacity-50"
                  >
                    上一页
                  </button>
                  <button
                    onClick={() => setRunsPage((prev) => Math.min(runPagination.totalPages, prev + 1))}
                    disabled={runsPage >= runPagination.totalPages}
                    className="rounded-full border border-white/20 px-3 py-1 disabled:opacity-50"
                  >
                    下一页
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-4">
          <h3 className="text-lg font-semibold text-white">记录一次执行</h3>
          <p className="text-sm text-slate-400">演练或真实备份的产出、耗时与校验</p>

          <div className="mt-4 space-y-3">
            <label className="text-sm text-slate-400">
              备份计划
              <select
                value={runForm.planId}
                onChange={(event) =>
                  setRunForm((prev) => ({
                    ...prev,
                    planId: event.target.value
                  }))
                }
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              >
                <option value="">请选择</option>
                {plans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm text-slate-400">
              状态
              <select
                value={runForm.status}
                onChange={(event) => setRunForm((prev) => ({ ...prev, status: event.target.value as MaintenanceRunStatus }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              >
                {(Object.keys(RUN_STATUS_LABELS) as MaintenanceRunStatus[]).map((key) => (
                  <option key={key} value={key}>
                    {RUN_STATUS_LABELS[key]}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm text-slate-400">
                开始时间
                <input
                  type="datetime-local"
                  value={runForm.startedAt}
                  onChange={(event) => setRunForm((prev) => ({ ...prev, startedAt: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
              <label className="text-sm text-slate-400">
                结束时间
                <input
                  type="datetime-local"
                  value={runForm.completedAt}
                  onChange={(event) => setRunForm((prev) => ({ ...prev, completedAt: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm text-slate-400">
                耗时（毫秒）
                <input
                  type="number"
                  min={0}
                  value={runForm.durationMs}
                  onChange={(event) => setRunForm((prev) => ({ ...prev, durationMs: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
              <label className="text-sm text-slate-400">
                产出大小（字节）
                <input
                  type="number"
                  min={0}
                  value={runForm.sizeBytes}
                  onChange={(event) => setRunForm((prev) => ({ ...prev, sizeBytes: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
            </div>

            <label className="text-sm text-slate-400">
              产出地址（可选）
              <input
                value={runForm.artifactUri}
                onChange={(event) => setRunForm((prev) => ({ ...prev, artifactUri: event.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              />
            </label>
            <label className="text-sm text-slate-400">
              校验和（可选）
              <input
                value={runForm.checksum}
                onChange={(event) => setRunForm((prev) => ({ ...prev, checksum: event.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              />
            </label>
            <label className="text-sm text-slate-400">
              失败原因 / 备注
              <textarea
                value={runForm.failureReason}
                onChange={(event) => setRunForm((prev) => ({ ...prev, failureReason: event.target.value }))}
                rows={2}
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              />
            </label>
            <label className="text-sm text-slate-400">
              下一次计划时间（可选）
              <input
                type="datetime-local"
                value={runForm.nextRunAt}
                onChange={(event) => setRunForm((prev) => ({ ...prev, nextRunAt: event.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              />
            </label>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={handleRecordRun}
              disabled={runMutation.isPending}
              className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-50"
            >
              {runMutation.isPending ? "提交中..." : "记录执行"}
            </button>
            <button
              type="button"
              onClick={() => setRunForm((prev) => ({ ...defaultRunForm, planId: prev.planId }))}
              className="rounded-full border border-white/20 px-4 py-2 text-sm text-slate-200"
            >
              重置
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="mb-2 text-3xl font-bold text-white">数据库维护</h1>
        <p className="text-slate-400">维护备份计划、记录执行情况，并查看数据库维护总览</p>
      </div>

      <OverviewCards />

      <div className="mt-8 mb-6 border-b border-white/10">
        <nav className="flex space-x-8">
          {[
            { key: "overview", label: "总览" },
            { key: "plans", label: "备份计划" },
            { key: "runs", label: "执行记录" },
            { key: "schema", label: "Schema 变更" }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === tab.key
                  ? "border-blue-500 text-blue-400"
                  : "border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === "overview" && (
        <div className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/30 p-6">
          <p className="text-sm text-slate-300">
            通过数据库备份、归档、数据质量与审计信息掌控近期运行状态。切换上方标签即可维护计划、记录执行以及登记 Schema 变更。
          </p>
          <div className="space-y-3 rounded-xl border border-white/10 bg-slate-900/60 p-4 text-sm text-slate-200">
            <h4 className="text-base font-semibold text-white">使用说明</h4>
            <ol className="list-decimal space-y-1 pl-5 text-slate-300">
              <li>在「备份计划」标签创建计划：依次填写名称、备份类型、调度 CRON、保留天数以及存储位置，保存后默认启用。</li>
              <li>计划保存后可随时调整状态（启用/暂停）或下一次执行时间，右侧操作按钮会同步刷新统计卡片。</li>
              <li>在「执行记录」标签为某个计划补录一次执行：选择计划、输入开始/结束时间、状态、大小和产物地址后提交。</li>
              <li>「Schema 变更」用于登记版本、脚本路径、校验值与审批记录，方便追溯每次结构调整。</li>
              <li>所有表格都支持分页，右下角可以切换页码；完成新增或编辑后会自动刷新对应列表。</li>
            </ol>
            <div className="rounded-xl border border-dashed border-white/20 bg-slate-900/50 p-3 text-xs leading-relaxed text-slate-300 md:text-sm">
              <p className="text-sm font-semibold text-white">CRON 调度规则是什么？</p>
              <p className="mt-1">
                CRON 是一种基于文本的时间表达式，本页采用 5 段格式（分钟 时 日 月 星期），通过不同的数字或通配符组合描述执行频率。
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>第 1 段「分钟」范围 0-59；第 2 段「小时」范围 0-23。</li>
                <li>第 3 段「日」范围 1-31；第 4 段「月」范围 1-12。</li>
                <li>第 5 段「星期」范围 0-6（0 或 7 表示周日）。星号 * 表示任意取值，/ 表示步长。</li>
              </ul>
              <p className="mt-2">常用示例：</p>
              <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-200 md:text-xs">
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-white">0 2 * * * → 每天 02:00 执行</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-white">0 */6 * * * → 每 6 小时执行一次</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-white">0 3 * * 1 → 每周一 03:00 执行</span>
              </div>
            </div>
          </div>
        </div>
      )}
      {activeTab === "plans" && <BackupPlansSection />}
      {activeTab === "runs" && <RunsSection />}
      {activeTab === "schema" && (
        <div className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/30 p-4">
          {schemaQuery.isLoading ? (
            <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 text-sm text-slate-300">加载中...</div>
          ) : (
            <>
              <Table headers={["版本 / 描述", "状态", "脚本 / 校验", "时间", "操作"]}>
                {schemaRows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3 text-white">
                      <p className="font-semibold">{row.version}</p>
                      <p className="text-xs text-slate-400">{row.description}</p>
                      {row.breaking && <p className="text-xs text-amber-300">破坏性变更</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-white">{SCHEMA_STATUS_LABELS[row.status]}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      <p>脚本：{row.scriptPath || "—"}</p>
                      <p>校验：{row.checksum || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      <p>创建：{formatDateTime(row.createdAt)}</p>
                      <p>应用：{formatDateTime(row.appliedAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => {
                          setEditingSchemaId(row.id);
                          setSchemaForm({
                            version: row.version,
                            description: row.description,
                            scriptPath: row.scriptPath ?? "",
                            checksum: row.checksum ?? "",
                            status: row.status,
                            breaking: !!row.breaking,
                            appliedBy: row.appliedBy ?? "",
                            appliedAt: row.appliedAt ? row.appliedAt.slice(0, 16) : "",
                            reviewNotes: row.reviewNotes ?? ""
                          });
                        }}
                        className={`${tableActionButtonBase} border border-white/20 text-white`}
                      >
                        编辑
                      </button>
                    </td>
                  </tr>
                ))}
                {!schemaRows.length && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-400">
                      暂无记录
                    </td>
                  </tr>
                )}
              </Table>
              <PaginationFooter meta={schemaPagination} page={schemaPage} onChange={setSchemaPage} />
            </>
          )}

          <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">{editingSchemaId ? "编辑 Schema 变更" : "新增 Schema 变更"}</h3>
              {editingSchemaId && (
                <button
                  onClick={() => {
                    setEditingSchemaId(null);
                    setSchemaForm(defaultSchemaForm);
                  }}
                  className="text-xs text-amber-200 underline underline-offset-4"
                >
                  取消编辑
                </button>
              )}
            </div>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <label className="text-sm text-slate-300">
                版本
                <input
                  value={schemaForm.version}
                  onChange={(e) => setSchemaForm((prev) => ({ ...prev, version: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
              <label className="text-sm text-slate-300">
                状态
                <select
                  value={schemaForm.status}
                  onChange={(e) => setSchemaForm((prev) => ({ ...prev, status: e.target.value as SchemaChange["status"] }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                >
                  {(Object.keys(SCHEMA_STATUS_LABELS) as SchemaChange["status"][]).map((status) => (
                    <option key={status} value={status}>
                      {SCHEMA_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-slate-300 md:col-span-2">
                描述
                <textarea
                  value={schemaForm.description}
                  onChange={(e) => setSchemaForm((prev) => ({ ...prev, description: e.target.value }))}
                  rows={2}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
              <label className="text-sm text-slate-300">
                脚本路径
                <input
                  value={schemaForm.scriptPath}
                  onChange={(e) => setSchemaForm((prev) => ({ ...prev, scriptPath: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
              <label className="text-sm text-slate-300">
                校验和
                <input
                  value={schemaForm.checksum}
                  onChange={(e) => setSchemaForm((prev) => ({ ...prev, checksum: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={schemaForm.breaking}
                  onChange={(e) => setSchemaForm((prev) => ({ ...prev, breaking: e.target.checked }))}
                  className="h-4 w-4 rounded border-white/20 bg-slate-800"
                />
                破坏性变更
              </label>
              <label className="text-sm text-slate-300">
                审批/执行人
                <input
                  value={schemaForm.appliedBy}
                  onChange={(e) => setSchemaForm((prev) => ({ ...prev, appliedBy: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
              <label className="text-sm text-slate-300">
                应用时间
                <input
                  type="datetime-local"
                  value={schemaForm.appliedAt}
                  onChange={(e) => setSchemaForm((prev) => ({ ...prev, appliedAt: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
              <label className="text-sm text-slate-300 md:col-span-2">
                审批备注
                <input
                  value={schemaForm.reviewNotes}
                  onChange={(e) => setSchemaForm((prev) => ({ ...prev, reviewNotes: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              <button onClick={handleSaveSchema} className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground">
                {editingSchemaId ? "保存修改" : "创建记录"}
              </button>
              <button
                onClick={() => {
                  setEditingSchemaId(null);
                  setSchemaForm(defaultSchemaForm);
                }}
                className="rounded-full border border-white/20 px-4 py-2 text-sm text-slate-200"
              >
                重置
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaintenancePage;
