import { Link, Outlet, useRouter } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import Modal from "./Modal";
import { notifyError, notifySuccess } from "./Notification";
import api from "../lib/api";
import { useAuthStore } from "../stores/auth";

type NavRole = "SYS_ADMIN" | "PROPERTY_ADMIN";

const navIcon = (path: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5">
    <path d={path} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const NAV_ICONS: Record<string, ReactNode> = {
  dashboard: navIcon("M3 12l9-8 9 8v9H3v-9zM9 21v-6h6v6"),
  companies: navIcon("M4 20V8l8-5 8 5v12M9 21v-6h6v6"),
  users: navIcon("M15 12a3 3 0 10-6 0m9-6a3 3 0 11-6 0m9 13v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1"),
  communities: navIcon("M4 12l8-6 8 6v8H4v-8z"),
  rectifications: navIcon("M5 5h14v4H5V5zm0 6h14v8H5v-8zm7 2l-3 4h6l-3-4z"),
  electricity: navIcon("M11 3L6 14h5v7l7-13h-5l.01-5z"),
  fees: navIcon("M4 7h16v10H4V7zm8-4v4m0 10v4m-6-6h12"),
  logs: navIcon("M5 5h14v14H5V5zm4 3h6m-6 4h6m-6 4h4"),
  maintenance: navIcon("M4 7h3l1-2h8l1 2h3v12H4V7zm8 3a4 4 0 100 8 4 4 0 000-8zm0 2a2 2 0 110 4 2 2 0 010-4z"),
  settings: navIcon(
    "M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l1.8-1.4-1.5-2.6-2.1.85c-.5-.38-1.05-.68-1.65-.9L15.3 4h-3.6l-.39 2.91c-.6.22-1.15.52-1.65.9l-2.1-.85-1.5 2.6 1.8 1.4c-.04.31-.06.63-.06.94s.02.63.06.94l-1.8 1.4 1.5 2.6 2.1-.85c.5.38 1.05.68 1.65.9L11.7 20h3.6l.39-2.91c.6-.22 1.15-.52 1.65-.9l2.1.85 1.5-2.6-1.8-1.4zM12 14.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z"
  )
};

type NavItem = {
  label: string;
  to: string;
  icon: keyof typeof NAV_ICONS;
  roles: NavRole[];
};

const NAV_ITEMS: NavItem[] = [
  { label: "仪表盘", to: "/", icon: "dashboard", roles: ["SYS_ADMIN", "PROPERTY_ADMIN"] },
  { label: "企业管理", to: "/companies", icon: "companies", roles: ["SYS_ADMIN"] },
  { label: "用户管理", to: "/users", icon: "users", roles: ["SYS_ADMIN"] },
  { label: "小区管理", to: "/communities", icon: "communities", roles: ["SYS_ADMIN", "PROPERTY_ADMIN"] },
  { label: "整改通知", to: "/rectifications", icon: "rectifications", roles: ["SYS_ADMIN", "PROPERTY_ADMIN"] },
  { label: "电费管理", to: "/electricity", icon: "electricity", roles: ["PROPERTY_ADMIN"] },
  { label: "物业费管理", to: "/fees", icon: "fees", roles: ["PROPERTY_ADMIN"] },
  { label: "操作日志", to: "/logs", icon: "logs", roles: ["SYS_ADMIN"] },
  { label: "数据库维护", to: "/maintenance", icon: "maintenance", roles: ["SYS_ADMIN"] },
  { label: "系统设置", to: "/system-settings", icon: "settings", roles: ["SYS_ADMIN"] }
];

type PasswordFormState = {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
};

const defaultPasswordForm: PasswordFormState = {
  oldPassword: "",
  newPassword: "",
  confirmPassword: ""
};

type SessionItem = {
  tokenId: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
};

const formatDateTime = (value: string) => new Date(value).toLocaleString("zh-CN", { hour12: false });

type AlertSample = {
  id: string;
  name: string;
  dueDate?: string;
};

type AlertItem = {
  id: string;
  category: "RECTIFICATION" | "FEE";
  severity: "critical" | "warning";
  title: string;
  description: string;
  count: number;
  actionPath: string;
  samples: AlertSample[];
};

const ALERT_COLORS: Record<AlertItem["severity"], string> = {
  critical: "border-red-400/60 bg-red-500/10",
  warning: "border-amber-400/60 bg-amber-500/10"
};

type AlertsResponse = {
  total: number;
  alerts: AlertItem[];
};

const ALERT_CATEGORY_LABELS: Record<AlertItem["category"], string> = {
  RECTIFICATION: "整改通知",
  FEE: "物业费"
};

const Shell = () => {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [passwordForm, setPasswordForm] = useState<PasswordFormState>(defaultPasswordForm);

  const menu = NAV_ITEMS.filter((item) => item.roles.includes(user?.role ?? "SYS_ADMIN"));

  const handleLogout = async () => {
    await logout();
    router.navigate({ to: "/login" });
  };

  const handleAlertNavigate = (path: string) => {
    setAlertsModalOpen(false);
    router.navigate({ to: path });
  };

  const passwordMutation = useMutation({
    mutationFn: async () => api.patch("/auth/password", passwordForm),
    onSuccess: async () => {
      notifySuccess("密码修改成功，请重新登录");
      setPasswordModalOpen(false);
      setPasswordForm(defaultPasswordForm);
      await handleLogout();
    },
    onError: () => notifyError("修改密码失败，请稍后再试")
  });

  const handlePasswordSubmit = () => {
    if (!passwordForm.oldPassword.trim() || !passwordForm.newPassword.trim()) {
      notifyError("请完整填写密码信息");
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      notifyError("新密码长度至少 6 位");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      notifyError("两次输入的新密码不一致");
      return;
    }
    passwordMutation.mutate();
  };

  const sessionsQuery = useQuery({
    queryKey: ["auth", "sessions"],
    enabled: sessionModalOpen,
    queryFn: async () => {
      const { data } = await api.get<SessionItem[]>("/auth/sessions");
      return data;
    }
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async (tokenId: string) => api.delete(`/auth/sessions/${tokenId}`),
    onSuccess: async () => {
      notifySuccess("会话已注销");
      await sessionsQuery.refetch();
    },
    onError: () => notifyError("注销失败，请稍后再试")
  });

  const activeSessions = useMemo(() => sessionsQuery.data ?? [], [sessionsQuery.data]);
  const alertsQuery = useQuery({
    queryKey: ["alerts"],
    enabled: !!user,
    refetchInterval: 60000,
    queryFn: async () => {
      const { data } = await api.get<AlertsResponse>("/stats/alerts");
      return data;
    }
  });
  const alerts = alertsQuery.data?.alerts ?? [];
  const showSidebarLabels = !sidebarCollapsed;
  const collapseIconPath = sidebarCollapsed ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7";
  const toggleSidebar = () => setSidebarCollapsed((prev) => !prev);

  return (
    <div className="flex min-h-screen bg-slate-950 text-white">
      <aside
        className={`sticky top-0 hidden h-screen flex-shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-slate-900/70 backdrop-blur md:flex ${
          sidebarCollapsed ? "w-20 p-4" : "w-64 p-6"
        }`}
      >
        <div
          className={`mb-6 ${
            sidebarCollapsed ? "flex flex-col items-center gap-3" : "flex items-start justify-between gap-3"
          }`}
        >
          {showSidebarLabels ? (
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Property OPS</p>
              <h1 className="mt-2 text-2xl font-semibold text-white">物业运营平台</h1>
              <p className="mt-1 text-xs text-slate-400">聚焦企业、小区与整改的全流程管控。</p>
            </div>
          ) : (
            <div className="text-base font-semibold uppercase tracking-[0.35em] text-white">OPS</div>
          )}
          <button
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? "展开侧边栏" : "折叠侧边栏"}
            title={sidebarCollapsed ? "展开侧边栏" : "折叠侧边栏"}
            className={`rounded-full border border-white/15 text-slate-300 transition hover:bg-white/10 hover:text-white ${
              sidebarCollapsed ? "flex w-full items-center justify-center gap-2 px-3 py-2" : "p-2"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.6}>
              <path d={collapseIconPath} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <nav className={`flex flex-col gap-1 text-sm ${sidebarCollapsed ? "items-center" : ""}`}>
          {menu.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              title={item.label}
              className={`w-full rounded-lg py-2 text-slate-300 transition hover:bg-white/5 ${
                sidebarCollapsed ? "px-2" : "px-3"
              }`}
              activeProps={{
                className: "bg-gradient-to-r from-brand/80 to-brand text-white shadow-lg shadow-brand/30 hover:bg-brand"
              }}
            >
              <div className={`flex items-center gap-3 ${sidebarCollapsed ? "justify-center" : ""}`}>
                <span className="text-white/80">{NAV_ICONS[item.icon]}</span>
                {showSidebarLabels && <span className="font-medium tracking-wide">{item.label}</span>}
              </div>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/5 bg-slate-950/80 px-6 py-4 backdrop-blur">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-500">Control Center</p>
            <p className="text-sm text-slate-300">欢迎回来，{user?.name ?? user?.username ?? "用户"}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <button
              onClick={() => setAlertsModalOpen(true)}
              className="relative rounded-full border border-white/20 px-4 py-2 text-white transition hover:bg-white/10"
            >
              风险提醒
              {alerts.length > 0 && (
                <span className="absolute -right-2 -top-2 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 text-xs font-semibold text-white">
                  {alerts.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setPasswordModalOpen(true)}
              className="rounded-full border border-white/20 px-4 py-2 text-white transition hover:bg-white/10"
            >
              修改密码
            </button>
            <button
              onClick={() => setSessionModalOpen(true)}
              className="rounded-full border border-white/20 px-4 py-2 text-white transition hover:bg-white/10"
            >
              会话管理
            </button>
            <button
              onClick={handleLogout}
              className="rounded-full border border-white/20 px-4 py-2 text-white transition hover:bg-white/10"
            >
              退出登录
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6">
          <Outlet />
        </main>
      </div>

      <Modal open={passwordModalOpen} onClose={() => setPasswordModalOpen(false)} title="修改密码">
        <div className="space-y-4 text-sm text-slate-200">
          <label className="block text-xs uppercase tracking-wide text-slate-400">
            旧密码
            <input
              type="password"
              autoComplete="current-password"
              value={passwordForm.oldPassword}
              onChange={(event) => setPasswordForm((prev) => ({ ...prev, oldPassword: event.target.value }))}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="block text-xs uppercase tracking-wide text-slate-400">
            新密码
            <input
              type="password"
              autoComplete="new-password"
              value={passwordForm.newPassword}
              onChange={(event) => setPasswordForm((prev) => ({ ...prev, newPassword: event.target.value }))}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <label className="block text-xs uppercase tracking-wide text-slate-400">
            确认新密码
            <input
              type="password"
              autoComplete="new-password"
              value={passwordForm.confirmPassword}
              onChange={(event) => setPasswordForm((prev) => ({ ...prev, confirmPassword: event.target.value }))}
              className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand"
            />
          </label>
          <p className="text-xs text-slate-500">密码修改成功后需要重新登录账号。</p>
        </div>
        <div className="mt-6 flex justify-end gap-3 text-sm">
          <button onClick={() => setPasswordModalOpen(false)} className="rounded-full border border-white/20 px-4 py-2 text-slate-300">
            取消
          </button>
          <button
            onClick={handlePasswordSubmit}
            disabled={passwordMutation.isPending}
            className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-foreground disabled:opacity-60"
          >
            {passwordMutation.isPending ? "提交中..." : "保存"}
          </button>
        </div>
      </Modal>

      <Modal open={sessionModalOpen} onClose={() => setSessionModalOpen(false)} title="会话管理">
        {sessionsQuery.isLoading && <p className="text-sm text-slate-400">正在获取会话信息...</p>}
        {sessionsQuery.error && !sessionsQuery.isLoading && (
          <p className="text-sm text-red-400">会话列表加载失败，请稍后再试。</p>
        )}
        {!sessionsQuery.isLoading && !sessionsQuery.error && (
          <div className="space-y-4 text-sm text-slate-200">
            {activeSessions.length === 0 ? (
              <p className="text-center text-slate-500">当前没有其它登录会话。</p>
            ) : (
              <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-slate-900/50">
                {activeSessions.map((session) => (
                  <li key={session.tokenId} className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-medium text-white">登录时间：{formatDateTime(session.createdAt)}</p>
                      <p className="text-xs text-slate-500">到期时间：{formatDateTime(session.expiresAt)}</p>
                    </div>
                    <button
                      onClick={() => revokeSessionMutation.mutate(session.tokenId)}
                      disabled={revokeSessionMutation.isPending}
                      className="rounded-full border border-white/20 px-4 py-1 text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {revokeSessionMutation.isPending ? "处理中..." : "注销会话"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-slate-500">注销会话后，对应设备需要重新登录才能继续使用平台。</p>
          </div>
        )}
      </Modal>

      <Modal open={alertsModalOpen} onClose={() => setAlertsModalOpen(false)} title="风险提醒">
        {alertsQuery.isLoading && <p className="text-sm text-slate-400">提醒信息加载中...</p>}
        {alertsQuery.error && !alertsQuery.isLoading && <p className="text-sm text-red-400">提醒加载失败，请稍后再试。</p>}
        {!alertsQuery.isLoading && !alertsQuery.error && (
          <div className="space-y-4">
            {alerts.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/15 bg-white/5 px-4 py-6 text-center text-sm text-slate-500">
                暂无待处理提醒
              </p>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`rounded-2xl border border-white/10 ${ALERT_COLORS[alert.severity]} p-4`}
                >
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-sm uppercase tracking-wide text-slate-400">
                        {ALERT_CATEGORY_LABELS[alert.category]}
                      </p>
                      <h3 className="text-lg font-semibold text-white">{alert.title}</h3>
                      <p className="text-sm text-slate-300">{alert.description}</p>
                    </div>
                    <button
                      onClick={() => handleAlertNavigate(alert.actionPath)}
                      className="rounded-full border border-white/30 px-3 py-1 text-sm text-white transition hover:bg-white/10"
                    >
                      前往处理
                    </button>
                  </div>
                  {alert.samples.length > 0 && (
                    <ul className="mt-3 space-y-2 rounded-2xl border border-white/10 bg-black/20 p-3 text-sm text-slate-200">
                      {alert.samples.map((sample) => (
                        <li key={sample.id} className="flex items-center justify-between gap-4">
                          <span>{sample.name}</span>
                          {sample.dueDate && (
                            <span className="text-xs text-slate-400">
                              截止：{new Date(sample.dueDate).toLocaleDateString("zh-CN")}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Shell;
