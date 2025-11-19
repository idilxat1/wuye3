import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import Table, { tableActionButtonBase } from "../components/Table";
import { notifyError, notifySuccess } from "../components/Notification";

type MaintenancePlanStatus = "DRAFT" | "ACTIVE" | "PAUSED";
type MaintenanceRunStatus = "PENDING" | "RUNNING" | "SUCCESS" | "FAILED";
type BackupType = "FULL" | "INCREMENTAL" | "SNAPSHOT";
type MaintenanceTabKey = "overview" | "plans" | "runs" | "archive" | "index" | "audit" | "schema";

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

type ArchiveStrategy = "PARTITION" | "COLD_STORAGE" | "SNAPSHOT";

type ArchivePolicy = {
  id: string;
  name: string;
  tableName: string;
  partitionField?: string | null;
  retentionDays: number;
  strategy: ArchiveStrategy;
  scope?: Record<string, unknown> | null;
  status: MaintenancePlanStatus;
  lastRunAt?: string | null;
  createdAt?: string | null;
};

type ArchiveRun = {
  id: string;
  policyId: string;
  status: MaintenanceRunStatus;
  startedAt?: string | null;
  completedAt?: string | null;
  processedRows?: number | null;
  transferredBytes?: number | null;
  notes?: string | null;
  errorMessage?: string | null;
  policy?: { id: string; name: string };
};

type ArchivePolicyFormState = {
  name: string;
  tableName: string;
  partitionField: string;
  retentionDays: string;
  strategy: ArchiveStrategy;
  scope: string;
  status: MaintenancePlanStatus;
};

type ArchiveRunFormState = {
  policyId: string;
  status: MaintenanceRunStatus;
  startedAt: string;
  completedAt: string;
  processedRows: string;
  transferredBytes: string;
  notes: string;
  errorMessage: string;
};

type IndexInsight = {
  id: string;
  tableName: string;
  indexName?: string | null;
  issueType: "MISSING_INDEX" | "UNUSED_INDEX" | "BLOATED_INDEX" | "HOT_QUERY";
  impactScore: number;
  recommendation: string;
  status: "OPEN" | "PLANNED" | "COMPLETED" | "IGNORED";
  detectedAt?: string | null;
  resolvedAt?: string | null;
  notes?: string | null;
};

type AuditEvent = {
  id: string;
  resource: string;
  resourceId?: string | null;
  action: string;
  actorId?: string | null;
  actorName?: string | null;
  actorRole?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt?: string | null;
};

type IndexFilterState = {
  tableName: string;
  issueType: "" | IndexInsight["issueType"];
  status: "" | IndexInsight["status"];
};

