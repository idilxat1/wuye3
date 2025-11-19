﻿﻿﻿import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { save } from '@tauri-apps/api/dialog';
import { writeBinaryFile } from '@tauri-apps/api/fs';
import api from "../lib/api";
import Table, { tableActionButtonBase } from "../components/Table";
import Modal from "../components/Modal";
import { useAuthStore } from "../stores/auth";
import { notifyError, notifySuccess } from "../components/Notification";

type PaginatedResponse<T> = {
  data: T[];
  meta: {
    total: number;
    page: number;
    size: number;
    totalPages: number;
  };
};

type CommunityOption = {
  id: string;
  name: string;
};

type ElectricityMerchant = {
  id: string;
  communityId: string;
  name: string;
  price: number;
  contact?: string | null;
  phone?: string | null;
  billingCycle?: string | null;
  community?: { id: string; name: string };
};

type ElectricityRecord = {
  id: string;
  merchantId: string;
  merchant: {
    id: string;
    name: string;
    price: number;
    community?: { id: string; name: string };
  };
  recordDate: string;
  meterReading: number;
  electricityUsed: number;
  amount: number;
  evidenceFile?: string | null;
};

type MerchantFormState = {
  id?: string;
  communityId: string;
  name: string;
  price: number;
  contact: string;
  phone: string;
  billingCycle: string;
};

type RecordFormState = {
  id?: string;
  merchantId: string;
  recordDate: string;
  meterReading: number;
  electricityUsed: number;
  amount: number;
  evidenceFile: string;
};

const merchantPageSize = 10;
const recordPageSize = 10;
const roundCurrency = (value: number) => Math.round(value * 100) / 100;

const createDefaultRecordForm = (merchantId = ""): RecordFormState => ({
  merchantId,
  recordDate: new Date().toISOString().split("T")[0],
  meterReading: 0,
  electricityUsed: 0,
  amount: 0,
  evidenceFile: ""
});

const defaultMerchantForm: MerchantFormState = {
  communityId: "",
  name: "",
  price: 0,
  contact: "",
  phone: "",
  billingCycle: ""
};

const TAB_ITEMS = [
  { key: "merchants", label: "电价商户" },
  { key: "records", label: "用电记录" }
] as const;

