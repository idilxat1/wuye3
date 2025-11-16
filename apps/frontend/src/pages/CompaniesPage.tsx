import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { ChangeEvent, useState } from "react";
import { useAuthStore } from "../stores/auth";
import toast from "react-hot-toast";
import Modal from "../components/Modal";
import Table, { tableActionButtonBase } from "../components/Table";

type Company = {
  id: string;
  name: string;
  legalPerson: string;
  legalPhone: string;
  leader: string;
  leaderPhone: string;
  unifiedCode: string;
  hasParty: boolean;
  partyType?: "SINGLE" | "JOINT";
  partyMemberCount?: number;
};

const defaultForm: Omit<Company, "id"> = {
  name: "",
  legalPerson: "",
  legalPhone: "",
  leader: "",
  leaderPhone: "",
  unifiedCode: "",
  hasParty: false,
  partyType: "SINGLE",
  partyMemberCount: 0
};

const CompaniesPage = () => {
  const auth = useAuthStore();
  const queryClient = useQueryClient();
  const [keyword, setKeyword] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [form, setForm] = useState(defaultForm);

  const { data, isLoading, error } = useQuery({
    queryKey: ["companies", keyword],
    queryFn: async () => {
      const res = await api.get<{ data: Company[] }>("/companies", { params: { keyword } });
      return res.data.data;
    },
    enabled: auth.user?.role === "SYS_ADMIN"
  });

  const upsertMutation = useMutation({
    mutationFn: async (payload: Omit<Company, "id"> & { id?: string }) => {
      if (payload.id) {
        await api.put(`/companies/${payload.id}`, payload);
      } else {
        await api.post("/companies", payload);
      }
    },
    onSuccess: () => {
      toast.success("企业信息已保存");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      closeModal();
    },
    onError: () => toast.error("保存失败")
  });

  const openModal = (company?: Company) => {
    if (company) {
      setEditingCompany(company);
      setForm(company);
    } else {
      setEditingCompany(null);
      setForm(defaultForm);
    }
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  const handleFormChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const target = event.target;
    const { name, value } = target;
    const isCheckbox = target instanceof HTMLInputElement && target.type === "checkbox";
    const nextValue = isCheckbox ? target.checked : name === "partyMemberCount" ? Number(value) || 0 : value;
    setForm((prev) => ({
      ...prev,
      [name]: nextValue
    }));
  };

  const handleSubmit = () => {
    if (!form.name || !form.legalPerson || !form.legalPhone || !form.leader || !form.leaderPhone || !form.unifiedCode) {
      toast.error("请完整填写基础信息");
      return;
    }
    upsertMutation.mutate({
      ...form,
      id: editingCompany?.id,
      partyMemberCount: form.hasParty ? form.partyMemberCount : 0,
      partyType: form.hasParty ? form.partyType : undefined
    });
  };

  const companies = data ?? [];

  if (auth.user?.role !== "SYS_ADMIN") {
    return <p className="text-slate-400">只有系统管理员可访问企业管理。</p>;
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">企业管理</h2>
          <p className="text-sm text-slate-400">维护物业企业信息及党组织情况。</p>
        </div>
        <div className="flex gap-2">
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索企业..."
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-brand"
          />
          <button
            onClick={() => openModal()}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:brightness-110"
          >
            新增企业
          </button>
        </div>
      </header>
            <Table headers={["企业名称", "法人", "负责人", "统一社会信用代码", "党组织", "操作"]}>
        {isLoading && (
          <tr>
            <td colSpan={6} className="px-4 py-4 text-center text-slate-400">
              加载中...
            </td>
          </tr>
        )}
        {error && (
          <tr>
            <td colSpan={6} className="px-4 py-4 text-center text-red-400">
              加载失败
            </td>
          </tr>
        )}
        {companies.map((company) => (
          <tr key={company.id}>
            <td className="px-4 py-3 font-medium text-white">{company.name}</td>
            <td className="px-4 py-3 text-slate-300">{company.legalPerson}</td>
            <td className="px-4 py-3 text-slate-300">{company.leader}</td>
            <td className="px-4 py-3 text-slate-300">{company.unifiedCode}</td>
            <td className="px-4 py-3 text-slate-300">{company.hasParty ? "是" : "否"}</td>
            <td className="px-4 py-3">
              <button
                className={`${tableActionButtonBase} bg-brand/15 text-brand hover:bg-brand/25`}
                onClick={() => openModal(company)}
              >
                编辑
              </button>
            </td>
          </tr>
        ))}
        {!isLoading && !error && companies.length === 0 && (
          <tr>
            <td colSpan={6} className="px-4 py-4 text-center text-slate-400">
              暂无企业数据
            </td>
          </tr>
        )}
      </Table>

      <Modal open={modalOpen} onClose={closeModal} title={editingCompany ? "编辑企业" : "新增企业"}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-400">
            企业名称
            <input
              name="name"
              value={form.name}
              onChange={handleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            法人姓名
            <input
              name="legalPerson"
              value={form.legalPerson}
              onChange={handleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            法人电话
            <input
              name="legalPhone"
              value={form.legalPhone}
              onChange={handleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            负责人姓名
            <input
              name="leader"
              value={form.leader}
              onChange={handleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            负责人电话
            <input
              name="leaderPhone"
              value={form.leaderPhone}
              onChange={handleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            统一社会信用代码
            <input
              name="unifiedCode"
              value={form.unifiedCode}
              onChange={handleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-400">
            <input type="checkbox" name="hasParty" checked={form.hasParty} onChange={handleFormChange} />
            是否有党组织
          </label>
          {form.hasParty && (
            <>
              <label className="text-sm text-slate-400">
                党组织类型
                <select
                  name="partyType"
                  value={form.partyType}
                  onChange={handleFormChange}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                >
                  <option value="SINGLE">单独党支部</option>
                  <option value="JOINT">联合党支部</option>
                </select>
              </label>
              <label className="text-sm text-slate-400">
                党员数量
                <input
                  type="number"
                  min={0}
                  name="partyMemberCount"
                  value={form.partyMemberCount}
                  onChange={handleFormChange}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
                />
              </label>
            </>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-3 text-sm">
          <button onClick={closeModal} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={upsertMutation.isPending}
            className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-50"
          >
            {upsertMutation.isPending ? "保存中..." : "保存"}
          </button>
        </div>
      </Modal>
    </section>
  );
};

export default CompaniesPage;
