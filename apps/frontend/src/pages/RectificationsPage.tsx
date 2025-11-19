﻿﻿﻿﻿
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChangeEvent, Fragment, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { RectificationStatus } from "@shared/index";
import api from "../lib/api";
import Modal from "../components/Modal";
import Table, { tableActionButtonBase } from "../components/Table";
import { useAuthStore } from "../stores/auth";

type IssueType = "PERFORMANCE" | "SAFETY" | "FIRE" | "PROFIT" | "OTHER";

type RectificationIssue = {
  id: string;
  content: string;
  type: IssueType;
  rectificationMeasure?: string | null;
  attachments?: string[] | null;
};

type RectificationNotice = {
  id: string;
  companyId: string;
  communityId: string;
  company: { id: string; name: string };
  community: { id: string; name: string };
  issueDate: string;
  deadlineDays: number;
  status: RectificationStatus;
  rejectReason?: string | null;
  issues: RectificationIssue[];
  acceptedAt?: string | null;
  reportedAt?: string | null;
  reviewedAt?: string | null;
  createdBy?: { id: string; name: string; username: string } | null;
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

type CompanyOption = { id: string; name: string };
type CommunityOption = { id: string; name: string };
type ReportFormState = Record<string, { measure: string; attachments: string }>;

const STATUS_LABELS: Record<RectificationStatus, string> = {
  PENDING: "待整改",
  ACCEPTED: "已受理",
  REPORTED: "已上报",
  PASSED: "已通过",
  REJECTED: "已驳回"
};

const STATUS_COLORS: Record<RectificationStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  ACCEPTED: "bg-blue-100 text-blue-800",
  REPORTED: "bg-purple-100 text-purple-800",
  PASSED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800"
};

const ISSUE_TYPE_LABELS: Record<IssueType, string> = {
  PERFORMANCE: "履约不到位",
  SAFETY: "安全问题",
  FIRE: "消防问题",
  PROFIT: "公共收益",
  OTHER: "其他"
};

const ISSUE_TYPE_OPTIONS = (Object.keys(ISSUE_TYPE_LABELS) as IssueType[]).map((value) => ({
  value,
  label: ISSUE_TYPE_LABELS[value]
}));

const STATUS_OPTIONS: Array<{ value: "" | RectificationStatus; label: string }> = [
  { value: "", label: "全部状态" },
  { value: "PENDING", label: STATUS_LABELS.PENDING },
  { value: "ACCEPTED", label: STATUS_LABELS.ACCEPTED },
  { value: "REPORTED", label: STATUS_LABELS.REPORTED },
  { value: "PASSED", label: STATUS_LABELS.PASSED },
  { value: "REJECTED", label: STATUS_LABELS.REJECTED }
];

const pageSize = 10;