const ElectricityPage = () => {
  const auth = useAuthStore();
  const queryClient = useQueryClient();
  const isPropertyAdmin = auth.user?.role === "PROPERTY_ADMIN";

  const [merchantKeyword, setMerchantKeyword] = useState("");
  const [communityFilter, setCommunityFilter] = useState("");
  const [merchantPage, setMerchantPage] = useState(1);
  const [merchantModalOpen, setMerchantModalOpen] = useState(false);
  const [merchantForm, setMerchantForm] = useState<MerchantFormState>(defaultMerchantForm);
  const [editingMerchant, setEditingMerchant] = useState<ElectricityMerchant | null>(null);

  const [recordMerchantId, setRecordMerchantId] = useState("");
  const [recordPage, setRecordPage] = useState(1);
  const [dateFilter, setDateFilter] = useState({ startDate: "", endDate: "" });
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [recordForm, setRecordForm] = useState<RecordFormState>(createDefaultRecordForm());
  const [editingRecord, setEditingRecord] = useState<ElectricityRecord | null>(null);
  const [lastRecordHint, setLastRecordHint] = useState<{ reading: number; date: string } | null>(null);
  const [merchantSearch, setMerchantSearch] = useState("");
  const [merchantDropdownOpen, setMerchantDropdownOpen] = useState(false);
  const merchantDropdownRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<(typeof TAB_ITEMS)[number]["key"]>("merchants");
  const { data: communities = [] } = useQuery({
    queryKey: ["communities", "options", "electricity"],
    enabled: isPropertyAdmin,
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<CommunityOption>>("/communities", {
        params: { page: 1, size: 100 }
      });
      return res.data.data;
    }
  });

  const { data: merchantOptions = [] } = useQuery({
    queryKey: ["electricityMerchants", "options"],
    enabled: isPropertyAdmin,
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<ElectricityMerchant>>("/electricity/merchants", {
        params: { page: 1, size: 100 }
      });
      return res.data.data;
    }
  });

  const {
    data: merchantsResponse,
    isLoading: merchantsLoading,
    error: merchantsError
  } = useQuery({
    queryKey: ["electricityMerchants", merchantKeyword, communityFilter, merchantPage],
    enabled: isPropertyAdmin,
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<ElectricityMerchant>>("/electricity/merchants", {
        params: {
          keyword: merchantKeyword || undefined,
          communityId: communityFilter || undefined,
          page: merchantPage,
          size: merchantPageSize
        }
      });
      return res.data;
    }
  });

  const {
    data: recordsResponse,
    isLoading: recordsLoading,
    error: recordsError
  } = useQuery({
    queryKey: ["electricityRecords", recordMerchantId, dateFilter.startDate, dateFilter.endDate, recordPage],
    enabled: isPropertyAdmin && !!recordMerchantId,
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<ElectricityRecord>>("/electricity/records", {
        params: {
          merchantId: recordMerchantId,
          startDate: dateFilter.startDate || undefined,
          endDate: dateFilter.endDate || undefined,
          page: recordPage,
          size: recordPageSize
        }
      });
      return res.data;
    }
  });

  const merchants = useMemo(() => merchantsResponse?.data ?? [], [merchantsResponse]);
  const merchantsMeta = merchantsResponse?.meta;
  const records = useMemo(() => recordsResponse?.data ?? [], [recordsResponse]);
  const recordsMeta = recordsResponse?.meta;

  const merchantLookup = useMemo(() => {
    const map = new Map<string, ElectricityMerchant>();
    merchantOptions.forEach((merchant) => map.set(merchant.id, merchant));
    merchants.forEach((merchant) => map.set(merchant.id, merchant));
    return map;
  }, [merchantOptions, merchants]);

  const filteredMerchantOptions = useMemo(() => {
    const keyword = merchantSearch.trim().toLowerCase();
    if (!keyword) return merchantOptions;
    return merchantOptions.filter((merchant) => {
      const combined = `${merchant.name} ${merchant.community?.name ?? ""} ${merchant.contact ?? ""}`.toLowerCase();
      return combined.includes(keyword);
    });
  }, [merchantOptions, merchantSearch]);

  const selectMerchantOptions = useMemo(() => {
    if (!recordForm.merchantId) return filteredMerchantOptions;
    if (filteredMerchantOptions.some((merchant) => merchant.id === recordForm.merchantId)) {
      return filteredMerchantOptions;
    }
    const current = merchantLookup.get(recordForm.merchantId);
    const keyword = merchantSearch.trim();
    if (keyword || !current) {
      return filteredMerchantOptions;
    }
    return [current, ...filteredMerchantOptions];
  }, [filteredMerchantOptions, recordForm.merchantId, merchantLookup, merchantSearch]);

  const selectedRecordMerchant = recordForm.merchantId ? merchantLookup.get(recordForm.merchantId) : undefined;

  const merchantHeaders = useMemo(
    () => ["商户名称", "所属小区", "电价(元/度)", "联系人", "电话", "结算周期", "操作"],
    []
  );
  const recordHeaders = useMemo(
    () => ["抄表日期", "商户", "所属小区", "当前度数", "本期用电", "电费(元)", "凭证", "操作"],
    []
  );
  const merchantMutation = useMutation({
    mutationFn: async (payload: MerchantFormState) => {
      const body = {
        communityId: payload.communityId,
        name: payload.name.trim(),
        price: payload.price,
        contact: payload.contact || undefined,
        phone: payload.phone || undefined,
        billingCycle: payload.billingCycle || undefined
      };
      if (payload.id) {
        await api.put(`/electricity/merchants/${payload.id}`, body);
      } else {
        await api.post("/electricity/merchants", body);
      }
    },
    onSuccess: () => {
      notifySuccess("商户信息已保存");
      closeMerchantModal();
      queryClient.invalidateQueries({ queryKey: ["electricityMerchants"] });
    },
    onError: () => notifyError("保存失败，请稍后重试")
  });

  const merchantDeleteMutation = useMutation({
    mutationFn: async (merchantId: string) => {
      await api.delete(`/electricity/merchants/${merchantId}`);
    },
    onSuccess: () => {
      notifySuccess("商户已删除");
      queryClient.invalidateQueries({ queryKey: ["electricityMerchants"] });
    },
    onError: () => notifyError("删除失败")
  });

  const recordMutation = useMutation({
    mutationFn: async (payload: RecordFormState) => {
      const body = {
        merchantId: payload.merchantId,
        recordDate: payload.recordDate,
        meterReading: payload.meterReading,
        electricityUsed: payload.electricityUsed,
        amount: payload.amount,
        evidenceFile: payload.evidenceFile || undefined
      };
      if (payload.id) {
        await api.put(`/electricity/records/${payload.id}`, body);
      } else {
        await api.post("/electricity/records", body);
      }
    },
    onSuccess: () => {
      notifySuccess("电费记录已保存");
      closeRecordModal();
      queryClient.invalidateQueries({ queryKey: ["electricityRecords"] });
    },
    onError: () => notifyError("保存失败")
  });

  const recordDeleteMutation = useMutation({
    mutationFn: async (recordId: string) => {
      await api.delete(`/electricity/records/${recordId}`);
    },
    onSuccess: () => {
      notifySuccess("记录已删除");
      queryClient.invalidateQueries({ queryKey: ["electricityRecords"] });
    },
    onError: () => notifyError("删除失败")
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const response = await api.get<ArrayBuffer>("/electricity/records/export/excel", {
        params: {
          merchantId: recordMerchantId,
          startDate: dateFilter.startDate || undefined,
          endDate: dateFilter.endDate || undefined
        },
        responseType: "arraybuffer"
      });
      const disposition =
        (response.headers["content-disposition"] as string | undefined) ??
        (response.headers["Content-Disposition"] as string | undefined);
      const matched = disposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
      const filename = matched ? decodeURIComponent(matched[1]) : "electricity-records.xlsx";
      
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

  const closeMerchantModal = () => {
    setMerchantModalOpen(false);
    setEditingMerchant(null);
    setMerchantForm(defaultMerchantForm);
  };

  const openMerchantModal = (merchant?: ElectricityMerchant) => {
    if (merchant) {
      setEditingMerchant(merchant);
      setMerchantForm({
        id: merchant.id,
        communityId: merchant.communityId,
        name: merchant.name,
        price: merchant.price,
        contact: merchant.contact ?? "",
        phone: merchant.phone ?? "",
        billingCycle: merchant.billingCycle ?? ""
      });
    } else {
      setEditingMerchant(null);
      setMerchantForm(defaultMerchantForm);
    }
    setMerchantModalOpen(true);
  };

  const closeRecordModal = () => {
    setRecordModalOpen(false);
    setEditingRecord(null);
    setRecordForm(createDefaultRecordForm(recordMerchantId));
    setLastRecordHint(null);
    setMerchantSearch("");
    setMerchantDropdownOpen(false);
  };

  const openRecordModal = (record?: ElectricityRecord) => {
    if (record) {
      setEditingRecord(record);
      setRecordForm({
        id: record.id,
        merchantId: record.merchantId,
        recordDate: record.recordDate.slice(0, 10),
        meterReading: record.meterReading,
        electricityUsed: record.electricityUsed,
        amount: record.amount,
        evidenceFile: record.evidenceFile ?? ""
      });
      setLastRecordHint(null);
    } else {
      if (!recordMerchantId) {
        notifyError("请先选择商户");
        return;
      }
      const latest = records[0];
      setLastRecordHint(
        latest
          ? {
              reading: latest.meterReading,
              date: latest.recordDate.slice(0, 10)
            }
          : null
      );
      setEditingRecord(null);
      setRecordForm(createDefaultRecordForm(recordMerchantId));
    }
    setMerchantSearch("");
    setMerchantDropdownOpen(false);
    setRecordModalOpen(true);
  };

  const handleMerchantFormChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    const numericFields: Array<keyof MerchantFormState> = ["price"];
    setMerchantForm((prev) => ({
      ...prev,
      [name]: numericFields.includes(name as keyof MerchantFormState) ? Number(value) || 0 : value
    }));
  };

  const handleRecordFormChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;
    const numericFields: Array<keyof RecordFormState> = ["meterReading", "electricityUsed", "amount"];
    setRecordForm((prev) => {
      const nextValue = numericFields.includes(name as keyof RecordFormState) ? Number(value) || 0 : value;
      let nextState = {
        ...prev,
        [name]: nextValue
      } as RecordFormState;
      const nextMerchantId = name === "merchantId" ? (nextValue as string) : nextState.merchantId;
      const merchantPrice = merchantLookup.get(nextMerchantId)?.price ?? 0;
      if (name === "meterReading" && !editingRecord) {
        const previous = lastRecordHint?.reading ?? 0;
        const usage = Math.max(Number(nextValue) - previous, 0);
        nextState = {
          ...nextState,
          electricityUsed: usage,
          amount: roundCurrency(usage * merchantPrice)
        };
      } else if (name === "electricityUsed") {
        nextState = {
          ...nextState,
          amount: roundCurrency(Number(nextValue) * merchantPrice)
        };
      } else if (name === "merchantId") {
        nextState = {
          ...nextState,
          amount: roundCurrency(nextState.electricityUsed * merchantPrice)
        };
      }
      return nextState;
    });
  };

  const validateMerchantForm = () => {
    if (!merchantForm.communityId) {
      notifyError("请选择所属小区");
      return false;
    }
    if (!merchantForm.name.trim()) {
      notifyError("请填写商户名称");
      return false;
    }
    if (merchantForm.price < 0) {
      notifyError("电价不能为负数");
      return false;
    }
    if (merchantForm.phone && !/^1[3-9]\d{9}$/.test(merchantForm.phone)) {
      notifyError("请输入合法的11位手机号");
      return false;
    }
    return true;
  };

  const validateRecordForm = () => {
    if (!recordForm.merchantId) {
      notifyError("请选择商户");
      return false;
    }
    if (!recordForm.recordDate) {
      notifyError("请选择抄表日期");
      return false;
    }
    if (recordForm.electricityUsed < 0 || recordForm.amount < 0) {
      notifyError("用电量或电费不能为负数");
      return false;
    }
    return true;
  };

  const handleMerchantSubmit = () => {
    if (!validateMerchantForm()) return;
    merchantMutation.mutate(merchantForm);
  };

  const handleRecordSubmit = () => {
    if (!validateRecordForm()) return;
    recordMutation.mutate(recordForm);
  };

  const handleMerchantDelete = (merchantId: string) => {
    if (!window.confirm("确定删除该商户？删除后无法恢复")) return;
    merchantDeleteMutation.mutate(merchantId);
  };

  const handleRecordDelete = (recordId: string) => {
    if (!window.confirm("确定删除该记录？")) return;
    recordDeleteMutation.mutate(recordId);
  };

  const handleRecordMerchantChange = (value: string) => {
    setRecordMerchantId(value);
    setRecordPage(1);
  };

  const handleMerchantSelect = (merchantId: string) => {
    const syntheticEvent = { target: { name: "merchantId", value: merchantId } } as ChangeEvent<HTMLSelectElement>;
    handleRecordFormChange(syntheticEvent);
    setMerchantDropdownOpen(false);
    setMerchantSearch("");
  };

  useEffect(() => {
    if (merchantOptions.length === 0) {
      if (recordMerchantId) {
        setRecordMerchantId("");
        setRecordPage(1);
      }
      return;
    }
    const exists = merchantOptions.some((merchant) => merchant.id === recordMerchantId);
    if (!exists) {
      handleRecordMerchantChange(merchantOptions[0].id);
    }
  }, [merchantOptions, recordMerchantId]);

  useEffect(() => {
    if (!merchantDropdownOpen) return;
    const onClick = (event: MouseEvent) => {
      if (merchantDropdownRef.current && !merchantDropdownRef.current.contains(event.target as Node)) {
        setMerchantDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [merchantDropdownOpen]);

  const handleDateFilterChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setDateFilter((prev) => ({
      ...prev,
      [name]: value
    }));
    setRecordPage(1);
  };

  const currentRecordMerchant = recordMerchantId ? merchantLookup.get(recordMerchantId) : undefined;

  const renderRecordHint = () => {
    if (editingRecord || !lastRecordHint) return null;
    return (
      <p className="rounded-lg border border-dashed border-white/15 bg-white/5 px-3 py-2 text-xs text-slate-400">
        最近一次抄表：{lastRecordHint.date}，度数 {lastRecordHint.reading}。输入当前度数后，可根据差值自行计算本期用电与电费。
      </p>
    );
  };

  if (!isPropertyAdmin) {
    return <p className="text-slate-400">仅物业管理员可访问电费管理功能。</p>;
  }
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm uppercase tracking-widest text-slate-400">Electricity</p>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h2 className="text-2xl font-semibold">电费管理</h2>
          <div className="flex flex-wrap gap-2 rounded-full border border-white/10 bg-slate-900/50 p-1 text-sm">
            {TAB_ITEMS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-full px-4 py-1.5 font-medium transition ${
                  activeTab === tab.key ? "bg-brand text-brand-foreground shadow" : "text-slate-400 hover:text-white"
                }`}
                type="button"
                aria-pressed={activeTab === tab.key}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-sm text-slate-400">
          维护电价商户、登记用电记录、筛选导出电费数据，覆盖 PRD 中“选择小区”“搜索商户”“登记电费”“导出数据”等操作。
        </p>
      </header>

      {activeTab === "merchants" && (
        <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h3 className="text-xl font-semibold">电价商户</h3>
            <p className="text-sm text-slate-400">为各小区维护电价、联系人与结算周期。</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <input
              value={merchantKeyword}
              onChange={(event) => {
                setMerchantKeyword(event.target.value);
                setMerchantPage(1);
              }}
              placeholder="搜索商户..."
              className="w-40 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 outline-none focus:border-brand"
            />
            <select
              value={communityFilter}
              onChange={(event) => {
                setCommunityFilter(event.target.value);
                setMerchantPage(1);
              }}
              className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            >
              <option value="">全部小区</option>
              {communities.map((community) => (
                <option key={community.id} value={community.id}>
                  {community.name}
                </option>
              ))}
            </select>
            <button
              onClick={() => openMerchantModal()}
              className="rounded-lg bg-brand px-4 py-2 font-semibold text-brand-foreground hover:brightness-110"
            >
              新增商户
            </button>
          </div>
        </div>

        <div className="mt-4">
          <Table headers={merchantHeaders}>
            {merchantsLoading && (
              <tr>
                <td colSpan={merchantHeaders.length} className="px-4 py-4 text-center text-slate-400">
                  商户加载中...
                </td>
              </tr>
            )}
            {merchantsError && (
              <tr>
                <td colSpan={merchantHeaders.length} className="px-4 py-4 text-center text-red-400">
                  加载失败，请刷新重试
                </td>
              </tr>
            )}
            {!merchantsLoading && !merchantsError && merchants.length === 0 && (
              <tr>
                <td colSpan={merchantHeaders.length} className="px-4 py-4 text-center text-slate-400">
                  暂无商户数据
                </td>
              </tr>
            )}
            {merchants.map((merchant) => (
              <tr key={merchant.id}>
                <td className="px-4 py-3 font-medium">{merchant.name}</td>
                <td className="px-4 py-3 text-slate-300">{merchant.community?.name ?? "--"}</td>
                <td className="px-4 py-3">¥{merchant.price.toFixed(2)}</td>
                <td className="px-4 py-3">{merchant.contact ?? "--"}</td>
                <td className="px-4 py-3">{merchant.phone ?? "--"}</td>
                <td className="px-4 py-3">{merchant.billingCycle ?? "--"}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={`${tableActionButtonBase} bg-brand/15 text-brand hover:bg-brand/25`}
                      onClick={() => openMerchantModal(merchant)}
                    >
                      编辑
                    </button>
                    <button
                      className={`${tableActionButtonBase} bg-rose-500/15 text-rose-300 hover:bg-rose-500/25`}
                      onClick={() => handleMerchantDelete(merchant.id)}
                    >
                      删除
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>

          {merchantsMeta && merchantsMeta.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm text-slate-400">
              <p>
                第 {merchantsMeta.page}/{merchantsMeta.totalPages} 页，共 {merchantsMeta.total} 个商户
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setMerchantPage((prev) => Math.max(1, prev - 1))}
                  disabled={merchantPage === 1}
                  className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
                >
                  上一页
                </button>
                <button
                  onClick={() => setMerchantPage((prev) => Math.min(merchantsMeta.totalPages, prev + 1))}
                  disabled={merchantPage >= (merchantsMeta.totalPages ?? 1)}
                  className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
                >
                  下一页
                </button>
              </div>
            </div>
          )}
        </div>
        </div>
      )}
      {activeTab === "records" && (
        <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h3 className="text-xl font-semibold">电费记录</h3>
            <p className="text-sm text-slate-400">选择商户后可查看、登记、导出电费数据。</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <select
              value={recordMerchantId}
              onChange={(event) => handleRecordMerchantChange(event.target.value)}
              className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            >
              <option value="">选择商户</option>
              {merchantOptions.map((merchant) => (
                <option key={merchant.id} value={merchant.id}>
                  {merchant.name}（{merchant.community?.name ?? "--"}）
                </option>
              ))}
            </select>
            <input
              type="date"
              name="startDate"
              value={dateFilter.startDate}
              onChange={handleDateFilterChange}
              className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
            <span className="self-center text-slate-500">至</span>
            <input
              type="date"
              name="endDate"
              value={dateFilter.endDate}
              onChange={handleDateFilterChange}
              className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
            <button
              onClick={() => openRecordModal()}
              disabled={!recordMerchantId}
              className="rounded-lg bg-brand px-4 py-2 font-semibold text-brand-foreground hover:brightness-110 disabled:opacity-40"
            >
              登记电费
            </button>
            <button
              onClick={() => exportMutation.mutate()}
              disabled={!recordMerchantId || exportMutation.isPending}
              className="rounded-lg border border-white/20 px-4 py-2 font-semibold text-sm text-white disabled:opacity-40"
            >
              {exportMutation.isPending ? "导出中..." : "导出 Excel"}
            </button>
          </div>
        </div>

        <div className="mt-4">
          <Table headers={recordHeaders}>
            {!recordMerchantId && (
              <tr>
                <td colSpan={recordHeaders.length} className="px-4 py-6 text-center text-slate-400">
                  请选择商户后查看记录。
                </td>
              </tr>
            )}
            {recordMerchantId && recordsLoading && (
              <tr>
                <td colSpan={recordHeaders.length} className="px-4 py-4 text-center text-slate-400">
                  记录加载中...
                </td>
              </tr>
            )}
            {recordMerchantId && recordsError && (
              <tr>
                <td colSpan={recordHeaders.length} className="px-4 py-4 text-center text-red-400">
                  加载失败，请稍后再试
                </td>
              </tr>
            )}
            {recordMerchantId && !recordsLoading && !recordsError && records.length === 0 && (
              <tr>
                <td colSpan={recordHeaders.length} className="px-4 py-4 text-center text-slate-400">
                  该商户暂无记录
                </td>
              </tr>
            )}
            {records.map((record) => (
              <tr key={record.id}>
                <td className="px-4 py-3">{record.recordDate.slice(0, 10)}</td>
                <td className="px-4 py-3 font-medium">{record.merchant.name}</td>
                <td className="px-4 py-3 text-slate-300">{record.merchant.community?.name ?? "--"}</td>
                <td className="px-4 py-3">{record.meterReading}</td>
                <td className="px-4 py-3">{record.electricityUsed}</td>
                <td className="px-4 py-3">¥{record.amount.toFixed(2)}</td>
                <td className="px-4 py-3 text-slate-400">{record.evidenceFile ?? "--"}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={`${tableActionButtonBase} bg-brand/15 text-brand hover:bg-brand/25`}
                      onClick={() => openRecordModal(record)}
                    >
                      编辑
                    </button>
                    <button
                      className={`${tableActionButtonBase} bg-rose-500/15 text-rose-300 hover:bg-rose-500/25`}
                      onClick={() => handleRecordDelete(record.id)}
                    >
                      删除
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>

          {recordsMeta && recordsMeta.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm text-slate-400">
              <p>
                第 {recordsMeta.page}/{recordsMeta.totalPages} 页，共 {recordsMeta.total} 条记录
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setRecordPage((prev) => Math.max(1, prev - 1))}
                  disabled={recordPage === 1}
                  className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
                >
                  上一页
                </button>
                <button
                  onClick={() => setRecordPage((prev) => Math.min(recordsMeta.totalPages, prev + 1))}
                  disabled={recordPage >= (recordsMeta.totalPages ?? 1)}
                  className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
                >
                  下一页
                </button>
              </div>
            </div>
          )}
        </div>
        </div>
      )}
      <Modal open={merchantModalOpen} onClose={closeMerchantModal} title={editingMerchant ? "编辑商户" : "新增商户"}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-400">
            所属小区
            <select
              name="communityId"
              value={merchantForm.communityId}
              onChange={handleMerchantFormChange}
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
            商户名称
            <input
              name="name"
              value={merchantForm.name}
              onChange={handleMerchantFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            电价（元/度）
            <input
              type="number"
              min={0}
              step="0.01"
              name="price"
              value={merchantForm.price}
              onChange={handleMerchantFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            联系人
            <input
              name="contact"
              value={merchantForm.contact}
              onChange={handleMerchantFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            联系电话
            <input
              name="phone"
              value={merchantForm.phone}
              onChange={handleMerchantFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            结算周期
            <input
              name="billingCycle"
              value={merchantForm.billingCycle}
              onChange={handleMerchantFormChange}
              placeholder="如：每月 5 日"
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-3 text-sm">
          <button onClick={closeMerchantModal} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
            取消
          </button>
          <button
            onClick={handleMerchantSubmit}
            disabled={merchantMutation.isPending}
            className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-50"
          >
            {merchantMutation.isPending ? "保存中..." : "保存"}
          </button>
        </div>
      </Modal>
      <Modal open={recordModalOpen} onClose={closeRecordModal} title={editingRecord ? "编辑电费记录" : "登记电费"}>
        <div className="space-y-4">
          {!editingRecord && renderRecordHint()}
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-400">
              商户
              <div className="mt-1">
                {editingRecord ? (
                  <div className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white">
                    {selectedRecordMerchant ? `${selectedRecordMerchant.name}（${selectedRecordMerchant.community?.name ?? "--"}）` : "未选择商户"}
                  </div>
                ) : (
                  <div className="relative" ref={merchantDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setMerchantDropdownOpen((prev) => !prev)}
                      className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-left text-white outline-none focus:border-brand"
                    >
                      <span>
                        {selectedRecordMerchant ? `${selectedRecordMerchant.name}（${selectedRecordMerchant.community?.name ?? "--"}）` : "请选择商户"}
                      </span>
                      <svg
                        className={`h-4 w-4 transition ${merchantDropdownOpen ? "rotate-180" : ""}`}
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                      >
                        <path d="M6 8l4 4 4-4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                    {merchantDropdownOpen && (
                      <div className="absolute left-0 right-0 z-20 mt-1 rounded-lg border border-white/10 bg-slate-900 shadow-lg">
                        <div className="border-b border-white/10 px-3 py-2">
                          <input
                            autoFocus
                            type="text"
                            value={merchantSearch}
                            onChange={(event) => setMerchantSearch(event.target.value)}
                            placeholder="搜索商户名称、小区或联系人..."
                            className="w-full rounded-md border border-white/10 bg-slate-800 px-2 py-1.5 text-sm text-white outline-none focus:border-brand"
                          />
                        </div>
                        <div className="max-h-56 overflow-y-auto py-1">
                          {selectMerchantOptions.length === 0 && (
                            <p className="px-3 py-2 text-xs text-slate-400">暂无匹配的商户</p>
                          )}
                          {selectMerchantOptions.map((merchant) => (
                            <button
                              type="button"
                              key={merchant.id}
                              onClick={() => handleMerchantSelect(merchant.id)}
                              className="flex w-full flex-col items-start px-3 py-2 text-left hover:bg-slate-800"
                            >
                              <span className="text-sm font-medium text-white">{merchant.name}</span>
                              <span className="text-xs text-slate-400">
                                {merchant.community?.name ?? "--"} · {merchant.contact ?? "暂无联系人"} · {merchant.phone ?? "--"}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </label>
            {selectedRecordMerchant && (
              <div className="col-span-2 rounded-xl border border-white/10 bg-slate-900/40 px-4 py-3 text-xs text-slate-300">
                <p>
                  所属小区:<span className="ml-2 text-white">{selectedRecordMerchant.community?.name ?? "--"}</span>
                </p>
                <p className="mt-1">
                  联系人:<span className="ml-2 text-white">{selectedRecordMerchant.contact ?? "--"}</span>
                  <span className="ml-4">电话:</span>
                  <span className="ml-1 text-white">{selectedRecordMerchant.phone ?? "--"}</span>
                </p>
                <p className="mt-1">
                  当前电价
                  <span className="ml-2 text-white">{selectedRecordMerchant.price.toFixed(2)} 元/度</span>
                  {selectedRecordMerchant.billingCycle && (
                    <span className="ml-4 text-slate-400">结算周期 {selectedRecordMerchant.billingCycle}</span>
                  )}
                </p>
              </div>
            )}
            <label className="text-sm text-slate-400">
              抄表日期
              <input
                type="date"
                name="recordDate"
                value={recordForm.recordDate}
                onChange={handleRecordFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
            <label className="text-sm text-slate-400">
              当前电表度数
              <input
                type="number"
                min={0}
                step="0.01"
                name="meterReading"
                value={recordForm.meterReading}
                onChange={handleRecordFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
            <label className="text-sm text-slate-400">
              本期用电（度）
              <input
                type="number"
                min={0}
                step="0.01"
                name="electricityUsed"
                value={recordForm.electricityUsed}
                onChange={handleRecordFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
            <label className="text-sm text-slate-400">
              电费金额（元）
              <input
                type="number"
                min={0}
                step="0.01"
                name="amount"
                value={recordForm.amount}
                onChange={handleRecordFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
            <label className="text-sm text-slate-400">
              凭证备注（可选）
              <textarea
                name="evidenceFile"
                value={recordForm.evidenceFile}
                onChange={handleRecordFormChange}
                rows={2}
                placeholder="如票据编号、附件链接"
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              />
            </label>
          </div>
          {currentRecordMerchant && (
            <p className="text-xs text-slate-500">
              当前商户电价：¥{currentRecordMerchant.price.toFixed(2)} / 度，建议使用“（当前度数-上次度数）×电价”计算电费。
            </p>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-3 text-sm">
          <button onClick={closeRecordModal} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
            取消
          </button>
          <button
            onClick={handleRecordSubmit}
            disabled={recordMutation.isPending}
            className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-50"
          >
            {recordMutation.isPending ? "保存中..." : "保存"}
          </button>
        </div>
      </Modal>
    </section>
  );
};

export default ElectricityPage;
