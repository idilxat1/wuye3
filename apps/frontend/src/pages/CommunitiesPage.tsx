﻿﻿﻿﻿﻿import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChangeEvent, useMemo, useState } from "react";
import { save } from '@tauri-apps/api/dialog';
import { writeBinaryFile } from '@tauri-apps/api/fs';
import api from "../lib/api";
import { useAuthStore } from "../stores/auth";
import Modal from "../components/Modal";
import Table, { tableActionButtonBase } from "../components/Table";
import { notifyError, notifySuccess } from "../components/Notification";

type Community = {
  id: string;
  name: string;
  companyId: string;
  company?: { id: string; name: string };
  totalHouses: number;
  actualHouses: number;
  parkingSpots?: number | null;
  elevators?: number | null;
  buildingCount?: number | null;
  ebikeCharging?: number | null;
  carCharging?: number | null;
  ebikeCount?: number | null;
  landArea?: number | null;
  buildingArea?: number | null;
  residentialArea?: number | null;
  commercialArea?: number | null;
  hasSecondaryWaterSupply?: boolean;
  isTransferElectricity?: boolean;
  hasOwnersCommittee?: boolean;
  ownersCommitteeMembers?: number | null;
  ownersCommitteeHasParty?: boolean;
  ownersCommitteePartyMembers?: number | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

type CommunitiesResponse = {
  data: Community[];
  meta: {
    total: number;
    page: number;
    size: number;
    totalPages: number;
  };
};

type CompanyOption = { id: string; name: string };
type NumberedCompanyOption = CompanyOption & { label: string };
type ExportParams = { keyword?: string; companyId?: string };

type FormState = {
  id?: string;
  name: string;
  companyId: string;
  totalHouses: number;
  actualHouses: number;
  parkingSpots: number;
  elevators: number;
  buildingCount: number;
  ebikeCharging: number;
  carCharging: number;
  ebikeCount: number;
  landArea: string;
  buildingArea: string;
  residentialArea: string;
  commercialArea: string;
  hasSecondaryWaterSupply: boolean;
  isTransferElectricity: boolean;
  hasOwnersCommittee: boolean;
  ownersCommitteeMembers: number;
  ownersCommitteeHasParty: boolean;
  ownersCommitteePartyMembers: number;
  address: string;
  latitude: string;
  longitude: string;
};

const defaultForm: FormState = {
  name: "",
  companyId: "",
  totalHouses: 0,
  actualHouses: 0,
  parkingSpots: 0,
  elevators: 0,
  buildingCount: 0,
  ebikeCharging: 0,
  carCharging: 0,
  ebikeCount: 0,
  landArea: "",
  buildingArea: "",
  residentialArea: "",
  commercialArea: "",
  hasSecondaryWaterSupply: false,
  isTransferElectricity: false,
  hasOwnersCommittee: false,
  ownersCommitteeMembers: 0,
  ownersCommitteeHasParty: false,
  ownersCommitteePartyMembers: 0,
  address: "",
  latitude: "",
  longitude: ""
};

const pageSize = 40;

const CommunitiesPage = () => {
  const auth = useAuthStore();
  const queryClient = useQueryClient();
  const isPropertyAdmin = auth.user?.role === "PROPERTY_ADMIN";
  const isSysAdmin = auth.user?.role === "SYS_ADMIN";

  const [keyword, setKeyword] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>({
    ...defaultForm,
    companyId: isPropertyAdmin ? auth.user?.companyId ?? "" : ""
  });
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">("create");
  const [deleteTarget, setDeleteTarget] = useState<Community | null>(null);
  const [actionsEnabled, setActionsEnabled] = useState(true);
  const communitiesQueryKey = ["communities", keyword, companyFilter, page] as const;
  const isReadOnly = modalMode === "view";
  const modalTitle = modalMode === "view" ? "查看小区" : form.id ? "编辑小区" : "新增小区";
  const baseInputClass =
    "mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand";
  const disabledClass = isReadOnly ? " cursor-not-allowed opacity-60" : "";
  const inputClassName = `${baseInputClass}${disabledClass}`;
  const checkboxClassName = `h-4 w-4 rounded border border-white/30 bg-slate-800 text-brand focus:ring-brand${disabledClass}`;

  const { data: companyOptions = [] } = useQuery({
    queryKey: ["companies", "options"],
    enabled: isSysAdmin,
    queryFn: async () => {
      const res = await api.get<{ data: CompanyOption[] }>("/companies", {
        params: { page: 1, size: 200 }
      });
      return res.data.data;
    }
  });

  const communitiesQuery = useQuery<CommunitiesResponse>({
    queryKey: communitiesQueryKey,
    enabled: !!auth.user,
    queryFn: async () => {
      const res = await api.get<CommunitiesResponse>("/communities", {
        params: {
          keyword: keyword || undefined,
          companyId: isSysAdmin && companyFilter ? companyFilter : undefined,
          page,
          size: pageSize
        }
      });
      return res.data;
    }
  });

  const { data: communitiesResponse, isLoading, error } = communitiesQuery;

  const communities: Community[] = useMemo(
    () => communitiesResponse?.data ?? [],
    [communitiesResponse]
  );
  const meta = communitiesResponse?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const canCreateCommunity = isPropertyAdmin && actionsEnabled;
  const canEditCommunity = isSysAdmin || (isPropertyAdmin && actionsEnabled);
  const canDeleteCommunity = isPropertyAdmin && actionsEnabled;

  const numberedCompanyOptions: NumberedCompanyOption[] = useMemo(() => {
    if (companyOptions.length) {
      return companyOptions.map((company, index) => ({
        ...company,
        label: `${index + 1}. ${company.name}`
      }));
    }
    const uniqueFromCommunities = new Map<string, string>();
    communities.forEach((community) => {
      if (community.company) {
        uniqueFromCommunities.set(community.company.id, community.company.name ?? "--");
      }
    });
    return Array.from(uniqueFromCommunities.entries()).map(([id, name], index) => ({
      id,
      name,
      label: `${index + 1}. ${name}`
    }));
  }, [companyOptions, communities]);

  const headers = useMemo(
    () => [
      "序号",
      "小区名称",
      "所属企业",
      "总户数",
      "实际户数",
      "停车位",
      "电梯数",
      "楼栋数",
      "电瓶车桩",
      "汽车桩",
      "电瓶车保有量",
      "二次供水",
      "转供电",
      "有业委会",
      "地址",
      "操作"
    ],
    []
  );

  const mutation = useMutation({
    mutationFn: async (payload: FormState) => {
      const optionalNumber = (value: string) => {
        const trimmed = value.trim();
        return trimmed ? Number(trimmed) : undefined;
      };
      const body = {
        name: payload.name,
        companyId: payload.companyId || undefined,
        totalHouses: payload.totalHouses,
        actualHouses: payload.actualHouses,
        parkingSpots: payload.parkingSpots,
        elevators: payload.elevators,
        buildingCount: payload.buildingCount,
        ebikeCharging: payload.ebikeCharging,
        carCharging: payload.carCharging,
        ebikeCount: payload.ebikeCount,
        landArea: optionalNumber(payload.landArea),
        buildingArea: optionalNumber(payload.buildingArea),
        residentialArea: optionalNumber(payload.residentialArea),
        commercialArea: optionalNumber(payload.commercialArea),
        hasSecondaryWaterSupply: payload.hasSecondaryWaterSupply,
        isTransferElectricity: payload.isTransferElectricity,
        hasOwnersCommittee: payload.hasOwnersCommittee,
        ownersCommitteeMembers: payload.hasOwnersCommittee ? payload.ownersCommitteeMembers : 0,
        ownersCommitteeHasParty: payload.hasOwnersCommittee ? payload.ownersCommitteeHasParty : false,
        ownersCommitteePartyMembers:
          payload.hasOwnersCommittee && payload.ownersCommitteeHasParty ? payload.ownersCommitteePartyMembers : 0,
        address: payload.address || undefined,
        latitude: payload.latitude || undefined,
        longitude: payload.longitude || undefined
      };

      if (payload.id) {
        await api.put(`/communities/${payload.id}`, body);
      } else {
        await api.post("/communities", body);
      }
    },
    onSuccess: () => {
      notifySuccess("小区信息已保存");
      setModalOpen(false);
      setForm({
        ...defaultForm,
        companyId: isPropertyAdmin ? auth.user?.companyId ?? "" : ""
      });
      queryClient.invalidateQueries({ queryKey: ["communities"] });
    },
    onError: () => notifyError("保存失败")
  });

  const removeMutation = useMutation({
    mutationFn: async (communityId: string) => {
      await api.delete(`/communities/${communityId}`);
      return communityId;
    },
    onMutate: async (communityId: string) => {
      await queryClient.cancelQueries({ queryKey: communitiesQueryKey });
      const previousData = queryClient.getQueryData<CommunitiesResponse>(communitiesQueryKey);
      if (previousData) {
        const updatedCommunities = previousData.data.filter((community) => community.id !== communityId);
        queryClient.setQueryData<CommunitiesResponse>(communitiesQueryKey, {
          ...previousData,
          data: updatedCommunities,
          meta: previousData.meta
            ? { ...previousData.meta, total: Math.max(previousData.meta.total - 1, 0) }
            : previousData.meta
        });
      }
      return { previousData };
    },
    onError: (_error, _communityId, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(communitiesQueryKey, context.previousData);
      }
      notifyError("删除失败");
    },
    onSuccess: () => {
      notifySuccess("小区已删除");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["communities"] });
      setDeleteTarget(null);
    }
  });

  const exportMutation = useMutation({
    mutationFn: async (params: ExportParams) => {
      const response = await api.get<ArrayBuffer>("/communities/export/excel", {
        params,
        responseType: "arraybuffer"
      });
      // 从响应头中获取文件名
      const contentDisposition = response.headers['content-disposition'] || response.headers['Content-Disposition'];
      let filename = `communities-${new Date().toISOString().split("T")[0]}.xlsx`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename\*?=[^"]*"?([^";]*)"?/);
        if (filenameMatch && filenameMatch[1]) {
          filename = decodeURIComponent(filenameMatch[1]);
        }
      }
      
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
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      return null;
    },
    onSuccess: (filePath) => {
      if (filePath) {
        notifySuccess(`文件已保存到: ${filePath}`);
      } else {
        notifySuccess("导出成功");
      }
    },
    onError: () => notifyError("导出失败")
  });

  const openModal = (community?: Community, mode: "create" | "edit" | "view" = "edit") => {
    if (community) {
      setForm({
        id: community.id,
        name: community.name,
        companyId: community.companyId,
        totalHouses: community.totalHouses,
        actualHouses: community.actualHouses,
        parkingSpots: community.parkingSpots ?? 0,
        elevators: community.elevators ?? 0,
        buildingCount: community.buildingCount ?? 0,
        ebikeCharging: community.ebikeCharging ?? 0,
        carCharging: community.carCharging ?? 0,
        ebikeCount: community.ebikeCount ?? 0,
        landArea:
          community.landArea !== null && community.landArea !== undefined ? String(community.landArea) : "",
        buildingArea:
          community.buildingArea !== null && community.buildingArea !== undefined ? String(community.buildingArea) : "",
        residentialArea:
          community.residentialArea !== null && community.residentialArea !== undefined
            ? String(community.residentialArea)
            : "",
        commercialArea:
          community.commercialArea !== null && community.commercialArea !== undefined
            ? String(community.commercialArea)
            : "",
        hasSecondaryWaterSupply: !!community.hasSecondaryWaterSupply,
        isTransferElectricity: !!community.isTransferElectricity,
        hasOwnersCommittee: !!community.hasOwnersCommittee,
        ownersCommitteeMembers: community.ownersCommitteeMembers ?? 0,
        ownersCommitteeHasParty: !!community.ownersCommitteeHasParty,
        ownersCommitteePartyMembers: community.ownersCommitteePartyMembers ?? 0,
        address: community.address ?? "",
        latitude:
          community.latitude !== null && community.latitude !== undefined
            ? String(community.latitude)
            : "",
        longitude:
          community.longitude !== null && community.longitude !== undefined
            ? String(community.longitude)
            : ""
      });
      setModalMode(mode);
    } else {
      setForm({
        ...defaultForm,
        companyId: isPropertyAdmin ? auth.user?.companyId ?? "" : ""
      });
      setModalMode("create");
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setModalMode("create");
    setForm({
      ...defaultForm,
      companyId: isPropertyAdmin ? auth.user?.companyId ?? "" : ""
    });
  };

  const handleFormChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;
    const numericFields: Array<keyof FormState> = [
      "totalHouses",
      "actualHouses",
      "parkingSpots",
      "elevators",
      "buildingCount",
      "ebikeCharging",
      "carCharging",
      "ebikeCount",
      "ownersCommitteeMembers",
      "ownersCommitteePartyMembers"
    ];
    const decimalFields: Array<keyof FormState> = ["landArea", "buildingArea", "residentialArea", "commercialArea"];

    if (numericFields.includes(name as keyof FormState)) {
      setForm((prev) => ({
        ...prev,
        [name]: Number(value) || 0
      }));
    } else if (decimalFields.includes(name as keyof FormState)) {
      setForm((prev) => ({
        ...prev,
        [name]: value
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = () => {
    if (!form.name.trim()) {
      notifyError("请填写小区名称");
      return;
    }
    if (isSysAdmin && !form.companyId) {
      notifyError("请选择所属企业");
      return;
    }
    if (form.actualHouses > form.totalHouses) {
      notifyError("实际户数不能大于总户数");
      return;
    }
    if (form.hasOwnersCommittee && form.ownersCommitteeMembers <= 0) {
      notifyError("请填写业委会人数");
      return;
    }
    if (form.hasOwnersCommittee && form.ownersCommitteeHasParty && form.ownersCommitteePartyMembers < 0) {
      notifyError("请填写正确的业委会党员数");
      return;
    }
    mutation.mutate(form);
  };

  const openDeleteModal = (community: Community) => {
    setDeleteTarget(community);
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    removeMutation.mutate(deleteTarget.id);
  };

  const closeDeleteModal = () => {
    if (removeMutation.isPending) return;
    setDeleteTarget(null);
  };

  const handleKeywordChange = (value: string) => {
    setKeyword(value);
    setPage(1);
  };

  const handleFilterChange = (value: string) => {
    setCompanyFilter(value);
    setPage(1);
  };

  const currentPageNumber = meta?.page ?? page;
  const rowStartIndex = (currentPageNumber - 1) * pageSize;

  const handleExport = () => {
    const params: ExportParams = {
      keyword: keyword || undefined
    };
    if (isSysAdmin && companyFilter) {
      params.companyId = companyFilter;
    }
    exportMutation.mutate(params);
  };

  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">小区管理</h2>
          <p className="text-sm text-slate-400">
            {isPropertyAdmin ? "维护本企业小区信息、户数与设施情况" : "查看各物业企业已录入的小区信息"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={keyword}
            onChange={(event) => handleKeywordChange(event.target.value)}
            placeholder="搜索小区..."
            className="w-48 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-brand"
          />
          <button
            onClick={handleExport}
            disabled={exportMutation.isPending}
            className="rounded-lg border border-white/15 px-4 py-2 text-sm text-white transition hover:bg-white/10 disabled:opacity-50"
          >
            {exportMutation.isPending ? "导出中..." : "导出 Excel"}
          </button>
          {canCreateCommunity && (
            <button
              onClick={() => openModal(undefined, "create")}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:brightness-110"
            >
              新增小区
            </button>
          )}
          {isPropertyAdmin && (
            <button
              onClick={() => setActionsEnabled((prev) => !prev)}
              className="rounded-lg border border-white/15 px-4 py-2 text-sm text-white hover:bg-white/10"
            >
              {actionsEnabled ? "禁用新增/编辑/删除" : "启用新增/编辑/删除"}
            </button>
          )}
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
        {isSysAdmin && (
          <select
            value={companyFilter}
            onChange={(event) => handleFilterChange(event.target.value)}
            className="min-w-[220px] rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
          >
            <option value="">全部企业</option>
            {numberedCompanyOptions.map((company) => (
              <option key={company.id} value={company.id}>
                {company.label}
              </option>
            ))}
          </select>
        )}
        {meta && <span>共 {meta.total} 条记录</span>}
      </div>

      <Table headers={headers}>
        {isLoading && (
          <tr>
            <td colSpan={headers.length} className="px-4 py-4 text-center text-slate-400">
              加载中...
            </td>
          </tr>
        )}
        {error && (
          <tr>
            <td colSpan={headers.length} className="px-4 py-4 text-center text-red-400">
              加载失败，请稍后再试
            </td>
          </tr>
        )}
        {!isLoading && !error && communities.length === 0 && (
          <tr>
            <td colSpan={headers.length} className="px-4 py-4 text-center text-slate-400">
              暂无小区数据
            </td>
          </tr>
        )}
        {communities.map((community, index) => (
          <tr key={community.id}>
            <td className="px-4 py-3 text-slate-400">{rowStartIndex + index + 1}</td>
            <td className="px-4 py-3 font-medium">{community.name}</td>
            <td className="px-4 py-3 text-slate-300">{community.company?.name ?? "-"}</td>
            <td className="px-4 py-3">{community.totalHouses}</td>
            <td className="px-4 py-3">{community.actualHouses}</td>
            <td className="px-4 py-3">{community.parkingSpots ?? "-"}</td>
            <td className="px-4 py-3">{community.elevators ?? "-"}</td>
            <td className="px-4 py-3">{community.buildingCount ?? "-"}</td>
            <td className="px-4 py-3">{community.ebikeCharging ?? "-"}</td>
            <td className="px-4 py-3">{community.carCharging ?? "-"}</td>
            <td className="px-4 py-3">{community.ebikeCount ?? "-"}</td>
            <td className="px-4 py-3">{community.hasSecondaryWaterSupply ? "是" : "否"}</td>
            <td className="px-4 py-3">{community.isTransferElectricity ? "是" : "否"}</td>
            <td className="px-4 py-3">{community.hasOwnersCommittee ? "是" : "否"}</td>
            <td className="px-4 py-3 text-slate-400" title={community.address ?? "--"}>
              {community.address ?? "--"}
            </td>
                <td className="px-4 py-3">
                  {canEditCommunity ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        className={`${tableActionButtonBase} bg-slate-600/20 text-slate-100 hover:bg-slate-600/40`}
                        onClick={() => openModal(community, "view")}
                      >
                        查看
                      </button>
                      {canEditCommunity && (
                        <button
                          className={`${tableActionButtonBase} bg-brand/15 text-brand hover:bg-brand/25`}
                          onClick={() => openModal(community, "edit")}
                        >
                          编辑
                        </button>
                      )}
                      {canDeleteCommunity && (
                        <button
                          className={`${tableActionButtonBase} bg-rose-500/15 text-rose-300 hover:bg-rose-500/25`}
                          disabled={removeMutation.isPending}
                          onClick={() => openDeleteModal(community)}
                        >
                          删除
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      className={`${tableActionButtonBase} bg-slate-600/20 text-slate-100 hover:bg-slate-600/40`}
                      onClick={() => openModal(community, "view")}
                    >
                      查看
                    </button>
                  )}
                </td>
          </tr>
        ))}
      </Table>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-400">
          <p>
            第 {meta.page} / {meta.totalPages} 页
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              disabled={page === 1}
              className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
            >
              上一页
            </button>
            <button
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={page >= totalPages}
              className="rounded-full border border-white/15 px-4 py-2 disabled:opacity-40"
            >
              下一页
            </button>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={closeModal} title={modalTitle}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <label className="text-sm text-slate-400">
            小区名称
            <input
              name="name"
              value={form.name}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          {isSysAdmin && (
            <label className="text-sm text-slate-400">
              所属企业
              <select
                name="companyId"
                value={form.companyId}
                onChange={handleFormChange}
                className={inputClassName}
                disabled={isReadOnly}
              >
                <option value="">请选择企业</option>
                {numberedCompanyOptions.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="text-sm text-slate-400">
            总户数
            <input
              type="number"
              min={0}
              name="totalHouses"
              value={form.totalHouses}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            实际户数
            <input
              type="number"
              min={0}
              name="actualHouses"
              value={form.actualHouses}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            车位数
            <input
              type="number"
              min={0}
              name="parkingSpots"
              value={form.parkingSpots}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            电梯数
            <input
              type="number"
              min={0}
              name="elevators"
              value={form.elevators}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            楼栋数
            <input
              type="number"
              min={0}
              name="buildingCount"
              value={form.buildingCount}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            电瓶车充电桩数
            <input
              type="number"
              min={0}
              name="ebikeCharging"
              value={form.ebikeCharging}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            汽车充电桩数
            <input
              type="number"
              min={0}
              name="carCharging"
              value={form.carCharging}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            电瓶车保有量
            <input
              type="number"
              min={0}
              name="ebikeCount"
              value={form.ebikeCount}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="sm:col-span-2 xl:col-span-3 text-sm text-slate-400">
            地址
            <textarea
              name="address"
              value={form.address}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
              rows={2}
            />
          </label>
          <label className="text-sm text-slate-400">
            小区用地面积(㎡)
            <input
              type="number"
              min={0}
              step="0.01"
              name="landArea"
              value={form.landArea}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            建筑面积(㎡)
            <input
              type="number"
              min={0}
              step="0.01"
              name="buildingArea"
              value={form.buildingArea}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            住宅面积(㎡)
            <input
              type="number"
              min={0}
              step="0.01"
              name="residentialArea"
              value={form.residentialArea}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            商铺面积(㎡)
            <input
              type="number"
              min={0}
              step="0.01"
              name="commercialArea"
              value={form.commercialArea}
              onChange={handleFormChange}
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            纬度
            <input
              name="latitude"
              value={form.latitude}
              onChange={handleFormChange}
              placeholder="例：31.2304"
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <label className="text-sm text-slate-400">
            经度
            <input
              name="longitude"
              value={form.longitude}
              onChange={handleFormChange}
              placeholder="例：121.4737"
              className={inputClassName}
              disabled={isReadOnly}
            />
          </label>
          <div className="sm:col-span-2 xl:col-span-3 flex flex-wrap gap-6 text-sm text-slate-400">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className={checkboxClassName}
                checked={form.hasSecondaryWaterSupply}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, hasSecondaryWaterSupply: event.target.checked }))
                }
                disabled={isReadOnly}
              />
              <span>是否二次供水</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className={checkboxClassName}
                checked={form.isTransferElectricity}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, isTransferElectricity: event.target.checked }))
                }
                disabled={isReadOnly}
              />
              <span>是否转供电</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className={checkboxClassName}
                checked={form.hasOwnersCommittee}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setForm((prev) => ({
                    ...prev,
                    hasOwnersCommittee: checked,
                    ownersCommitteeMembers: checked ? Math.max(prev.ownersCommitteeMembers, 1) : 0,
                    ownersCommitteeHasParty: checked ? prev.ownersCommitteeHasParty : false,
                    ownersCommitteePartyMembers: checked ? prev.ownersCommitteePartyMembers : 0
                  }));
                }}
                disabled={isReadOnly}
              />
              <span>是否有业委会</span>
            </label>
          </div>
          {form.hasOwnersCommittee && (
            <>
              <label className="text-sm text-slate-400">
                业委会人数
                <input
                  type="number"
                  min={1}
                  name="ownersCommitteeMembers"
                  value={form.ownersCommitteeMembers}
                  onChange={handleFormChange}
                  className={inputClassName}
                  disabled={isReadOnly}
                />
              </label>
              <div className="sm:col-span-2 xl:col-span-3 flex items-center gap-2 text-sm text-slate-400">
                <input
                  type="checkbox"
                  className={checkboxClassName}
                  checked={form.ownersCommitteeHasParty}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setForm((prev) => ({
                      ...prev,
                      ownersCommitteeHasParty: checked,
                      ownersCommitteePartyMembers: checked ? prev.ownersCommitteePartyMembers : 0
                    }));
                  }}
                  disabled={isReadOnly}
                />
                <span>业委会是否设立党支部</span>
              </div>
              {form.ownersCommitteeHasParty && (
                <label className="text-sm text-slate-400">
                  业委会党员数
                  <input
                    type="number"
                    min={0}
                    name="ownersCommitteePartyMembers"
                    value={form.ownersCommitteePartyMembers}
                    onChange={handleFormChange}
                    className={inputClassName}
                    disabled={isReadOnly}
                  />
                </label>
              )}
            </>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-3 text-sm">
          {isReadOnly ? (
            <button onClick={closeModal} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
              关闭
            </button>
          ) : (
            <>
              <button onClick={closeModal} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
                取消
              </button>
              <button
                onClick={handleSubmit}
                disabled={mutation.isPending}
                className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-50"
              >
                {mutation.isPending ? "保存中..." : "保存"}
              </button>
            </>
          )}
        </div>
      </Modal>
      <Modal open={!!deleteTarget} onClose={closeDeleteModal} title="确认删除小区">
        <p className="text-sm text-slate-300">
          确定要删除小区「{deleteTarget?.name ?? "--"}」吗？删除后将无法恢复。
        </p>
        <div className="mt-6 flex justify-end gap-3 text-sm">
          <button
            onClick={closeDeleteModal}
            disabled={removeMutation.isPending}
            className="rounded-full border border-white/20 px-4 py-2 text-slate-300 disabled:opacity-50"
          >
            取消
          </button>
          <button
            onClick={handleDeleteConfirm}
            disabled={removeMutation.isPending}
            className="rounded-full bg-rose-500/80 px-5 py-2 font-semibold text-white disabled:opacity-50"
          >
            {removeMutation.isPending ? "删除中..." : "确认删除"}
          </button>
        </div>
      </Modal>
    </section>
  );
};

export default CommunitiesPage;

