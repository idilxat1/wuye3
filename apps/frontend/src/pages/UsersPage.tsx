import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { ChangeEvent, useState } from "react";
import { useAuthStore } from "../stores/auth";
import Modal from "../components/Modal";
import Table, { tableActionButtonBase } from "../components/Table";
import { notifyError, notifySuccess } from "../components/Notification";

type User = {
  id: string;
  username: string;
  name: string;
  phone?: string;
  role: "SYS_ADMIN" | "PROPERTY_ADMIN";
  status: "ACTIVE" | "DISABLED";
  companyId?: string | null;
  company?: { name: string };
};

type CompanyOption = { id: string; name: string };

type UsersResponse = {
  data: User[];
  meta: {
    total: number;
    page: number;
    size: number;
    totalPages: number;
  };
};

const defaultForm: Omit<User, "id" | "status"> = {
  username: "",
  name: "",
  phone: "",
  role: "SYS_ADMIN",
  companyId: null
};

const pageSize = 20;

const UsersPage = () => {
  const auth = useAuthStore();
  const queryClient = useQueryClient();
  const [keyword, setKeyword] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState(defaultForm);

  const { data: usersResponse, isLoading, error } = useQuery<UsersResponse>({
    queryKey: ["users", keyword, roleFilter, page],
    enabled: auth.user?.role === "SYS_ADMIN",
    queryFn: async () => {
      const res = await api.get<UsersResponse>("/users", {
        params: {
          keyword: keyword || undefined,
          role: roleFilter || undefined,
          page,
          size: pageSize
        }
      });
      return res.data;
    }
  });

  const { data: companiesOptions } = useQuery({
    queryKey: ["companies", "options"],
    queryFn: async () => {
      const res = await api.get<{ data: CompanyOption[] }>("/companies");
      return res.data.data;
    },
    enabled: modalOpen
  });

  const upsertMutation = useMutation({
    mutationFn: async (payload: Omit<User, "id" | "status"> & { id?: string }) => {
      if (payload.id) {
        await api.put(`/users/${payload.id}`, payload);
      } else {
        await api.post("/users", payload);
      }
    },
    onSuccess: () => {
      notifySuccess("用户信息已保存");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      closeModal();
    },
    onError: () => notifyError("保存失败")
  });

  const statusMutation = useMutation({
    mutationFn: async (user: User) => {
      const nextStatus = user.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
      await api.patch(`/users/${user.id}/status`, { status: nextStatus });
    },
    onSuccess: () => {
      notifySuccess("状态已更新");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: () => notifyError("状态更新失败")
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (userId: string) => api.patch(`/users/${userId}/reset-password`),
    onSuccess: () => notifySuccess("已生成默认密码：123456"),
    onError: () => notifyError("重置失败")
  });

  const openModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setForm({
        username: user.username,
        name: user.name,
        phone: user.phone ?? "",
        role: user.role,
        companyId: user.companyId ?? null
      });
    } else {
      setEditingUser(null);
      setForm(defaultForm);
    }
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  const handleFormChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = () => {
    if (!form.username || !form.name || !form.role) {
      notifyError("请填写必填字段");
      return;
    }
    if (form.role === "PROPERTY_ADMIN" && !form.companyId) {
      notifyError("物业管理员必须选择企业");
      return;
    }
    upsertMutation.mutate({
      ...form,
      id: editingUser?.id,
      companyId: form.role === "PROPERTY_ADMIN" ? form.companyId : null,
      phone: form.phone || undefined
    });
  };

  const users = usersResponse?.data ?? [];
  const meta = usersResponse?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const currentPage = meta?.page ?? page;
  const rowStartIndex = (currentPage - 1) * pageSize;

  if (auth.user?.role !== "SYS_ADMIN") {
    return <p className="text-slate-400">只有系统管理员可访问用户管理。</p>;
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">用户管理</h2>
          <p className="text-sm text-slate-400">创建系统/物业账号、重置密码、设置状态。</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="搜索用户..."
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-brand"
          />
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-brand"
          >
            <option value="">全部角色</option>
            <option value="SYS_ADMIN">系统管理员</option>
            <option value="PROPERTY_ADMIN">物业管理员</option>
          </select>
          <button
            onClick={() => openModal()}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:brightness-110"
          >
            新增用户
          </button>
        </div>
      </header>

      <Table headers={["序号", "用户名", "姓名", "角色", "电话", "所属企业", "状态", "操作"]}>
        {isLoading && (
          <tr>
            <td colSpan={8} className="px-4 py-4 text-center text-slate-400">
              加载中...
            </td>
          </tr>
        )}
        {error && (
          <tr>
            <td colSpan={8} className="px-4 py-4 text-center text-red-400">
              加载失败
            </td>
          </tr>
        )}
        {users.map((user, index) => (
          <tr key={user.id}>
            <td className="px-4 py-3 font-semibold text-slate-200">{rowStartIndex + index + 1}</td>
            <td className="px-4 py-3 text-sm font-medium text-white">{user.username}</td>
            <td className="px-4 py-3">{user.name}</td>
            <td className="px-4 py-3 text-slate-300">{user.role === "SYS_ADMIN" ? "系统管理员" : "物业管理员"}</td>
            <td className="px-4 py-3 text-slate-300">{user.phone ?? "--"}</td>
            <td className="px-4 py-3 text-slate-300">{user.company?.name ?? "--"}</td>
            <td className="px-4 py-3">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  user.status === "ACTIVE" ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-700 text-slate-300"
                }`}
              >
                {user.status === "ACTIVE" ? "启用" : "禁用"}
              </span>
            </td>
            <td className="px-4 py-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <button
                  className={`${tableActionButtonBase} bg-brand/15 text-brand hover:bg-brand/25`}
                  onClick={() => openModal(user)}
                >
                  编辑
                </button>
                <button
                  className={`${tableActionButtonBase} bg-amber-500/15 text-amber-300 hover:bg-amber-500/25`}
                  disabled={resetPasswordMutation.isPending}
                  onClick={() => resetPasswordMutation.mutate(user.id)}
                >
                  重置密码
                </button>
                <button
                  className={`${tableActionButtonBase} bg-slate-600/20 text-slate-200 hover:bg-slate-500/30`}
                  onClick={() => statusMutation.mutate(user)}
                >
                  {user.status === "ACTIVE" ? "禁用" : "启用"}
                </button>
              </div>
            </td>
          </tr>
        ))}
        {!isLoading && !error && users.length === 0 && (
          <tr>
            <td colSpan={8} className="px-4 py-4 text-center text-slate-400">
              暂无用户数据
            </td>
          </tr>
        )}
      </Table>

      <Modal open={modalOpen} onClose={closeModal} title={editingUser ? "编辑用户" : "新增用户"}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-400">
            用户名
            <input
              name="username"
              value={form.username}
              onChange={handleFormChange}
              disabled={!!editingUser}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand disabled:bg-slate-800"
            />
          </label>
          <label className="text-sm text-slate-400">
            姓名
            <input
              name="name"
              value={form.name}
              onChange={handleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            电话
            <input
              name="phone"
              value={form.phone}
              onChange={handleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="text-sm text-slate-400">
            角色
            <select
              name="role"
              value={form.role}
              onChange={handleFormChange}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            >
              <option value="SYS_ADMIN">系统管理员</option>
              <option value="PROPERTY_ADMIN">物业管理员</option>
            </select>
          </label>

          {form.role === "PROPERTY_ADMIN" && (
            <label className="text-sm text-slate-400">
              关联企业
              <select
                name="companyId"
                value={form.companyId ?? ""}
                onChange={handleFormChange}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
              >
                <option value="">请选择企业</option>
                {companiesOptions?.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            </label>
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

export default UsersPage;





