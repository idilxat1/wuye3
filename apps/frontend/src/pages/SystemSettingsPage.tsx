import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api from "../lib/api";

type SystemSettings = {
  governmentLocation?: string | null;
  governmentName?: string | null;
  amapApiKey?: string | null;
};

const fieldClass =
  "mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-brand";

export default function SystemSettingsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SystemSettings>({
    governmentLocation: "",
    governmentName: "",
    amapApiKey: ""
  });

  const settingsQuery = useQuery({
    queryKey: ["system-settings"],
    queryFn: async () => {
      const res = await api.get<SystemSettings>("/system-settings");
      return res.data;
    }
  });

  useEffect(() => {
    if (settingsQuery.data) {
      setForm({
        governmentLocation: settingsQuery.data.governmentLocation ?? "",
        governmentName: settingsQuery.data.governmentName ?? "",
        amapApiKey: settingsQuery.data.amapApiKey ?? ""
      });
    }
  }, [settingsQuery.data]);

  const updateMutation = useMutation({
    mutationFn: (payload: SystemSettings) => api.put("/system-settings", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["system-settings"] });
      toast.success("系统设置已保存");
    },
    onError: () => {
      toast.error("保存失败，请稍后再试");
    }
  });

  const handleChange = (key: keyof SystemSettings, value: string) => {
    setForm((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    updateMutation.mutate(form);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-white">系统设置</h1>
        <p className="mt-2 text-sm text-slate-400">维护政府部门信息和高德地图 API Key，仅系统管理员可编辑。</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="max-w-3xl space-y-6 rounded-2xl border border-white/10 bg-slate-900/40 p-6 shadow-xl"
      >
        <div>
          <label className="text-sm text-slate-300">政府部门所在地</label>
          <input
            className={fieldClass}
            placeholder="示例：新疆维吾尔自治区伊宁市"
            value={form.governmentLocation ?? ""}
            onChange={(e) => handleChange("governmentLocation", e.target.value)}
            disabled={settingsQuery.isLoading || updateMutation.isPending}
          />
        </div>

        <div>
          <label className="text-sm text-slate-300">政府部门名称</label>
          <input
            className={fieldClass}
            placeholder="示例：城市管理局"
            value={form.governmentName ?? ""}
            onChange={(e) => handleChange("governmentName", e.target.value)}
            disabled={settingsQuery.isLoading || updateMutation.isPending}
          />
        </div>

        <div>
          <label className="text-sm text-slate-300">高德地图 API Key</label>
          <input
            className={fieldClass}
            placeholder="请输入高德开放平台申请的 Key"
            value={form.amapApiKey ?? ""}
            onChange={(e) => handleChange("amapApiKey", e.target.value)}
            disabled={settingsQuery.isLoading || updateMutation.isPending}
          />
          <p className="mt-1 text-xs text-slate-500">
            高德 Key 用于地图定位、行政区划等功能，仅保存字符串，不会自动验证。
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={updateMutation.isPending || settingsQuery.isLoading}
            className="rounded-lg bg-brand px-6 py-2 text-white transition hover:bg-brand/80 disabled:cursor-not-allowed disabled:opacity-60"
          >
            保存设置
          </button>
        </div>
      </form>
    </div>
  );
}

