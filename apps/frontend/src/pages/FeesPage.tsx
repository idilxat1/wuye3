﻿﻿﻿import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChangeEvent, useMemo, useState } from "react";
import { save } from '@tauri-apps/api/dialog';
import { writeBinaryFile } from '@tauri-apps/api/fs';
import api from "../lib/api";
import Table, { tableActionButtonBase } from "../components/Table";
import Modal from "../components/Modal";
import { useAuthStore } from "../stores/auth";
import { notifyError, notifySuccess } from "../components/Notification";

type BillingCycle = "MONTHLY" | "QUARTERLY" | "YEARLY";
type PropertyBillStatus = "PENDING" | "PAID" | "OVERDUE";

type CommunityOption = { id: string; name: string };
type CompanyOption = { id: string; name: string };

type FeeRule = {
  id: string;
  communityId: string;
  community: { id: string; name: string };
  name: string;
  unitPrice: number;
  cycle: BillingCycle;
  graceDays: number;
  description?: string | null;
};

type PropertyBill = {
  id: string;
  ruleId: string;
  rule: {
    id: string;
    name: string;
    unitPrice: number;
    cycle: BillingCycle;
    community: { id: string; name: string };
  };
  buildingNo?: string | null;
  unitNo?: string | null;
  roomNo?: string | null;
  houseNumber: string;
  area: number;
  cycle: BillingCycle;
  startDate: string;
  endDate: string;
  amount: number;
  remark?: string | null;
  status: PropertyBillStatus;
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

type RuleFormState = {
  id?: string;
  communityId: string;
  name: string;
  unitPrice: number;
  cycle: BillingCycle;
  graceDays: number;
  description: string;
};

type BillFormState = {
  id?: string;
  ruleId: string;
  buildingNo: string;
  unitNo: string;
  roomNo: string;
  houseNumber: string;
  area: number;
  cycle: BillingCycle;
  startDate: string;
  endDate: string;
  amount: number;
  remark: string;
};

const BILLING_CYCLE_OPTIONS: Array<{ value: BillingCycle; label: string }> = [
  { value: "MONTHLY", label: "按月" },
  { value: "QUARTERLY", label: "按季度" },
  { value: "YEARLY", label: "按年" }
];

const BILL_STATUS_LABELS: Record<PropertyBillStatus, string> = {
  PENDING: "待缴",
  PAID: "已缴",
  OVERDUE: "已逾期"
};

const BILL_STATUS_COLORS: Record<PropertyBillStatus, string> = {
  PENDING: "bg-amber-500/20 text-amber-200",
  PAID: "bg-emerald-500/20 text-emerald-200",
  OVERDUE: "bg-rose-500/20 text-rose-200"
};

const cycleLabel = (cycle: BillingCycle) => BILLING_CYCLE_OPTIONS.find((item) => item.value === cycle)?.label ?? cycle;
const CYCLE_MONTH_MAP: Record<BillingCycle, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  YEARLY: 12
};

const formatCurrency = (value: number) => `¥${value.toFixed(2)}`;

const countMonths = (start: string, end: string) => {
  if (!start || !end) return 0;
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return 0;
  const months = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth());
  return Math.max(1, months + 1);
};

const defaultRuleForm: RuleFormState = {
  communityId: "",
  name: "",
  unitPrice: 0,
  cycle: "MONTHLY",
  graceDays: 0,
  description: ""
};

const defaultBillForm: BillFormState = {
  ruleId: "",
  buildingNo: "",
  unitNo: "",
  roomNo: "",
  houseNumber: "",
  area: 0,
  cycle: "MONTHLY",
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date().toISOString().slice(0, 10),
  amount: 0,
  remark: ""
};