type AuditFilterState = {
  resource: string;
  action: string;
  start: string;
  end: string;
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

const ARCHIVE_STRATEGY_LABELS: Record<ArchiveStrategy, string> = {
  PARTITION: "分区归档",
  COLD_STORAGE: "冷存储",
  SNAPSHOT: "快照封存"
};

const INDEX_ISSUE_LABELS: Record<IndexInsight["issueType"], string> = {
  MISSING_INDEX: "缺失索引",
  UNUSED_INDEX: "冗余索引",
  BLOATED_INDEX: "膨胀索引",
  HOT_QUERY: "高频热点"
};

const INDEX_STATUS_LABELS: Record<IndexInsight["status"], string> = {
  OPEN: "待处理",
  PLANNED: "已计划",
  COMPLETED: "已完成",
  IGNORED: "已忽略"
};

const INDEX_STATUS_COLORS: Record<IndexInsight["status"], string> = {
  OPEN: "bg-red-100 text-red-800",
  PLANNED: "bg-amber-100 text-amber-800",
  COMPLETED: "bg-green-100 text-green-800",
  IGNORED: "bg-slate-100 text-slate-800"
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

const defaultArchivePolicyForm: ArchivePolicyFormState = {
  name: "",
  tableName: "",
  partitionField: "",
  retentionDays: "90",
  strategy: "PARTITION",
  scope: "",
  status: "ACTIVE"
};

const defaultArchiveRunForm: ArchiveRunFormState = {
  policyId: "",
  status: "SUCCESS",
  startedAt: "",
  completedAt: "",
  processedRows: "",
  transferredBytes: "",
  notes: "",
  errorMessage: ""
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

const defaultIndexFilter: IndexFilterState = {
  tableName: "",
  issueType: "",
  status: ""
};

const defaultAuditFilter: AuditFilterState = {
  resource: "",
  action: "",
  start: "",
  end: ""
};

const MaintenancePage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<MaintenanceTabKey>("overview");
  const [planPage, setPlanPage] = useState(1);
  const [runsPage, setRunsPage] = useState(1);
  const [planForm, setPlanForm] = useState<PlanFormState>(defaultPlanForm);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [runForm, setRunForm] = useState<RunFormState>(defaultRunForm);
  const [archivePolicyPage, setArchivePolicyPage] = useState(1);
  const [archiveRunPage, setArchiveRunPage] = useState(1);
  const [archivePolicyForm, setArchivePolicyForm] = useState<ArchivePolicyFormState>(defaultArchivePolicyForm);
  const [editingArchivePolicyId, setEditingArchivePolicyId] = useState<string | null>(null);
  const [archiveRunForm, setArchiveRunForm] = useState<ArchiveRunFormState>(defaultArchiveRunForm);
  const [schemaPage, setSchemaPage] = useState(1);
  const [schemaForm, setSchemaForm] = useState<SchemaFormState>(defaultSchemaForm);
  const [editingSchemaId, setEditingSchemaId] = useState<string | null>(null);
  const [indexPage, setIndexPage] = useState(1);
  const [indexFilters, setIndexFilters] = useState<IndexFilterState>(defaultIndexFilter);
  const [indexFilterForm, setIndexFilterForm] = useState<IndexFilterState>(defaultIndexFilter);
  const [auditPage, setAuditPage] = useState(1);
  const [auditFilters, setAuditFilters] = useState<AuditFilterState>(defaultAuditFilter);
  const [auditFilterForm, setAuditFilterForm] = useState<AuditFilterState>(defaultAuditFilter);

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

  const archivePoliciesQuery = useQuery<PaginatedResponse<ArchivePolicy>>({
    queryKey: ["maintenance", "archive", "policies", archivePolicyPage],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<ArchivePolicy>>("/maintenance/archive/policies", {
        params: { page: archivePolicyPage, size: PAGE_SIZE }
      });
      return res.data;
    }
  });
  const archivePolicies = archivePoliciesQuery.data?.data ?? [];
  const archivePolicyPagination = archivePoliciesQuery.data?.meta ?? { page: 1, totalPages: 1, total: 0, size: PAGE_SIZE };

  const archivePolicyOptionsQuery = useQuery<ArchivePolicy[]>({
    queryKey: ["maintenance", "archive", "policy-options"],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<ArchivePolicy>>("/maintenance/archive/policies", {
        params: { page: 1, size: 100 }
      });
      return res.data.data;
    }
  });
  const archivePolicyOptions = archivePolicyOptionsQuery.data ?? [];

  const archiveRunsQuery = useQuery<PaginatedResponse<ArchiveRun>>({
    queryKey: ["maintenance", "archive", "runs", archiveRunPage],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<ArchiveRun>>("/maintenance/archive/runs", {
        params: { page: archiveRunPage, size: PAGE_SIZE }
      });
      return res.data;
    }
  });
  const archiveRuns = archiveRunsQuery.data?.data ?? [];
  const archiveRunPagination = archiveRunsQuery.data?.meta ?? { page: 1, totalPages: 1, total: 0, size: PAGE_SIZE };

  const indexInsightsQuery = useQuery<PaginatedResponse<IndexInsight>>({
    queryKey: ["maintenance", "index", indexPage, indexFilters.tableName, indexFilters.issueType, indexFilters.status],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<IndexInsight>>("/maintenance/index-insights", {
        params: {
          page: indexPage,
          size: PAGE_SIZE,
          tableName: indexFilters.tableName || undefined,
          issueType: indexFilters.issueType || undefined,
          status: indexFilters.status || undefined
        }
      });
      return res.data;
    }
  });
  const indexInsights = indexInsightsQuery.data?.data ?? [];
  const indexPagination = indexInsightsQuery.data?.meta ?? { page: 1, totalPages: 1, total: 0, size: PAGE_SIZE };

  const auditEventsQuery = useQuery<PaginatedResponse<AuditEvent>>({
    queryKey: ["maintenance", "audit-events", auditPage, auditFilters.resource, auditFilters.action, auditFilters.start, auditFilters.end],
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<AuditEvent>>("/maintenance/audit/events", {
        params: {
          page: auditPage,
          size: PAGE_SIZE,
          resource: auditFilters.resource || undefined,
          action: auditFilters.action || undefined,
          start: auditFilters.start || undefined,
          end: auditFilters.end || undefined
        }
      });
      return res.data;
    }
  });
  const auditEvents = auditEventsQuery.data?.data ?? [];
  const auditPagination = auditEventsQuery.data?.meta ?? { page: 1, totalPages: 1, total: 0, size: PAGE_SIZE };

  const planMutation = useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: Record<string, unknown> }) => {
      if (id) {
        await api.put(`/maintenance/backups/plans/${id}`, body);
      } else {
        await api.post("/maintenance/backups/plans", body);
      }
    },
    onSuccess: (_data, variables) => {
      notifySuccess(variables.id ? "备份计划已更新" : "备份计划已创建");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "backups"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "overview"] });
      setPlanForm(defaultPlanForm);
      setEditingPlanId(null);
    },
    onError: (error) => {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      notifyError(message ?? "操作失败，请稍后重试");
    }
  });

  const runMutation = useMutation({
    mutationFn: async ({ planId, body }: { planId: string; body: Record<string, unknown> }) => {
      await api.post(`/maintenance/backups/plans/${planId}/run`, body);
    },
    onSuccess: () => {
      notifySuccess("执行记录已保存");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "backups"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "overview"] });
      setRunsPage(1);
      setRunForm((prev) => ({ ...defaultRunForm, planId: prev.planId }));
    },
    onError: () => notifyError("记录失败，请稍后重试")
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
      notifySuccess("Schema 变更已保存");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "schema"] });
      setSchemaForm(defaultSchemaForm);
      setEditingSchemaId(null);
    },
    onError: () => notifyError("保存失败，请稍后重试")
  });

  const archivePolicyMutation = useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: Record<string, unknown> }) => {
      if (id) {
        await api.put(`/maintenance/archive/policies/${id}`, body);
      } else {
        await api.post("/maintenance/archive/policies", body);
      }
    },
    onSuccess: (_data, variables) => {
      notifySuccess(variables.id ? "归档策略已更新" : "归档策略已创建");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "archive", "policies"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "archive", "policy-options"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "overview"] });
      setArchivePolicyForm(defaultArchivePolicyForm);
      setEditingArchivePolicyId(null);
      setArchivePolicyPage(1);
    },
    onError: () => notifyError("保存归档策略失败，请稍后再试")
  });

  const archiveStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: MaintenancePlanStatus }) => {
      await api.put(`/maintenance/archive/policies/${id}`, { status });
    },
    onSuccess: () => {
      notifySuccess("策略状态已更新");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "archive", "policies"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "archive", "policy-options"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "overview"] });
    },
    onError: () => notifyError("切换状态失败，请稍后再试")
  });

  const archiveRunMutation = useMutation({
    mutationFn: async ({ policyId, body }: { policyId: string; body: Record<string, unknown> }) => {
      await api.post(`/maintenance/archive/policies/${policyId}/run`, body);
    },
    onSuccess: () => {
      notifySuccess("归档执行已记录");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "archive", "runs"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "archive", "policies"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "overview"] });
      setArchiveRunPage(1);
      setArchiveRunForm((prev) => ({ ...defaultArchiveRunForm, policyId: prev.policyId }));
    },
    onError: () => notifyError("记录归档执行失败，请稍后再试")
  });

  const triggerBackupMutation = useMutation({
    mutationFn: async (planId: string) => {
      await api.post(`/maintenance/backups/plans/${planId}/trigger`);
    },
    onSuccess: () => {
      notifySuccess("已触发一次备份执行");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "backups"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "backups", "runs"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "overview"] });
    },
    onError: () => notifyError("触发备份失败，请稍后再试")
  });

  const triggerArchiveMutation = useMutation({
    mutationFn: async (policyId: string) => {
      await api.post(`/maintenance/archive/policies/${policyId}/trigger`);
    },
    onSuccess: () => {
      notifySuccess("已触发一次归档执行");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "archive", "policies"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "archive", "runs"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "overview"] });
    },
    onError: () => notifyError("触发归档失败，请稍后再试")
  });

  const indexStatusMutation = useMutation({
    mutationFn: async ({ id, body }: { id: string; body: Record<string, unknown> }) => {
      await api.put(`/maintenance/index-insights/${id}`, body);
    },
    onSuccess: () => {
      notifySuccess("索引状态已更新");
      queryClient.invalidateQueries({ queryKey: ["maintenance", "index"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance", "overview"] });
    },
    onError: () => notifyError("更新索引状态失败，请稍后再试")
  });
  const totalPendingChanges = useMemo(() => {
    const breakdown = overviewQuery.data?.schemaChanges.statusBreakdown ?? {};
    return (breakdown.PROPOSED ?? 0) + (breakdown.APPROVED ?? 0);
  }, [overviewQuery.data]);

  const handleSavePlan = () => {
    if (!planForm.name.trim() || !planForm.scheduleCron.trim() || !planForm.storageEndpoint.trim()) {
      notifyError("请填写计划名称、调度规则和存储位置");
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

  const handleTriggerPlan = (plan: BackupPlan) => {
    triggerBackupMutation.mutate(plan.id);
  };

  const handleRecordRun = () => {
    if (!runForm.planId) {
      notifyError("请选择备份计划");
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

  const handleSaveArchivePolicy = () => {
    if (!archivePolicyForm.name.trim() || !archivePolicyForm.tableName.trim()) {
      notifyError("请填写策略名称和目标表名");
      return;
    }
    const retentionDays = Number(archivePolicyForm.retentionDays);
    if (!Number.isFinite(retentionDays) || retentionDays <= 0) {
      notifyError("请输入有效的保留天数");
      return;
    }
    let scopePayload: Record<string, unknown> | undefined;
    if (archivePolicyForm.scope.trim()) {
      try {
        const parsed = JSON.parse(archivePolicyForm.scope.trim());
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("invalid");
        }
        scopePayload = parsed;
      } catch {
        notifyError("Scope 需填写合法 JSON 对象");
        return;
      }
    }
    archivePolicyMutation.mutate({
      id: editingArchivePolicyId ?? undefined,
      body: {
        name: archivePolicyForm.name.trim(),
        tableName: archivePolicyForm.tableName.trim(),
        partitionField: archivePolicyForm.partitionField.trim() || undefined,
        retentionDays,
        strategy: archivePolicyForm.strategy,
        scope: scopePayload,
        status: archivePolicyForm.status
      }
    });
  };

  const startEditArchivePolicy = (policy: ArchivePolicy) => {
    setEditingArchivePolicyId(policy.id);
    setArchivePolicyForm({
      name: policy.name,
      tableName: policy.tableName,
      partitionField: policy.partitionField ?? "",
      retentionDays: String(policy.retentionDays),
      strategy: policy.strategy,
      scope: policy.scope ? JSON.stringify(policy.scope, null, 2) : "",
      status: policy.status
    });
    setActiveTab("archive");
  };

  const handleToggleArchiveStatus = (policy: ArchivePolicy) => {
    const nextStatus: MaintenancePlanStatus = policy.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    archiveStatusMutation.mutate({ id: policy.id, status: nextStatus });
  };

  const handleTriggerArchive = (policy: ArchivePolicy) => {
    triggerArchiveMutation.mutate(policy.id);
  };

  const handleRecordArchiveRun = () => {
    if (!archiveRunForm.policyId) {
      notifyError("请选择归档策略");
      return;
    }
    const processedRows = archiveRunForm.processedRows ? Number(archiveRunForm.processedRows) : undefined;
    if (processedRows !== undefined && !Number.isFinite(processedRows)) {
      notifyError("处理行数需为数字");
      return;
    }
    const transferredBytes = archiveRunForm.transferredBytes ? Number(archiveRunForm.transferredBytes) : undefined;
    if (transferredBytes !== undefined && !Number.isFinite(transferredBytes)) {
      notifyError("传输字节数需为数字");
      return;
    }
    archiveRunMutation.mutate({
      policyId: archiveRunForm.policyId,
      body: {
        status: archiveRunForm.status,
        startedAt: archiveRunForm.startedAt ? new Date(archiveRunForm.startedAt).toISOString() : undefined,
        completedAt: archiveRunForm.completedAt ? new Date(archiveRunForm.completedAt).toISOString() : undefined,
        processedRows,
        transferredBytes,
        notes: archiveRunForm.notes.trim() || undefined,
        errorMessage: archiveRunForm.errorMessage.trim() || undefined
      }
    });
  };

  const handleSaveSchema = () => {
    if (!schemaForm.version.trim() || !schemaForm.description.trim()) {
      notifyError("请填写版本和描述");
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
                        onClick={() => handleTriggerPlan(plan)}
                        disabled={triggerBackupMutation.isPending}
                        className={`${tableActionButtonBase} border border-emerald-400 text-emerald-100 disabled:opacity-40`}
                      >
                        立即执行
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

  const ArchiveSection = () => {
    const policySelectOptions = archivePolicyOptions.length ? archivePolicyOptions : archivePolicies;

    return (
      <div className="space-y-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">归档策略</h3>
                <p className="text-sm text-slate-400">配置长期数据归档策略、保留周期与目标范围</p>
              </div>
              <div className="text-xs text-slate-400">
                共 {archivePolicyPagination.total} 条 · 第 {archivePolicyPagination.page}/{archivePolicyPagination.totalPages} 页
              </div>
            </div>

            {archivePoliciesQuery.isLoading ? (
              <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 text-sm text-slate-300">加载策略中...</div>
            ) : (
              <>
                <Table headers={["策略 / 表", "策略设置", "状态", "最近执行", "操作"]}>
                  {archivePolicies.map((policy) => {
                    const scopeText = policy.scope ? JSON.stringify(policy.scope) : "—";
                    return (
                      <tr key={policy.id}>
                        <td className="px-4 py-3">
                          <p className="text-base font-semibold text-white">{policy.name}</p>
                          <p className="text-xs text-slate-400">{policy.tableName}</p>
                          {policy.partitionField && <p className="text-xs text-slate-500">分区字段：{policy.partitionField}</p>}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-300">
                          <p>
                            {ARCHIVE_STRATEGY_LABELS[policy.strategy]} · 保留 {policy.retentionDays} 天
                          </p>
                          <p className="mt-1 break-all text-[11px] text-slate-500">Scope：{scopeText}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${PLAN_STATUS_COLORS[policy.status]}`}>
                            {PLAN_STATUS_LABELS[policy.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-300">
                          <p>最近：{formatDateTime(policy.lastRunAt)}</p>
                          <p>创建：{formatDateTime(policy.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2 text-xs">
                            <button onClick={() => startEditArchivePolicy(policy)} className={`${tableActionButtonBase} border border-white/20 text-white`}>
                              编辑
                            </button>
                            <button
                              onClick={() => handleTriggerArchive(policy)}
                              disabled={triggerArchiveMutation.isPending}
                              className={`${tableActionButtonBase} border border-emerald-400 text-emerald-100 disabled:opacity-40`}
                            >
                              立即执行
                            </button>
                            <button
                              onClick={() => handleToggleArchiveStatus(policy)}
                              disabled={archiveStatusMutation.isPending}
                              className={`${tableActionButtonBase} bg-brand text-brand-foreground disabled:opacity-50`}
                            >
                              {policy.status === "ACTIVE" ? "暂停" : "启用"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!archivePolicies.length && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-400">
                        暂无归档策略
                      </td>
                    </tr>
                  )}
                </Table>
                <PaginationFooter meta={archivePolicyPagination} page={archivePolicyPage} onChange={setArchivePolicyPage} />
              </>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">{editingArchivePolicyId ? "编辑归档策略" : "新增归档策略"}</h3>
                  {editingArchivePolicyId && <p className="text-xs text-amber-300">正在编辑 {archivePolicyForm.name}</p>}
                </div>
                {editingArchivePolicyId && (
                  <button
                    onClick={() => {
                      setEditingArchivePolicyId(null);
                      setArchivePolicyForm(defaultArchivePolicyForm);
                    }}
                    className="text-xs text-amber-200 underline underline-offset-4"
                  >
                    取消编辑
                  </button>
                )}
              </div>

              <div className="mt-4 space-y-3">
                <label className="text-sm text-slate-400">
                  策略名称
                  <input
                    value={archivePolicyForm.name}
                    onChange={(event) => setArchivePolicyForm((prev) => ({ ...prev, name: event.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                  />
                </label>
                <label className="text-sm text-slate-400">
                  目标表名
                  <input
                    value={archivePolicyForm.tableName}
                    onChange={(event) => setArchivePolicyForm((prev) => ({ ...prev, tableName: event.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                  />
                </label>
                <label className="text-sm text-slate-400">
                  分区字段（可选）
                  <input
                    value={archivePolicyForm.partitionField}
                    onChange={(event) => setArchivePolicyForm((prev) => ({ ...prev, partitionField: event.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm text-slate-400">
                    保留天数
                    <input
                      type="number"
                      min={1}
                      value={archivePolicyForm.retentionDays}
                      onChange={(event) => setArchivePolicyForm((prev) => ({ ...prev, retentionDays: event.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                    />
                  </label>
                  <label className="text-sm text-slate-400">
                    归档方式
                    <select
                      value={archivePolicyForm.strategy}
                      onChange={(event) => setArchivePolicyForm((prev) => ({ ...prev, strategy: event.target.value as ArchiveStrategy }))}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                    >
                      {(Object.keys(ARCHIVE_STRATEGY_LABELS) as ArchiveStrategy[]).map((key) => (
                        <option key={key} value={key}>
                          {ARCHIVE_STRATEGY_LABELS[key]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="text-sm text-slate-400">
                  策略状态
                  <select
                    value={archivePolicyForm.status}
                    onChange={(event) => setArchivePolicyForm((prev) => ({ ...prev, status: event.target.value as MaintenancePlanStatus }))}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                  >
                    {(Object.keys(PLAN_STATUS_LABELS) as MaintenancePlanStatus[]).map((key) => (
                      <option key={key} value={key}>
                        {PLAN_STATUS_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm text-slate-400">
                  Scope JSON（可选）
                  <textarea
                    value={archivePolicyForm.scope}
                    onChange={(event) => setArchivePolicyForm((prev) => ({ ...prev, scope: event.target.value }))}
                    rows={3}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                    placeholder='例如：{"communityId":"xxx"}'
                  />
                </label>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  onClick={handleSaveArchivePolicy}
                  disabled={archivePolicyMutation.isPending}
                  className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-50"
                >
                  {archivePolicyMutation.isPending ? "提交中..." : editingArchivePolicyId ? "保存策略" : "创建策略"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingArchivePolicyId(null);
                    setArchivePolicyForm(defaultArchivePolicyForm);
                  }}
                  className="rounded-full border border-white/20 px-4 py-2 text-sm text-slate-200"
                >
                  重置
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">归档执行记录</h3>
                <p className="text-sm text-slate-400">记录每次归档处理进度与异常情况</p>
              </div>
              <div className="text-xs text-slate-400">
                共 {archiveRunPagination.total} 条 · 第 {archiveRunPagination.page}/{archiveRunPagination.totalPages} 页
              </div>
            </div>

            {archiveRunsQuery.isLoading ? (
              <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 text-sm text-slate-300">加载执行记录...</div>
            ) : (
              <>
                <Table headers={["归档策略", "状态", "时间", "处理规模", "备注"]}>
                  {archiveRuns.map((run) => (
                    <tr key={run.id}>
                      <td className="px-4 py-3">
                        <p className="text-base font-semibold text-white">{run.policy?.name ?? "未知策略"}</p>
                        <p className="text-xs text-slate-400">{run.policyId}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${RUN_STATUS_COLORS[run.status]}`}>
                          {RUN_STATUS_LABELS[run.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        <p>开始：{formatDateTime(run.startedAt)}</p>
                        <p>结束：{formatDateTime(run.completedAt)}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        <p>行数：{typeof run.processedRows === "number" ? formatNumber(run.processedRows) : "—"}</p>
                        <p>体量：{formatBytes(run.transferredBytes)}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        {run.errorMessage ? <span className="text-red-300">{run.errorMessage}</span> : run.notes || "—"}
                      </td>
                    </tr>
                  ))}
                  {!archiveRuns.length && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-400">
                        暂无执行记录
                      </td>
                    </tr>
                  )}
                </Table>
                <PaginationFooter meta={archiveRunPagination} page={archiveRunPage} onChange={setArchiveRunPage} />
              </>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-4">
              <h3 className="text-lg font-semibold text-white">记录一次归档执行</h3>
              <p className="text-sm text-slate-400">记录开始/结束时间、处理行数与备注</p>

              <div className="mt-4 space-y-3">
                <label className="text-sm text-slate-400">
                  归档策略
                  <select
                    value={archiveRunForm.policyId}
                    onChange={(event) => setArchiveRunForm((prev) => ({ ...prev, policyId: event.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                  >
                    <option value="">请选择策略</option>
                    {policySelectOptions.map((policy) => (
                      <option key={policy.id} value={policy.id}>
                        {policy.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-sm text-slate-400">
                  执行状态
                  <select
                    value={archiveRunForm.status}
                    onChange={(event) => setArchiveRunForm((prev) => ({ ...prev, status: event.target.value as MaintenanceRunStatus }))}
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
                      value={archiveRunForm.startedAt}
                      onChange={(event) => setArchiveRunForm((prev) => ({ ...prev, startedAt: event.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                    />
                  </label>
                  <label className="text-sm text-slate-400">
                    结束时间
                    <input
                      type="datetime-local"
                      value={archiveRunForm.completedAt}
                      onChange={(event) => setArchiveRunForm((prev) => ({ ...prev, completedAt: event.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm text-slate-400">
                    处理行数
                    <input
                      type="number"
                      min={0}
                      value={archiveRunForm.processedRows}
                      onChange={(event) => setArchiveRunForm((prev) => ({ ...prev, processedRows: event.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                    />
                  </label>
                  <label className="text-sm text-slate-400">
                    传输字节
                    <input
                      type="number"
                      min={0}
                      value={archiveRunForm.transferredBytes}
                      onChange={(event) => setArchiveRunForm((prev) => ({ ...prev, transferredBytes: event.target.value }))}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                    />
                  </label>
                </div>

                <label className="text-sm text-slate-400">
                  备注
                  <textarea
                    value={archiveRunForm.notes}
                    onChange={(event) => setArchiveRunForm((prev) => ({ ...prev, notes: event.target.value }))}
                    rows={2}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                  />
                </label>
                <label className="text-sm text-slate-400">
                  错误信息（可选）
                  <textarea
                    value={archiveRunForm.errorMessage}
                    onChange={(event) => setArchiveRunForm((prev) => ({ ...prev, errorMessage: event.target.value }))}
                    rows={2}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
                  />
                </label>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  onClick={handleRecordArchiveRun}
                  disabled={archiveRunMutation.isPending}
                  className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-50"
                >
                  {archiveRunMutation.isPending ? "提交中..." : "记录归档执行"}
                </button>
                <button
                  type="button"
                  onClick={() => setArchiveRunForm((prev) => ({ ...defaultArchiveRunForm, policyId: prev.policyId }))}
                  className="rounded-full border border-white/20 px-4 py-2 text-sm text-slate-200"
                >
                  重置
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const IndexSection = () => (
    <div className="space-y-6 rounded-2xl border border-white/10 bg-slate-900/30 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold text-white">索引诊断</h3>
          <p className="text-sm text-slate-400">查看缺失或冗余索引，快速计划/忽略问题</p>
        </div>
        <div className="text-xs text-slate-400">
          共 {indexPagination.total} 条 · 第 {indexPagination.page}/{indexPagination.totalPages} 页
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-4">
        <div className="grid gap-4 md:grid-cols-4">
          <label className="text-sm text-slate-400">
            表名
            <input
              value={indexFilterForm.tableName}
              onChange={(event) => setIndexFilterForm((prev) => ({ ...prev, tableName: event.target.value }))}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              placeholder="users / orders ..."
            />
          </label>
          <label className="text-sm text-slate-400">
            问题类型
            <select
              value={indexFilterForm.issueType}
              onChange={(event) => setIndexFilterForm((prev) => ({ ...prev, issueType: event.target.value as IndexFilterState["issueType"] }))}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
            >
              <option value="">全部</option>
              {(Object.keys(INDEX_ISSUE_LABELS) as IndexInsight["issueType"][]).map((key) => (
                <option key={key} value={key}>
                  {INDEX_ISSUE_LABELS[key]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-400">
            状态
            <select
              value={indexFilterForm.status}
              onChange={(event) => setIndexFilterForm((prev) => ({ ...prev, status: event.target.value as IndexFilterState["status"] }))}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
            >
              <option value="">全部</option>
              {(Object.keys(INDEX_STATUS_LABELS) as IndexInsight["status"][]).map((key) => (
                <option key={key} value={key}>
                  {INDEX_STATUS_LABELS[key]}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button onClick={handleApplyIndexFilters} className="flex-1 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground">
              查询
            </button>
            <button onClick={handleResetIndexFilters} className="rounded-full border border-white/20 px-4 py-2 text-sm text-slate-200">
              重置
            </button>
          </div>
        </div>
      </div>

      {indexInsightsQuery.isLoading ? (
        <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 text-sm text-slate-300">加载索引诊断...</div>
      ) : (
        <>
          <Table headers={["表 / 索引", "问题 / 建议", "状态", "时间", "操作"]}>
            {indexInsights.map((insight) => (
              <tr key={insight.id}>
                <td className="px-4 py-3">
                  <p className="text-base font-semibold text-white">{insight.tableName}</p>
                  <p className="text-xs text-slate-400">{insight.indexName || "未指定索引"}</p>
                  <p className="text-xs text-amber-300">影响评分：{insight.impactScore.toFixed(1)}</p>
                </td>
                <td className="px-4 py-3 text-sm text-slate-200">
                  <p className="font-medium">{INDEX_ISSUE_LABELS[insight.issueType]}</p>
                  <p className="text-xs text-slate-400">{insight.recommendation}</p>
                  {insight.notes && <p className="mt-1 text-xs text-slate-500">备注：{insight.notes}</p>}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${INDEX_STATUS_COLORS[insight.status]}`}>
                    {INDEX_STATUS_LABELS[insight.status]}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-300">
                  <p>检测：{formatDateTime(insight.detectedAt)}</p>
                  <p>处理：{formatDateTime(insight.resolvedAt)}</p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      onClick={() => handleUpdateIndexStatus(insight, "COMPLETED")}
                      disabled={indexStatusMutation.isPending || insight.status === "COMPLETED"}
                      className={`${tableActionButtonBase} border border-white/20 text-white disabled:opacity-40`}
                    >
                      标记完成
                    </button>
                    <button
                      onClick={() => handleUpdateIndexStatus(insight, "IGNORED")}
                      disabled={indexStatusMutation.isPending || insight.status === "IGNORED"}
                      className={`${tableActionButtonBase} bg-slate-800 text-slate-200 disabled:opacity-40`}
                    >
                      忽略
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!indexInsights.length && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-400">
                  暂无索引诊断记录
                </td>
              </tr>
            )}
          </Table>
          <PaginationFooter meta={indexPagination} page={indexPage} onChange={setIndexPage} />
        </>
      )}
    </div>
  );

  const AuditSection = () => (
    <div className="space-y-6 rounded-2xl border border-white/10 bg-slate-900/30 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold text-white">审计日志</h3>
          <p className="text-sm text-slate-400">记录关键资源的操作轨迹，支持条件筛选</p>
        </div>
        <div className="text-xs text-slate-400">
          共 {auditPagination.total} 条 · 第 {auditPagination.page}/{auditPagination.totalPages} 页
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-4">
        <div className="grid gap-4 md:grid-cols-4">
          <label className="text-sm text-slate-400">
            资源
            <input
              value={auditFilterForm.resource}
              onChange={(event) => setAuditFilterForm((prev) => ({ ...prev, resource: event.target.value }))}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              placeholder="maintenance:backup-plan"
            />
          </label>
          <label className="text-sm text-slate-400">
            动作
            <input
              value={auditFilterForm.action}
              onChange={(event) => setAuditFilterForm((prev) => ({ ...prev, action: event.target.value }))}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
              placeholder="Create / Update ..."
            />
          </label>
          <label className="text-sm text-slate-400">
            开始时间
            <input
              type="datetime-local"
              value={auditFilterForm.start}
              onChange={(event) => setAuditFilterForm((prev) => ({ ...prev, start: event.target.value }))}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
            />
          </label>
          <label className="text-sm text-slate-400">
            结束时间
            <input
              type="datetime-local"
              value={auditFilterForm.end}
              onChange={(event) => setAuditFilterForm((prev) => ({ ...prev, end: event.target.value }))}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none"
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={handleApplyAuditFilters} className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground">
            查询
          </button>
          <button onClick={handleResetAuditFilters} className="rounded-full border border-white/20 px-4 py-2 text-sm text-slate-200">
            重置
          </button>
        </div>
      </div>

      {auditEventsQuery.isLoading ? (
        <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 text-sm text-slate-300">加载审计日志...</div>
      ) : (
        <>
          <Table headers={["资源 / 动作", "操作者", "时间 / IP", "详情"]}>
            {auditEvents.map((event) => (
              <tr key={event.id}>
                <td className="px-4 py-3 text-sm text-slate-200">
                  <p className="font-semibold text-white">{event.resource}</p>
                  <p className="text-xs text-slate-400">{event.action}</p>
                </td>
                <td className="px-4 py-3 text-sm text-slate-200">
                  <p>{event.actorName || "系统"}</p>
                  <p className="text-xs text-slate-400">{event.actorRole || "-"} · {event.actorId || "匿名"}</p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-300">
                  <p>{formatDateTime(event.createdAt)}</p>
                  <p className="text-slate-500">{event.ipAddress || "未知 IP"}</p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-300">
                  {event.resourceId && <p>ID：{event.resourceId}</p>}
                  {event.userAgent && <p className="truncate text-slate-500">UA：{event.userAgent}</p>}
                </td>
              </tr>
            ))}
            {!auditEvents.length && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-sm text-slate-400">
                  暂无审计日志
                </td>
              </tr>
            )}
          </Table>
          <PaginationFooter meta={auditPagination} page={auditPage} onChange={setAuditPage} />
        </>
      )}
    </div>
  );

  const handleApplyIndexFilters = () => {
    setIndexFilters(indexFilterForm);
    setIndexPage(1);
  };

  const handleResetIndexFilters = () => {
    setIndexFilterForm(defaultIndexFilter);
    setIndexFilters(defaultIndexFilter);
    setIndexPage(1);
  };

  const handleUpdateIndexStatus = (insight: IndexInsight, next: IndexInsight["status"]) => {
    if (insight.status === next) return;
    indexStatusMutation.mutate({ id: insight.id, body: { status: next } });
  };

  const handleApplyAuditFilters = () => {
    if (auditFilterForm.start && auditFilterForm.end && auditFilterForm.start > auditFilterForm.end) {
      notifyError("结束时间需晚于开始时间");
      return;
    }
    setAuditFilters(auditFilterForm);
    setAuditPage(1);
  };

  const handleResetAuditFilters = () => {
    setAuditFilterForm(defaultAuditFilter);
    setAuditFilters(defaultAuditFilter);
    setAuditPage(1);
  };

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
            { key: "archive", label: "归档策略" },
            { key: "index", label: "索引诊断" },
            { key: "audit", label: "审计日志" },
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
            <ol className="list-decimal space-y-1 pl-5 text-slate-300">              <li>「备份计划」用于创建/编辑计划，设置调度 CRON、保留天数及存储位置，如需临时校验可点击“立即执行”触发一次备份并刷新总览。</li>
              <li>「执行记录」展示各计划运行情况，也可补录一次执行，填写开始/结束时间、状态、产物与校验信息后提交。</li>
              <li>「归档策略」维护长期数据策略及 Scope 条件，右侧同样提供“立即执行”按钮，并在下方记录每次归档详情。</li>
              <li>「索引诊断」支持按表名/问题类型/状态筛选，针对每条诊断可“标记完成”或“忽略”，便于跟踪优化进度。</li>
              <li>「审计日志」可按资源、动作或时间区间检索关键操作，帮助审计人员快速定位责任人、IP 与 User-Agent。</li>
              <li>「Schema 变更」登记版本、脚本路径、校验值与审批信息，尤其对破坏性变更需记录执行人与时间以便追溯。</li>            </ol>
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
      {activeTab === "archive" && <ArchiveSection />}
      {activeTab === "index" && <IndexSection />}
      {activeTab === "audit" && <AuditSection />}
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