const formatDate = (value?: string | null) => (value ? new Date(value).toISOString().slice(0, 10) : "--");
const RectificationsPage = () => {
  const auth = useAuthStore();
  const queryClient = useQueryClient();
  const isSysAdmin = auth.user?.role === "SYS_ADMIN";
  const isPropertyAdmin = auth.user?.role === "PROPERTY_ADMIN";

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"" | RectificationStatus>("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [communityFilter, setCommunityFilter] = useState("");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState<RectificationNotice | null>(null);

  const [createForm, setCreateForm] = useState({
    companyId: "",
    communityId: "",
    issueDate: new Date().toISOString().slice(0, 10),
    deadlineDays: 7,
    issues: [{ content: "", type: "PERFORMANCE" as IssueType }]
  });

  const [reviewForm, setReviewForm] = useState<{ status: RectificationStatus; rejectReason: string }>({
    status: "PASSED",
    rejectReason: ""
  });

  const [reportForm, setReportForm] = useState<ReportFormState>({});

  const { data: companies = [] } = useQuery({
    queryKey: ["rectifications", "companies", auth.user?.role, auth.user?.companyId],
    enabled: !!auth.user,
    queryFn: async () => {
      if (!auth.user) return [];
      if (auth.user.role !== "SYS_ADMIN") {
        return auth.user?.companyId
          ? [
              {
                id: auth.user.companyId,
                name: auth.user.companyName ?? auth.user.username ?? "\u6240\u5c5e\u4f01\u4e1a"
              }
            ]
          : [];
      }
      const res = await api.get<PaginatedResponse<CompanyOption>>("/companies", { params: { page: 1, size: 100 } });
      return res.data.data;
    }
  });
  const numberedCompanies = companies.map((company, index) => ({
    ...company,
    label: `${index + 1}. ${company.name}`
  }));
  const propertyCompanyOption =
    isSysAdmin || !auth.user?.companyId
      ? undefined
      : numberedCompanies.find((company) => company.id === auth.user?.companyId) ?? {
          id: auth.user?.companyId || "",
          name: auth.user?.companyName ?? auth.user?.username ?? "",
          label: `1. ${auth.user?.companyName ?? auth.user?.username ?? "\u6240\u5c5e\u4f01\u4e1a"}`
        };
  const communitiesQueryKey = isSysAdmin ? companyFilter : auth.user?.companyId;
  const { data: communityOptions = [] } = useQuery({
    queryKey: ["rectifications", "communities", communitiesQueryKey],
    enabled: isSysAdmin ? !!companyFilter : !!auth.user?.companyId,
    queryFn: async () => {
      const params: Record<string, unknown> = { page: 1, size: 100 };
      if (isSysAdmin && companyFilter) {
        params.companyId = companyFilter;
      }
      if (isPropertyAdmin && auth.user?.companyId) {
        params.companyId = auth.user.companyId;
      }
      const res = await api.get<PaginatedResponse<CommunityOption>>("/communities", { params });
      return res.data.data;
    }
  });

  const { data: createCommunityOptions = [] } = useQuery({
    queryKey: ["rectifications", "createCommunities", createForm.companyId || auth.user?.companyId],
    enabled: createModalOpen && (isSysAdmin ? !!createForm.companyId : isPropertyAdmin),
    queryFn: async () => {
      const params: Record<string, unknown> = { page: 1, size: 100 };
      if (isSysAdmin) {
        params.companyId = createForm.companyId;
      } else if (isPropertyAdmin && auth.user?.companyId) {
        params.companyId = auth.user.companyId;
      }
      const res = await api.get<PaginatedResponse<CommunityOption>>("/communities", { params });
      return res.data.data;
    }
  });
  const {
    data: rectificationsResponse,
    isLoading,
    error
  } = useQuery({
    queryKey: ["rectifications", page, statusFilter, companyFilter, communityFilter],
    enabled: !!auth.user,
    queryFn: async () => {
      const params: Record<string, unknown> = {
        page,
        size: pageSize,
        status: statusFilter || undefined,
        communityId: communityFilter || undefined
      };
      if (isSysAdmin && companyFilter) {
        params.companyId = companyFilter;
      }
      const res = await api.get<PaginatedResponse<RectificationNotice>>("/rectifications", { params });
      return res.data;
    }
  });

  const rectifications = rectificationsResponse?.data ?? [];
  const meta = rectificationsResponse?.meta;

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post("/rectifications", {
        companyId: createForm.companyId,
        communityId: createForm.communityId,
        issueDate: createForm.issueDate,
        deadlineDays: createForm.deadlineDays,
        issues: createForm.issues.map((issue) => ({
          content: issue.content.trim(),
          type: issue.type
        }))
      });
    },
    onSuccess: () => {
      toast.success("整改通知已下发");
      setCreateModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["rectifications"] });
    },
    onError: () => toast.error("创建失败，请稍后再试")
  });

  const acceptMutation = useMutation({
    mutationFn: async (noticeId: string) => {
      await api.patch(`/rectifications/${noticeId}/accept`);
    },
    onSuccess: () => {
      toast.success("已受理整改通知");
      queryClient.invalidateQueries({ queryKey: ["rectifications"] });
    },
    onError: () => toast.error("受理失败")
  });

  const reportMutation = useMutation({
    mutationFn: async (payload: { noticeId: string; measures: { issueId: string; measure: string; attachments?: string[] }[] }) => {
      await api.patch(`/rectifications/${payload.noticeId}/report`, { measures: payload.measures });
    },
    onSuccess: () => {
      toast.success("整改措施已上报");
      setReportModalOpen(false);
      setSelectedNotice(null);
      queryClient.invalidateQueries({ queryKey: ["rectifications"] });
    },
    onError: () => toast.error("上报失败")
  });

  const reviewMutation = useMutation({
    mutationFn: async (payload: { noticeId: string; status: RectificationStatus; rejectReason?: string }) => {
      await api.patch(`/rectifications/${payload.noticeId}/review`, {
        status: payload.status,
        rejectReason: payload.rejectReason
      });
    },
    onSuccess: () => {
      toast.success("审核结果已提交");
      setReviewModalOpen(false);
      setSelectedNotice(null);
      queryClient.invalidateQueries({ queryKey: ["rectifications"] });
    },
    onError: () => toast.error("审核失败")
  });

  const exportMutation = useMutation({
    mutationFn: async (noticeId: string) => {
      const res = await api.get<ArrayBuffer>(`/rectifications/${noticeId}/export`, {
        responseType: "arraybuffer"
      });
      // 从响应头中获取文件名
      const contentDisposition = res.headers['content-disposition'] || res.headers['Content-Disposition'];
      let filename = `rectification-${noticeId}.docx`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename\*?=[^"]*"?([^";]*)"?/);
        if (filenameMatch && filenameMatch[1]) {
          filename = decodeURIComponent(filenameMatch[1]);
        }
      }
      return {
        buffer: res.data,
        filename
      };
    },
    onSuccess: (data) => {
      const blob = new Blob([data.buffer], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = data.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
    onError: () => toast.error("导出失败，仅已通过的整改可导出")
  });

  const deleteMutation = useMutation({
    mutationFn: async (noticeId: string) => {
      await api.delete(`/rectifications/${noticeId}`);
    },
    onSuccess: () => {
      toast.success("整改通知已删除");
      queryClient.invalidateQueries({ queryKey: ["rectifications"] });
    },
    onError: () => toast.error("删除失败，请稍后再试")
  });
  const resetFilters = () => {
    setStatusFilter("");
    setCompanyFilter("");
    setCommunityFilter("");
    setPage(1);
  };

  const openCreateModal = () => {
    setCreateForm({
      companyId: isSysAdmin ? companyFilter || numberedCompanies[0]?.id || "" : auth.user?.companyId ?? "",
      communityId: "",
      issueDate: new Date().toISOString().slice(0, 10),
      deadlineDays: 7,
      issues: [{ content: "", type: "PERFORMANCE" }]
    });
    setCreateModalOpen(true);
  };

  const openReviewModal = (notice: RectificationNotice) => {
    setSelectedNotice(notice);
    setReviewForm({ status: "PASSED", rejectReason: "" });
    setReviewModalOpen(true);
  };

  const openReportModal = (notice: RectificationNotice) => {
    setSelectedNotice(notice);
    const initial: ReportFormState = {};
    notice.issues.forEach((issue) => {
      initial[issue.id] = {
        measure: issue.rectificationMeasure ?? "",
        attachments: issue.attachments?.join("\n") ?? ""
      };
    });
    setReportForm(initial);
    setReportModalOpen(true);
  };

  const handleCreateFormChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setCreateForm((prev) => ({
      ...prev,
      [name]: name === "deadlineDays" ? Math.max(1, Number(value) || 1) : value
    }));
    if (name === "companyId") {
      setCreateForm((prev) => ({
        ...prev,
        companyId: value,
        communityId: ""
      }));
    }
  };

  const handleIssueChange = (index: number, field: keyof (typeof createForm.issues)[number], value: string) => {
    setCreateForm((prev) => {
      const issues = [...prev.issues];
      issues[index] = {
        ...issues[index],
        [field]: field === "type" ? (value as IssueType) : value
      };
      return { ...prev, issues };
    });
  };

  const addIssue = () => {
    setCreateForm((prev) => ({
      ...prev,
      issues: [...prev.issues, { content: "", type: "PERFORMANCE" }]
    }));
  };

  const removeIssue = (index: number) => {
    setCreateForm((prev) => {
      if (prev.issues.length <= 1) return prev;
      const issues = prev.issues.filter((_, i) => i !== index);
      return { ...prev, issues };
    });
  };

  const validateCreateForm = () => {
    if (!createForm.companyId) {
      toast.error("请选择整改企业");
      return false;
    }
    if (!createForm.communityId) {
      toast.error("请选择所属小区");
      return false;
    }
    if (!createForm.issueDate) {
      toast.error("请选择下发日期");
      return false;
    }
    if (!createForm.deadlineDays || createForm.deadlineDays < 1) {
      toast.error("整改期限需大于 0 天");
      return false;
    }
    if (createForm.issues.some((issue) => !issue.content.trim())) {
      toast.error("请完善所有问题描述");
      return false;
    }
    return true;
  };

  const handleCreateSubmit = () => {
    if (!validateCreateForm()) return;
    createMutation.mutate();
  };

  const handleAccept = (notice: RectificationNotice) => {
    if (!window.confirm("确认受理该整改通知吗？")) return;
    acceptMutation.mutate(notice.id);
  };

  const handleDelete = (notice: RectificationNotice) => {
    if (!window.confirm(`确认删除整改通知吗？

企业：${notice.company.name}
小区：${notice.community.name}
下发日期：${formatDate(notice.issueDate)}

此操作不可恢复！`)) return;
    deleteMutation.mutate(notice.id);
  };

  const handleReportSubmit = () => {
    if (!selectedNotice) return;
    const measures = selectedNotice.issues.map((issue) => {
      const entry = reportForm[issue.id] ?? { measure: "", attachments: "" };
      const measure = entry.measure.trim();
      if (!measure) {
        throw new Error("请填写所有问题的整改措施");
      }
      const attachments = entry.attachments
        .split(/[\n,]+/)
        .map((item) => item.trim())
        .filter(Boolean);
      return {
        issueId: issue.id,
        measure,
        attachments: attachments.length ? attachments : undefined
      };
    });

    reportMutation.mutate(
      { noticeId: selectedNotice.id, measures },
      {
        onError: (err) => {
          if (err instanceof Error && err.message.includes("整改措施")) {
            toast.error(err.message);
          }
        }
      }
    );
  };

  const handleReviewSubmit = () => {
    if (!selectedNotice) return;
    if (reviewForm.status === "REJECTED" && !reviewForm.rejectReason.trim()) {
      toast.error("驳回必须填写原因");
      return;
    }
    reviewMutation.mutate({
      noticeId: selectedNotice.id,
      status: reviewForm.status,
      rejectReason: reviewForm.rejectReason.trim() || undefined
    });
  };

  const filteredCommunityLabel = () => {
    if (isSysAdmin && !companyFilter) {
      return "请选择整改企业";
    }
    return "选择小区";
  };

  useEffect(() => {
    if (isSysAdmin && !companyFilter && numberedCompanies.length) {
      setCompanyFilter(numberedCompanies[0].id);
    }
  }, [isSysAdmin, numberedCompanies, companyFilter]);

  useEffect(() => {
    if (isPropertyAdmin && auth.user?.companyId && !companyFilter) {
      setCompanyFilter(auth.user.companyId);
    }
  }, [isPropertyAdmin, auth.user?.companyId, companyFilter]);

  useEffect(() => {
    if (createModalOpen && isSysAdmin && numberedCompanies.length && !createForm.companyId) {
      setCreateForm((prev) => ({
        ...prev,
        companyId: companyFilter || numberedCompanies[0].id
      }));
    }
    if (createModalOpen && !isSysAdmin && auth.user?.companyId && !createForm.companyId) {
      setCreateForm((prev) => ({
        ...prev,
        companyId: auth.user?.companyId || ""
      }));
    }
  }, [createModalOpen, isSysAdmin, numberedCompanies, createForm.companyId, companyFilter, auth.user?.companyId]);

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm uppercase tracking-widest text-slate-400">Rectifications</p>
        <h2 className="text-2xl font-semibold">整改通知</h2>
        <p className="text-sm text-slate-400">
          系统管理员负责下发与审核整改，物业管理员负责受理、填报整改措施并导出通过记录。
        </p>
      </header>

      <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-4">
        <div className="flex flex-wrap gap-3 text-sm">
          {isSysAdmin ? (
            <select
              value={companyFilter}
              onChange={(event) => {
                setCompanyFilter(event.target.value);
                setCommunityFilter("");
                setPage(1);
              }}
              className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            >
              <option value="">全部企业</option>
              {numberedCompanies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.label}
                </option>
              ))}
            </select>
          ) : (
            <span className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white">
              {propertyCompanyOption?.label ?? "\u6240\u5c5e\u4f01\u4e1a"}
            </span>
          )}
          <select
            value={communityFilter}
            onChange={(event) => {
              setCommunityFilter(event.target.value);
              setPage(1);
            }}
            disabled={isSysAdmin && !companyFilter}
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand disabled:opacity-50"
          >
            <option value="">{filteredCommunityLabel()}</option>
            {communityOptions.map((community) => (
              <option key={community.id} value={community.id}>
                {community.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as RectificationStatus | "");
              setPage(1);
            }}
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            onClick={resetFilters}
            className="rounded-lg border border-white/20 px-4 py-2 text-white transition hover:bg-white/10"
          >
            重置
          </button>
        {isSysAdmin && (
          <button
            onClick={openCreateModal}
            className="ml-auto rounded-lg bg-brand px-5 py-2 font-semibold text-brand-foreground"
          >
            新建整改通知
          </button>
        )}
        </div>
      </div>

      <Table headers={["企业", "小区", "下发人", "下发日期", "状态", "整改期限", "问题数", "操作"]}>
        {isLoading && (
          <tr>
            <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
              正在加载整改通知...
            </td>
          </tr>
        )}
        {error && (
          <tr>
            <td colSpan={8} className="px-4 py-6 text-center text-red-400">
              加载失败，请刷新重试
            </td>
          </tr>
        )}
        {!isLoading && !error && rectifications.length === 0 && (
          <tr>
            <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
              暂无整改通知
            </td>
          </tr>
        )}
        {rectifications.map((notice) => (
          <tr key={notice.id}>
            <td className="px-4 py-3 font-medium">{notice.company.name}</td>
            <td className="px-4 py-3 text-slate-300">{notice.community.name}</td>
            <td className="px-4 py-3 text-slate-300">{notice.createdBy?.name || "--"}</td>
            <td className="px-4 py-3 text-sm text-slate-300">
              {formatDate(notice.issueDate)}
              <br />
              <span className="text-xs text-slate-500">受理：{formatDate(notice.acceptedAt)}</span>
            </td>
            <td className="px-4 py-3">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${STATUS_COLORS[notice.status]}`}
              >
                {STATUS_LABELS[notice.status]}
              </span>
              {notice.status === "REJECTED" && notice.rejectReason && (
                <p className="mt-1 text-xs text-rose-200/80">驳回原因：{notice.rejectReason}</p>
              )}
            </td>
            <td className="px-4 py-3 text-center">{notice.deadlineDays}</td>
            <td className="px-4 py-3 text-center">{notice.issues.length}</td>
            <td className="px-4 py-3">
              <div className="flex flex-wrap gap-2 text-sm">
                {isPropertyAdmin && notice.status === "PENDING" && (
                  <button
                    className={`${tableActionButtonBase} bg-brand/15 text-brand hover:bg-brand/25`}
                    onClick={() => handleAccept(notice)}
                  >
                    接收
                  </button>
                )}
                {isPropertyAdmin && ["ACCEPTED", "REJECTED"].includes(notice.status) && (
                  <button
                    className={`${tableActionButtonBase} bg-amber-500/15 text-amber-300 hover:bg-amber-500/25`}
                    onClick={() => openReportModal(notice)}
                  >
                    {notice.status === "REJECTED" ? "重新上报" : "上报整改"}
                  </button>
                )}
                {isSysAdmin && notice.status === "REPORTED" && (
                  <button
                    className={`${tableActionButtonBase} bg-brand/15 text-brand hover:bg-brand/25`}
                    onClick={() => openReviewModal(notice)}
                  >
                    审核
                  </button>
                )}
                {notice.status === "PASSED" && (
                  <button
                    className={`${tableActionButtonBase} bg-slate-600/20 text-slate-100 hover:bg-slate-600/40`}
                    onClick={() => exportMutation.mutate(notice.id)}
                    disabled={exportMutation.isPending}
                  >
                    导出
                  </button>
                )}
                <button
                  className={`${tableActionButtonBase} bg-slate-700/30 text-slate-100 hover:bg-slate-700/50`}
                  onClick={() => openReportModal(notice)}
                >
                  查看详情
                </button>
                {isSysAdmin && (
                  <button
                    className={`${tableActionButtonBase} bg-red-500/15 text-red-300 hover:bg-red-500/25`}
                    onClick={() => handleDelete(notice)}
                    disabled={deleteMutation.isPending}
                  >
                    删除
                  </button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </Table>
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-400">
          <p>
            第{meta.page}/{meta.totalPages} 页，共{meta.total} 条
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              disabled={page === 1}
              className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
            >
              上一页
            </button>
            <button
              onClick={() => setPage((prev) => Math.min(meta.totalPages, prev + 1))}
              disabled={page >= meta.totalPages}
              className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
            >
              下一页
            </button>
          </div>
        </div>
      )}

      <Modal open={createModalOpen} onClose={() => setCreateModalOpen(false)} title="新建整改通知">
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-400">
              整改企业
              <select
                name="companyId"
                value={createForm.companyId}
                onChange={handleCreateFormChange}
                disabled={!isSysAdmin}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand disabled:cursor-not-allowed disabled:opacity-70"
              >
                <option value="">请选择企业</option>
                {(isSysAdmin ? numberedCompanies : propertyCompanyOption ? [propertyCompanyOption] : []).map(
                  (company) => (
                    <option key={company.id} value={company.id}>
                      {company.label}
                    </option>
                  )
                )}
              </select>
            </label>
            <label className="text-sm text-slate-400">
              所属小区
              <select
                name="communityId"
                value={createForm.communityId}
                onChange={handleCreateFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                disabled={!createForm.companyId}
              >
                <option value="">请选择小区</option>
                {createCommunityOptions.map((community) => (
                  <option key={community.id} value={community.id}>
                    {community.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm text-slate-400">
              下发日期
              <input
                type="date"
                name="issueDate"
                value={createForm.issueDate}
                onChange={handleCreateFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
            <label className="text-sm text-slate-400">
              整改期限（天）
              <input
                type="number"
                min={1}
                name="deadlineDays"
                value={createForm.deadlineDays}
                onChange={handleCreateFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
          </div>

          <div className="rounded-xl border border-white/10 p-4">
            <div className="mb-3 flex items-center justify-between text-sm text-slate-400">
              <span>问题列表</span>
              <button onClick={addIssue} className="text-brand hover:underline">
                新增问题
              </button>
            </div>
            <div className="space-y-4">
              {createForm.issues.map((issue, index) => (
                <div key={index} className="grid gap-3 md:grid-cols-5">
                  <label className="text-xs text-slate-400 md:col-span-2">
                    问题内容
                    <textarea
                      value={issue.content}
                      onChange={(event) => handleIssueChange(index, "content", event.target.value)}
                      rows={2}
                      className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                    />
                  </label>
                  <label className="text-xs text-slate-400 md:col-span-2">
                    问题类型
                    <select
                      value={issue.type}
                      onChange={(event) => handleIssueChange(index, "type", event.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                    >
                      {ISSUE_TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="flex items-end justify-end">
                    <button
                      onClick={() => removeIssue(index)}
                      disabled={createForm.issues.length === 1}
                      className="rounded-full border border-white/15 px-3 py-1 text-xs text-slate-300 disabled:opacity-40"
                    >
                      删除
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3 text-sm">
          <button onClick={() => setCreateModalOpen(false)} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
            取消
          </button>
          <button
            onClick={handleCreateSubmit}
            disabled={createMutation.isPending}
            className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-50"
          >
            {createMutation.isPending ? "保存中..." : "保存"}
          </button>
        </div>
      </Modal>
      <Modal open={reviewModalOpen} onClose={() => setReviewModalOpen(false)} title="审核整改">
        <div className="space-y-4">
          <label className="text-sm text-slate-400">
            审核结果
            <select
              value={reviewForm.status}
              onChange={(event) => setReviewForm((prev) => ({ ...prev, status: event.target.value as RectificationStatus }))}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            >
              <option value="PASSED">通过</option>
              <option value="REJECTED">驳回</option>
            </select>
          </label>
          {reviewForm.status === "REJECTED" && (
            <label className="text-sm text-slate-400">
              驳回原因
              <textarea
                value={reviewForm.rejectReason}
                onChange={(event) => setReviewForm((prev) => ({ ...prev, rejectReason: event.target.value }))}
                rows={3}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-3 text-sm">
          <button onClick={() => setReviewModalOpen(false)} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
            取消
          </button>
          <button
            onClick={handleReviewSubmit}
            disabled={reviewMutation.isPending}
            className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-50"
          >
            {reviewMutation.isPending ? "提交中..." : "提交"}
          </button>
        </div>
      </Modal>

      <Modal open={reportModalOpen} onClose={() => setReportModalOpen(false)} title="整改详情 / 上报">
        {selectedNotice ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 p-4 text-sm text-slate-300">
              <p>
                企业：<span className="text-white">{selectedNotice.company.name}</span>
              </p>
              <p>
                小区：<span className="text-white">{selectedNotice.community.name}</span>
              </p>
              <p>
                下发日期：<span className="text-white">{formatDate(selectedNotice.issueDate)}</span>
              </p>
              <p>
                状态：<span className="text-white">{STATUS_LABELS[selectedNotice.status]}</span>
              </p>
            </div>
            <div className="space-y-4">
              {selectedNotice.issues.map((issue, index) => (
                <Fragment key={issue.id}>
                  <div className="rounded-xl border border-white/10 p-4">
                    <div className="mb-3 flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          问题 {index + 1}（{ISSUE_TYPE_LABELS[issue.type]}）
                        </p>
                        <p className="text-sm text-slate-300">{issue.content}</p>
                      </div>
                    </div>
                    {isPropertyAdmin && selectedNotice && ["ACCEPTED", "REJECTED"].includes(selectedNotice.status) ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        <label className="text-xs text-slate-400 md:col-span-2">
                        整改措施
                        <textarea
                          value={reportForm[issue.id]?.measure ?? ""}
                          onChange={(event) =>
                            setReportForm((prev) => ({
                              ...prev,
                              [issue.id]: {
                                measure: event.target.value,
                                attachments: prev[issue.id]?.attachments ?? ""
                              }
                            }))
                          }
                          rows={3}
                          className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                        />
                      </label>
                      <label className="text-xs text-slate-400 md:col-span-2">
                        附件（可填多条，使用换行或逗号分隔）
                        <textarea
                          value={reportForm[issue.id]?.attachments ?? ""}
                          onChange={(event) =>
                            setReportForm((prev) => ({
                              ...prev,
                              [issue.id]: {
                                measure: prev[issue.id]?.measure ?? "",
                                attachments: event.target.value
                              }
                            }))
                          }
                          rows={2}
                          className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                        />
                      </label>
                    </div>
                    ) : (
                      <div className="text-sm text-slate-300">
                        <p>整改措施：{issue.rectificationMeasure ? issue.rectificationMeasure : "尚未填写"}</p>
                        {issue.attachments && issue.attachments.length > 0 && (
                          <ul className="mt-1 list-inside list-disc text-xs text-slate-400">
                            {issue.attachments.map((attachment, idx) => (
                              <li key={idx}>{attachment}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </Fragment>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-400">请选择一条整改通知</p>
        )}
        <div className="mt-6 flex justify-end gap-3 text-sm">
          <button onClick={() => setReportModalOpen(false)} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
            关闭
          </button>
          {isPropertyAdmin && selectedNotice && selectedNotice.status && ["ACCEPTED", "REJECTED"].includes(selectedNotice.status) && (
            <button
              onClick={handleReportSubmit}
              disabled={reportMutation.isPending}
              className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-50"
            >
              {reportMutation.isPending ? "提交中..." : "提交上报"}
            </button>
          )}
        </div>
      </Modal>
    </section>
  );
};

export default RectificationsPage;