const pageSize = 10;
const FeesPage = () => {
  const auth = useAuthStore();
  const queryClient = useQueryClient();
  const isSysAdmin = auth.user?.role === "SYS_ADMIN";

  const [companyFilter, setCompanyFilter] = useState(isSysAdmin ? "" : auth.user?.companyId ?? "");
  const [communityFilter, setCommunityFilter] = useState("");
  const [ruleKeyword, setRuleKeyword] = useState("");
  const [rulePage, setRulePage] = useState(1);

  const [billRuleFilter, setBillRuleFilter] = useState("");
  const [billCommunityFilter, setBillCommunityFilter] = useState("");
  const [billBuildingFilter, setBillBuildingFilter] = useState("");
  const [billUnitFilter, setBillUnitFilter] = useState("");
  const [billRoomFilter, setBillRoomFilter] = useState("");
  const [billHouseKeyword, setBillHouseKeyword] = useState("");
  const [billCycleFilter, setBillCycleFilter] = useState<"" | BillingCycle>("");
  const [billPage, setBillPage] = useState(1);
  const [billDateFilter, setBillDateFilter] = useState({ startDate: "", endDate: "" });

  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<FeeRule | null>(null);
  const [editingBill, setEditingBill] = useState<PropertyBill | null>(null);
  const [ruleForm, setRuleForm] = useState<RuleFormState>(defaultRuleForm);
  const [billForm, setBillForm] = useState<BillFormState>(defaultBillForm);

  const { data: companies = [] } = useQuery({
    queryKey: ["fees", "companies"],
    enabled: isSysAdmin,
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<CompanyOption>>("/companies", { params: { page: 1, size: 100 } });
      return res.data.data;
    }
  });

  const { data: communities = [] } = useQuery({
    queryKey: ["fees", "communities", companyFilter || auth.user?.companyId],
    enabled: isSysAdmin ? !!companyFilter : !!auth.user,
    queryFn: async () => {
      const params: Record<string, unknown> = { page: 1, size: 100 };
      if (isSysAdmin && companyFilter) {
        params.companyId = companyFilter;
      }
      const res = await api.get<PaginatedResponse<CommunityOption>>("/communities", { params });
      return res.data.data;
    }
  });

  const { data: ruleOptions = [] } = useQuery({
    queryKey: ["fees", "ruleOptions", companyFilter || auth.user?.companyId],
    enabled: !!auth.user,
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<FeeRule>>("/fees/rules", {
        params: { page: 1, size: 100 }
      });
      return res.data.data;
    }
  });

  const {
    data: ruleResponse,
    isLoading: rulesLoading,
    error: rulesError
  } = useQuery({
    queryKey: ["fees", "rules", rulePage, ruleKeyword, communityFilter, companyFilter],
    enabled: !!auth.user,
    queryFn: async () => {
      const params: Record<string, unknown> = {
        page: rulePage,
        size: pageSize,
        keyword: ruleKeyword || undefined,
        communityId: communityFilter || undefined
      };
      const res = await api.get<PaginatedResponse<FeeRule>>("/fees/rules", { params });
      return res.data;
    }
  });

  const {
    data: billResponse,
    isLoading: billsLoading,
    error: billsError
  } = useQuery({
    queryKey: [
      "fees",
      "bills",
      billPage,
      billRuleFilter,
      billCommunityFilter,
      billBuildingFilter,
      billUnitFilter,
      billRoomFilter,
      billHouseKeyword,
      billCycleFilter,
      billDateFilter.startDate,
      billDateFilter.endDate
    ],
    enabled: !!auth.user,
    queryFn: async () => {
      const params: Record<string, unknown> = {
        page: billPage,
        size: pageSize,
        ruleId: billRuleFilter || undefined,
        communityId: billCommunityFilter || undefined,
        buildingNo: billBuildingFilter || undefined,
        unitNo: billUnitFilter || undefined,
        roomNo: billRoomFilter || undefined,
        houseNumber: billHouseKeyword || undefined,
        cycle: billCycleFilter || undefined,
        startDate: billDateFilter.startDate || undefined,
        endDate: billDateFilter.endDate || undefined
      };
      const res = await api.get<PaginatedResponse<PropertyBill>>("/fees/bills", { params });
      return res.data;
    }
  });

  const rules = ruleResponse?.data ?? [];
  const rulesMeta = ruleResponse?.meta;
  const bills = billResponse?.data ?? [];
  const billsMeta = billResponse?.meta;

  const filteredRuleOptions = useMemo(() => {
    if (!companyFilter || !isSysAdmin) return ruleOptions;
    const communityIds = new Set(communities.map((community) => community.id));
    return ruleOptions.filter((rule) => communityIds.has(rule.communityId));
  }, [ruleOptions, companyFilter, isSysAdmin, communities]);

  const suggestedAmount = useMemo(() => {
    const rule = filteredRuleOptions.find((item) => item.id === billForm.ruleId);
    if (!rule || !billForm.area || !billForm.startDate || !billForm.endDate) {
      return undefined;
    }
    const duration = countMonths(billForm.startDate, billForm.endDate);
    const base = CYCLE_MONTH_MAP[rule.cycle] ?? 1;
    const months = duration <= 1 ? base : duration;
    return Number((billForm.area * rule.unitPrice * months).toFixed(2));
  }, [billForm.area, billForm.endDate, billForm.ruleId, billForm.startDate, filteredRuleOptions]);

  const composeHouseNumber = (form: BillFormState) => {
    if (form.houseNumber?.trim()) return form.houseNumber.trim();
    const segments = [form.buildingNo.trim(), form.unitNo.trim(), form.roomNo.trim()].filter(Boolean);
    return segments.join("-");
  };
  const createOrUpdateRule = useMutation({
    mutationFn: async (payload: RuleFormState) => {
      const body = {
        communityId: payload.communityId,
        name: payload.name.trim(),
        unitPrice: payload.unitPrice,
        cycle: payload.cycle,
        graceDays: payload.graceDays,
        description: payload.description || undefined
      };
      if (payload.id) {
        await api.put(`/fees/rules/${payload.id}`, body);
      } else {
        await api.post("/fees/rules", body);
      }
    },
    onSuccess: () => {
      notifySuccess("收费规则已保存");
      setRuleModalOpen(false);
      setRuleForm(defaultRuleForm);
      setEditingRule(null);
      queryClient.invalidateQueries({ queryKey: ["fees", "rules"] });
      queryClient.invalidateQueries({ queryKey: ["fees", "ruleOptions"] });
    },
    onError: () => notifyError("保存失败，请稍后再试")
  });

  const deleteRuleMutation = useMutation({
    mutationFn: async (ruleId: string) => api.delete(`/fees/rules/${ruleId}`),
    onSuccess: () => {
      notifySuccess("收费规则已删除");
      queryClient.invalidateQueries({ queryKey: ["fees", "rules"] });
      queryClient.invalidateQueries({ queryKey: ["fees", "ruleOptions"] });
    },
    onError: () => notifyError("删除失败，可能存在关联账单")
  });

  const createOrUpdateBill = useMutation({
    mutationFn: async (payload: BillFormState) => {
      const body = {
        ruleId: payload.ruleId,
        houseNumber: composeHouseNumber(payload),
        buildingNo: payload.buildingNo || undefined,
        unitNo: payload.unitNo || undefined,
        roomNo: payload.roomNo || undefined,
        area: payload.area,
        cycle: payload.cycle,
        startDate: payload.startDate,
        endDate: payload.endDate,
        amount: payload.amount,
        remark: payload.remark || undefined
      };
      if (payload.id) {
        await api.put(`/fees/bills/${payload.id}`, body);
      } else {
        await api.post("/fees/bills", body);
      }
    },
    onSuccess: () => {
      notifySuccess("账单已保存");
      setBillModalOpen(false);
      setBillForm(defaultBillForm);
      setEditingBill(null);
      queryClient.invalidateQueries({ queryKey: ["fees", "bills"] });
    },
    onError: () => notifyError("保存账单失败")
  });

  const billStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: PropertyBillStatus }) =>
      api.patch(`/fees/bills/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fees", "bills"] });
      notifySuccess("账单状态已更新");
    },
    onError: () => notifyError("更新状态失败")
  });

  const exportBillsMutation = useMutation({
    mutationFn: async () => {
      const response = await api.get<ArrayBuffer>("/fees/bills/export/excel", {
        params: {
          ruleId: billRuleFilter || undefined,
          communityId: billCommunityFilter || undefined,
          buildingNo: billBuildingFilter || undefined,
          unitNo: billUnitFilter || undefined,
          roomNo: billRoomFilter || undefined,
          houseNumber: billHouseKeyword || undefined,
          cycle: billCycleFilter || undefined,
          startDate: billDateFilter.startDate || undefined,
          endDate: billDateFilter.endDate || undefined
        },
        responseType: "arraybuffer"
      });
      const disposition =
        (response.headers["content-disposition"] as string | undefined) ??
        (response.headers["Content-Disposition"] as string | undefined);
      const matched = disposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
      const filename = matched ? decodeURIComponent(matched[1]) : "property-bills.xlsx";
      
      // 在Tauri环境中显示保存文件对话框
      const selectedPath = await save({
        filters: [{
          name: 'Excel Files',
          extensions: ['xlsx']
        }],
        defaultPath: filename
      });
      
      // 如果用户选择了保存路径，则写入文件
      if (selectedPath) {
        await writeBinaryFile(selectedPath, new Uint8Array(response.data));
        return selectedPath;
      }
      
      // 如果在Web环境中或用户取消了对话框，则使用原来的方法
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      
      return null;
    },
    onSuccess: (filePath) => {
      if (filePath) {
        notifySuccess(`文件已保存到: ${filePath}`);
      } else {
        notifySuccess("导出成功");
      }
    },
    onError: () => notifyError("导出失败，请稍后再试")
  });

  const handleRuleFormChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    const numericFields: Array<keyof RuleFormState> = ["unitPrice", "graceDays"];
    setRuleForm((prev) => ({
      ...prev,
      [name]: numericFields.includes(name as keyof RuleFormState) ? Number(value) || 0 : value
    }));
  };

  const handleBillFormChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    const numericFields: Array<keyof BillFormState> = ["area", "amount"];
    setBillForm((prev) => {
      const next: BillFormState = {
        ...prev,
        [name]: numericFields.includes(name as keyof BillFormState) ? Number(value) || 0 : value
      };
      if (name === "ruleId") {
        const rule = filteredRuleOptions.find((option) => option.id === value);
        if (rule) {
          next.cycle = rule.cycle;
        }
      }
      return next;
    });
  };

  const handleBillDateFilterChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setBillDateFilter((prev) => ({ ...prev, [name]: value }));
    setBillPage(1);
  };

  const openRuleModal = (rule?: FeeRule) => {
    if (rule) {
      setEditingRule(rule);
      setRuleForm({
        id: rule.id,
        communityId: rule.communityId,
        name: rule.name,
        unitPrice: rule.unitPrice,
        cycle: rule.cycle,
        graceDays: rule.graceDays,
        description: rule.description ?? ""
      });
    } else {
      setEditingRule(null);
      setRuleForm(defaultRuleForm);
    }
    setRuleModalOpen(true);
  };

  const openBillModal = (bill?: PropertyBill) => {
    if (bill) {
      setEditingBill(bill);
      setBillForm({
        id: bill.id,
        ruleId: bill.ruleId,
        buildingNo: bill.buildingNo ?? "",
        unitNo: bill.unitNo ?? "",
        roomNo: bill.roomNo ?? "",
        houseNumber: bill.houseNumber,
        area: bill.area,
        cycle: bill.cycle,
        startDate: bill.startDate.slice(0, 10),
        endDate: bill.endDate.slice(0, 10),
        amount: bill.amount,
        remark: bill.remark ?? ""
      });
    } else {
      setEditingBill(null);
      setBillForm(defaultBillForm);
    }
    setBillModalOpen(true);
  };

  const closeRuleModal = () => {
    setRuleModalOpen(false);
    setEditingRule(null);
    setRuleForm(defaultRuleForm);
  };

  const closeBillModal = () => {
    setBillModalOpen(false);
    setEditingBill(null);
    setBillForm(defaultBillForm);
  };

  const validateRuleForm = () => {
    if (!ruleForm.communityId) {
      notifyError("请选择所属小区");
      return false;
    }
    if (!ruleForm.name.trim()) {
      notifyError("请填写收费名称");
      return false;
    }
    if (ruleForm.unitPrice <= 0) {
      notifyError("单价必须大于 0");
      return false;
    }
    return true;
  };

  const validateBillForm = () => {
    if (!billForm.ruleId) {
      notifyError("请选择收费规则");
      return false;
    }
    if (!composeHouseNumber(billForm)) {
      notifyError("请填写楼栋、单元或房号信息");
      return false;
    }
    if (billForm.area <= 0) {
      notifyError("建筑面积需大于 0");
      return false;
    }
    if (!billForm.startDate || !billForm.endDate) {
      notifyError("请选择账期起止时间");
      return false;
    }
    if (new Date(billForm.startDate) > new Date(billForm.endDate)) {
      notifyError("账期开始时间不能晚于结束时间");
      return false;
    }
    if (billForm.amount < 0) {
      notifyError("金额不能为负数");
      return false;
    }
    return true;
  };

  const handleRuleSubmit = () => {
    if (!validateRuleForm()) return;
    createOrUpdateRule.mutate(ruleForm);
  };

  const handleBillSubmit = () => {
    if (!validateBillForm()) return;
    createOrUpdateBill.mutate(billForm);
  };

  const handleRuleDelete = (rule: FeeRule) => {
    if (!window.confirm(`确认删除收费规则「${rule.name}」？`)) return;
    deleteRuleMutation.mutate(rule.id);
  };

  const handleBillStatusUpdate = (bill: PropertyBill, status: PropertyBillStatus) => {
    billStatusMutation.mutate({ id: bill.id, status });
  };

  const applySuggestedAmount = () => {
    if (suggestedAmount === undefined) return;
    setBillForm((prev) => ({
      ...prev,
      amount: suggestedAmount
    }));
  };

  const ruleHeaders = ["收费项", "所属小区", "单价(元/㎡·月)", "计费周期", "宽限天数", "备注", "操作"];
  const billHeaders = ["收费项 / 小区", "楼栋号", "单元号", "房号", "面积(㎡)", "计费周期", "账期", "金额", "状态", "操作"];

  const communitySelectDisabled = isSysAdmin && !companyFilter;
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm uppercase tracking-widest text-slate-400">Property Fees</p>
        <h2 className="text-2xl font-semibold">物业费管理</h2>
        <p className="text-sm text-slate-400">
          根据 PRD 要求维护收费标准、生成账单、跟踪缴费及导出欠费清单。
        </p>
      </header>

      <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-5 space-y-4">
        <div className="flex flex-wrap gap-2 text-sm">
          {isSysAdmin && (
            <select
              value={companyFilter}
              onChange={(event) => {
                setCompanyFilter(event.target.value);
                setCommunityFilter("");
                setRulePage(1);
                setBillPage(1);
              }}
              className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            >
              <option value="">全部企业</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          )}
          <select
            value={communityFilter}
            onChange={(event) => {
              setCommunityFilter(event.target.value);
              setRulePage(1);
            }}
            disabled={communitySelectDisabled}
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand disabled:opacity-40"
          >
            <option value="">{communitySelectDisabled ? "请先选择企业" : "全部小区"}</option>
            {communities.map((community) => (
              <option key={community.id} value={community.id}>
                {community.name}
              </option>
            ))}
          </select>
          <input
            value={ruleKeyword}
            onChange={(event) => {
              setRuleKeyword(event.target.value);
              setRulePage(1);
            }}
            placeholder="搜索收费项..."
            className="w-48 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-brand"
          />
          <button
            onClick={() => openRuleModal()}
            className="ml-auto rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:brightness-110"
          >
            新增收费规则
          </button>
        </div>

        <Table headers={ruleHeaders}>
          {rulesLoading && (
            <tr>
              <td colSpan={ruleHeaders.length} className="px-4 py-4 text-center text-slate-400">
                正在加载收费规则...
              </td>
            </tr>
          )}
          {rulesError && (
            <tr>
              <td colSpan={ruleHeaders.length} className="px-4 py-4 text-center text-red-400">
                加载失败，请稍后重试
              </td>
            </tr>
          )}
          {!rulesLoading && !rulesError && rules.length === 0 && (
            <tr>
              <td colSpan={ruleHeaders.length} className="px-4 py-4 text-center text-slate-400">
                暂无收费规则
              </td>
            </tr>
          )}
          {rules.map((rule) => (
            <tr key={rule.id}>
              <td className="px-4 py-3 font-medium">{rule.name}</td>
              <td className="px-4 py-3 text-slate-300">{rule.community.name}</td>
              <td className="px-4 py-3">{formatCurrency(rule.unitPrice)}</td>
              <td className="px-4 py-3 text-sm text-slate-300">{cycleLabel(rule.cycle)}</td>
              <td className="px-4 py-3 text-center">{rule.graceDays}</td>
              <td className="px-4 py-3 text-sm text-slate-400">{rule.description ?? "--"}</td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    className={`${tableActionButtonBase} bg-brand/15 text-brand hover:bg-brand/25`}
                    onClick={() => openRuleModal(rule)}
                  >
                    编辑
                  </button>
                  <button
                    className={`${tableActionButtonBase} bg-rose-500/15 text-rose-300 hover:bg-rose-500/25`}
                    onClick={() => handleRuleDelete(rule)}
                  >
                    删除
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </Table>

        {rulesMeta && rulesMeta.totalPages > 1 && (
          <div className="flex items-center justify-between text-sm text-slate-400">
            <p>
              第 {rulesMeta.page}/{rulesMeta.totalPages} 页，共 {rulesMeta.total} 条规则
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setRulePage((prev) => Math.max(1, prev - 1))}
                disabled={rulePage === 1}
                className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
              >
                上一页
              </button>
              <button
                onClick={() => setRulePage((prev) => Math.min(rulesMeta.totalPages, prev + 1))}
                disabled={rulePage >= rulesMeta.totalPages}
                className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-5 space-y-4">
        <div className="flex flex-wrap gap-2 text-sm">
          <select
            value={billCommunityFilter}
            onChange={(event) => {
              setBillCommunityFilter(event.target.value);
              setBillPage(1);
            }}
            disabled={communitySelectDisabled}
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand disabled:opacity-40"
          >
            <option value="">{communitySelectDisabled ? "请先选择企业" : "全部小区"}</option>
            {communities.map((community) => (
              <option key={community.id} value={community.id}>
                {community.name}
              </option>
            ))}
          </select>
          <select
            value={billRuleFilter}
            onChange={(event) => {
              setBillRuleFilter(event.target.value);
              setBillPage(1);
            }}
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
          >
            <option value="">全部收费项</option>
            {filteredRuleOptions.map((rule) => (
              <option key={rule.id} value={rule.id}>
                {rule.name}（{rule.community.name}）
              </option>
            ))}
          </select>
          <input
            value={billHouseKeyword}
            onChange={(event) => {
              setBillHouseKeyword(event.target.value);
              setBillPage(1);
            }}
            placeholder="按房号搜索"
            className="w-40 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-brand"
          />
          <input
            value={billBuildingFilter}
            onChange={(event) => {
              setBillBuildingFilter(event.target.value);
              setBillPage(1);
            }}
            placeholder="楼栋号"
            className="w-28 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-brand"
          />
          <input
            value={billUnitFilter}
            onChange={(event) => {
              setBillUnitFilter(event.target.value);
              setBillPage(1);
            }}
            placeholder="单元号"
            className="w-24 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-brand"
          />
          <input
            value={billRoomFilter}
            onChange={(event) => {
              setBillRoomFilter(event.target.value);
              setBillPage(1);
            }}
            placeholder="房号"
            className="w-24 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-brand"
          />
          <select
            value={billCycleFilter}
            onChange={(event) => {
              setBillCycleFilter(event.target.value as "" | BillingCycle);
              setBillPage(1);
            }}
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
          >
            <option value="">全部计费周期</option>
            {BILLING_CYCLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            name="startDate"
            value={billDateFilter.startDate}
            onChange={handleBillDateFilterChange}
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
          />
          <span className="self-center text-slate-500">至</span>
          <input
            type="date"
            name="endDate"
            value={billDateFilter.endDate}
            onChange={handleBillDateFilterChange}
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
          />
          <button
            onClick={() => openBillModal()}
            className="ml-auto rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:brightness-110"
          >
            登记账单
          </button>
          <button
            onClick={() => exportBillsMutation.mutate()}
            disabled={exportBillsMutation.isPending}
            className="rounded-lg border border-white/20 px-4 py-2 text-sm text-white disabled:opacity-40"
          >
            {exportBillsMutation.isPending ? "导出中..." : "导出 Excel"}
          </button>
        </div>

        <Table headers={billHeaders}>
          {billsLoading && (
            <tr>
              <td colSpan={billHeaders.length} className="px-4 py-4 text-center text-slate-400">
                正在加载账单...
              </td>
            </tr>
          )}
          {billsError && (
            <tr>
              <td colSpan={billHeaders.length} className="px-4 py-4 text-center text-red-400">
                加载失败，请稍后再试
              </td>
            </tr>
          )}
          {!billsLoading && !billsError && bills.length === 0 && (
            <tr>
              <td colSpan={billHeaders.length} className="px-4 py-4 text-center text-slate-400">
                尚未登记账单
              </td>
            </tr>
          )}
          {bills.map((bill) => (
            <tr key={bill.id}>
              <td className="px-4 py-3">
                <p className="font-medium text-white">{bill.rule.name}</p>
                <p className="text-xs text-slate-400">{bill.rule.community.name}</p>
              </td>
              <td className="px-4 py-3 text-slate-300">{bill.buildingNo ?? "--"}</td>
              <td className="px-4 py-3 text-slate-300">{bill.unitNo ?? "--"}</td>
              <td className="px-4 py-3 text-slate-300">{bill.roomNo ?? bill.houseNumber ?? "--"}</td>
              <td className="px-4 py-3 text-center">{bill.area}</td>
              <td className="px-4 py-3 text-slate-300">{cycleLabel(bill.cycle)}</td>
              <td className="px-4 py-3 text-sm text-slate-300">
                {bill.startDate.slice(0, 10)} ~ {bill.endDate.slice(0, 10)}
              </td>
              <td className="px-4 py-3 font-semibold">{formatCurrency(bill.amount)}</td>
              <td className="px-4 py-3">
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${BILL_STATUS_COLORS[bill.status]}`}>
                  {BILL_STATUS_LABELS[bill.status]}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    className={`${tableActionButtonBase} bg-brand/15 text-brand hover:bg-brand/25`}
                    onClick={() => openBillModal(bill)}
                  >
                    编辑
                  </button>
                  {bill.status !== "PAID" && (
                    <button
                      className={`${tableActionButtonBase} bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25`}
                      onClick={() => handleBillStatusUpdate(bill, "PAID")}
                    >
                      标记已缴
                    </button>
                  )}
                  {bill.status !== "OVERDUE" && (
                    <button
                      className={`${tableActionButtonBase} bg-amber-500/15 text-amber-300 hover:bg-amber-500/25`}
                      onClick={() => handleBillStatusUpdate(bill, "OVERDUE")}
                    >
                      标记逾期
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </Table>

        {billsMeta && billsMeta.totalPages > 1 && (
          <div className="flex items-center justify-between text-sm text-slate-400">
            <p>
              第 {billsMeta.page}/{billsMeta.totalPages} 页，共 {billsMeta.total} 条账单
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setBillPage((prev) => Math.max(1, prev - 1))}
                disabled={billPage === 1}
                className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
              >
                上一页
              </button>
              <button
                onClick={() => setBillPage((prev) => Math.min(billsMeta.totalPages, prev + 1))}
                disabled={billPage >= billsMeta.totalPages}
                className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </div>
      <Modal open={ruleModalOpen} onClose={closeRuleModal} title={editingRule ? "编辑收费规则" : "新增收费规则"}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-400">
            所属小区
            <select
              name="communityId"
              value={ruleForm.communityId}
              onChange={handleRuleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            >
              <option value="">请选择小区</option>
              {communities.map((community) => (
                <option key={community.id} value={community.id}>
                  {community.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-400">
            收费名称
            <input
              name="name"
              value={ruleForm.name}
              onChange={handleRuleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            单价（元/㎡·月）
            <input
              type="number"
              min={0}
              name="unitPrice"
              value={ruleForm.unitPrice}
              onChange={handleRuleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            计费周期
            <select
              name="cycle"
              value={ruleForm.cycle}
              onChange={handleRuleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            >
              {BILLING_CYCLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-400">
            宽限天数
            <input
              type="number"
              min={0}
              name="graceDays"
              value={ruleForm.graceDays}
              onChange={handleRuleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="md:col-span-2 text-sm text-slate-400">
            备注说明
            <textarea
              name="description"
              value={ruleForm.description}
              onChange={handleRuleFormChange}
              rows={3}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-3 text-sm">
          <button onClick={closeRuleModal} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
            取消
          </button>
          <button
            onClick={handleRuleSubmit}
            disabled={createOrUpdateRule.isPending}
            className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-50"
          >
            {createOrUpdateRule.isPending ? "保存中..." : "保存"}
          </button>
        </div>
      </Modal>

      <Modal open={billModalOpen} onClose={closeBillModal} title={editingBill ? "编辑物业费账单" : "登记物业费"}>
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-400">
              收费规则
              <select
                name="ruleId"
                value={billForm.ruleId}
                onChange={handleBillFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                disabled={!!editingBill}
              >
                <option value="">请选择</option>
                {filteredRuleOptions.map((rule) => (
                  <option key={rule.id} value={rule.id}>
                    {rule.name}（{rule.community.name}）
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm text-slate-400">
              计费周期
              <select
                name="cycle"
                value={billForm.cycle}
                onChange={handleBillFormChange}
                disabled
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand disabled:opacity-60"
              >
                {BILLING_CYCLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="md:col-span-2 grid gap-4 md:grid-cols-3">
              <label className="text-sm text-slate-400">
                楼栋号
                <input
                  name="buildingNo"
                  value={billForm.buildingNo}
                  onChange={handleBillFormChange}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                />
              </label>
              <label className="text-sm text-slate-400">
                单元号
                <input
                  name="unitNo"
                  value={billForm.unitNo}
                  onChange={handleBillFormChange}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                />
              </label>
              <label className="text-sm text-slate-400">
                房号
                <input
                  name="roomNo"
                  value={billForm.roomNo}
                  onChange={handleBillFormChange}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                />
              </label>
            </div>
            <label className="text-sm text-slate-400">
              建筑面积（㎡）
              <input
                type="number"
                min={0}
                name="area"
                value={billForm.area}
                onChange={handleBillFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
            <label className="text-sm text-slate-400">
              账期开始
              <input
                type="date"
                name="startDate"
                value={billForm.startDate}
                onChange={handleBillFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
            <label className="text-sm text-slate-400">
              账期结束
              <input
                type="date"
                name="endDate"
                value={billForm.endDate}
                onChange={handleBillFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
            <label className="text-sm text-slate-400">
              应收金额（元）
              <input
                type="number"
                min={0}
                name="amount"
                value={billForm.amount}
                onChange={handleBillFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
            <label className="text-sm text-slate-400">
              备注
              <input
                name="remark"
                value={billForm.remark}
                onChange={handleBillFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
          </div>
          {typeof suggestedAmount === "number" && (
            <div className="flex flex-wrap items-center justify-between rounded-2xl border border-white/10 bg-slate-900/40 px-4 py-2 text-sm text-slate-200">
              <span>系统建议金额：{formatCurrency(suggestedAmount)}</span>
              <button
                type="button"
                onClick={applySuggestedAmount}
                className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
              >
                采用建议值
              </button>
            </div>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-3 text-sm">
          <button onClick={closeBillModal} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
            取消
          </button>
          <button
            onClick={handleBillSubmit}
            disabled={createOrUpdateBill.isPending}
            className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-50"
          >
            {createOrUpdateBill.isPending ? "保存中..." : "保存"}
          </button>
        </div>
      </Modal>
    </section>
  );
};

export default FeesPage;
