import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import Modal from '../components/Modal';
import Table from '../components/Table';

// 格式化日期时间
const formatDateTime = (date: Date | string | null) => {
  if (!date) return '-';
  return new Date(date).toLocaleString('zh-CN');
};

interface BackupPlan {
  id: string;
  name: string;
  description: string;
  status: string;
  frequency: string;
  lastRunAt: Date | null;
  nextRunAt: Date | null;
  retentionDays: number;
  size: number;
}

interface BackupRun {
  id: string;
  planId: string;
  planName: string;
  status: string;
  startedAt: Date | null;
  completedAt: Date | null;
  size: number;
  duration: number;
  error: string | null;
}

interface MaintenanceOverview {
  totalBackupPlans: number;
  activeBackupPlans: number;
  totalSchemaChanges: number;
  pendingSchemaChanges: number;
  dataQualityRules: number;
  activeDataQualityRules: number;
  archivePolicies: number;
  activeArchivePolicies: number;
  indexInsights: number;
  criticalIndexInsights: number;
}

const MaintenancePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedPlan, setSelectedPlan] = useState<BackupPlan | null>(null);
  const [runsModalVisible, setRunsModalVisible] = useState(false);

  // 获取维护概览数据
  const { data: overview, isLoading: overviewLoading } = useQuery<MaintenanceOverview>({
    queryKey: ['maintenanceOverview'],
    queryFn: async () => {
      const res = await api.get<MaintenanceOverview>('/maintenance/overview');
      return res.data;
    },
  });

  // 获取备份计划列表
  const { data: backupPlans, isLoading: plansLoading } = useQuery<BackupPlan[]>({
    queryKey: ['backupPlans'],
    queryFn: async () => {
      const res = await api.get<BackupPlan[]>('/maintenance/backup-plans');
      return res.data;
    },
  });

  // 获取最近的备份运行记录
  const { data: recentRuns, isLoading: runsLoading } = useQuery<BackupRun[]>({
    queryKey: ['recentBackupRuns'],
    queryFn: async () => {
      const res = await api.get<BackupRun[]>('/maintenance/recent-backup-runs');
      return res.data;
    },
  });

  // 处理备份计划操作
  const handlePlanAction = async (plan: BackupPlan, action: 'enable' | 'disable' | 'run') => {
    try {
      switch (action) {
        case 'enable':
          await api.post(`/maintenance/backup-plans/${plan.id}/enable`);
          alert('备份计划已启用');
          break;
        case 'disable':
          await api.post(`/maintenance/backup-plans/${plan.id}/disable`);
          alert('备份计划已禁用');
          break;
        case 'run':
          await api.post(`/maintenance/backup-plans/${plan.id}/run`);
          alert('备份任务已启动');
          break;
      }
    } catch (error) {
      alert('操作失败：' + (error as Error).message);
    }
  };

  // 查看备份运行记录
  const viewRuns = (plan: BackupPlan) => {
    setSelectedPlan(plan);
    setRunsModalVisible(true);
  };

  // 渲染状态标签
  const renderStatusBadge = (status: string, activeText: string = '活跃', inactiveText: string = '禁用') => {
    const isActive = status === 'active';
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
      }`}>
        {isActive ? activeText : inactiveText}
      </span>
    );
  };

  // 渲染概览卡片
  const renderOverviewCards = () => {
    if (overviewLoading) {
      return <div className="text-center py-4">加载中...</div>;
    }

    const cards = [
      {
        title: '备份计划',
        total: overview?.totalBackupPlans || 0,
        active: overview?.activeBackupPlans || 0,
        color: 'blue',
      },
      {
        title: '模式变更',
        total: overview?.totalSchemaChanges || 0,
        active: overview?.pendingSchemaChanges || 0,
        color: 'orange',
      },
      {
        title: '数据质量规则',
        total: overview?.dataQualityRules || 0,
        active: overview?.activeDataQualityRules || 0,
        color: 'green',
      },
      {
        title: '归档策略',
        total: overview?.archivePolicies || 0,
        active: overview?.activeArchivePolicies || 0,
        color: 'purple',
      },
      {
        title: '索引优化',
        total: overview?.indexInsights || 0,
        active: overview?.criticalIndexInsights || 0,
        color: 'red',
      },
    ];

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {cards.map((card) => (
          <div key={card.title} className="rounded-2xl border border-white/10 bg-slate-900/30 p-6 hover:shadow-lg transition-shadow">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-white mb-2">{card.title}</h3>
              <div className="flex justify-center items-center space-x-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{card.total}</div>
                  <div className="text-sm text-slate-400">总计</div>
                </div>
                <div className="text-center">
                  <div className={`text-2xl font-bold text-${card.color}-400`}>{card.active}</div>
                  <div className="text-sm text-slate-400">活跃</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // 渲染备份计划表格
  const renderBackupPlans = () => {
    if (plansLoading) {
      return <div className="text-center py-4">加载中...</div>;
    }

    return (
      <Table
        headers={['计划名称', '描述', '状态', '频率', '上次运行', '下次运行', '保留天数', '大小', '操作']}
      >
        {backupPlans?.map((plan) => (
          <tr key={plan.id}>
            <td className="px-4 py-3 text-white">{plan.name}</td>
            <td className="px-4 py-3 text-white">{plan.description}</td>
            <td className="px-4 py-3">{renderStatusBadge(plan.status)}</td>
            <td className="px-4 py-3 text-white">{plan.frequency}</td>
            <td className="px-4 py-3 text-white">{formatDateTime(plan.lastRunAt)}</td>
            <td className="px-4 py-3 text-white">{formatDateTime(plan.nextRunAt)}</td>
            <td className="px-4 py-3 text-white">{plan.retentionDays}</td>
            <td className="px-4 py-3 text-white">{(plan.size / 1024 / 1024).toFixed(2)} MB</td>
            <td className="px-4 py-3">
              <div className="flex space-x-2">
                <button
                  onClick={() => viewRuns(plan)}
                  className="rounded-full px-3 py-1 text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition"
                >
                  查看记录
                </button>
                {plan.status === 'active' ? (
                  <button
                    onClick={() => handlePlanAction(plan, 'disable')}
                    className="rounded-full px-3 py-1 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition"
                  >
                    禁用
                  </button>
                ) : (
                  <button
                    onClick={() => handlePlanAction(plan, 'enable')}
                    className="rounded-full px-3 py-1 text-xs font-semibold bg-green-600 text-white hover:bg-green-700 transition"
                  >
                    启用
                  </button>
                )}
                <button
                  onClick={() => handlePlanAction(plan, 'run')}
                  className="rounded-full px-3 py-1 text-xs font-semibold bg-purple-600 text-white hover:bg-purple-700 transition"
                >
                  立即备份
                </button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    );
  };

  // 渲染备份运行记录
  const renderBackupRuns = () => {
    const filteredRuns = selectedPlan
      ? (recentRuns || []).filter((run) => run.planId === selectedPlan.id)
      : recentRuns || [];

    if (runsLoading) {
      return <div className="text-center py-4">加载中...</div>;
    }

    return (
      <Table
        headers={['计划名称', '状态', '开始时间', '完成时间', '大小', '耗时', '错误信息']}
      >
        {filteredRuns.map((run) => (
          <tr key={run.id}>
            <td className="px-4 py-3 text-white">{run.planName}</td>
            <td className="px-4 py-3">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                run.status === 'completed' ? 'bg-green-100 text-green-800' :
                run.status === 'running' ? 'bg-blue-100 text-blue-800' :
                run.status === 'failed' ? 'bg-red-100 text-red-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {run.status === 'completed' ? '已完成' :
                 run.status === 'running' ? '运行中' :
                 run.status === 'failed' ? '失败' :
                 run.status}
              </span>
            </td>
            <td className="px-4 py-3 text-white">{formatDateTime(run.startedAt)}</td>
            <td className="px-4 py-3 text-white">{formatDateTime(run.completedAt)}</td>
            <td className="px-4 py-3 text-white">{(run.size / 1024 / 1024).toFixed(2)} MB</td>
            <td className="px-4 py-3 text-white">{run.duration} 秒</td>
            <td className="px-4 py-3 text-white">{run.error || '-'}</td>
          </tr>
        ))}
      </Table>
    );
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">数据库维护</h1>
        <p className="text-slate-400">管理和监控数据库维护任务</p>
      </div>

      {renderOverviewCards()}

      {/* 标签页导航 */}
      <div className="mb-6 border-b border-white/10">
        <nav className="flex space-x-8">
          {[
            { key: 'overview', label: '概览' },
            { key: 'backup-plans', label: '备份计划' },
            { key: 'backup-runs', label: '备份记录' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === tab.key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-slate-400 hover:text-slate-300 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* 标签页内容 */}
      <div>
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-slate-900/30 p-6">
              <h3 className="text-lg font-semibold text-white mb-4">系统状态概览</h3>
              <p className="text-slate-400">数据库维护系统运行正常</p>
            </div>
          </div>
        )}
        {activeTab === 'backup-plans' && renderBackupPlans()}
        {activeTab === 'backup-runs' && renderBackupRuns()}
      </div>

      <Modal
        open={runsModalVisible}
        title={`备份记录 - ${selectedPlan?.name}`}
        onClose={() => setRunsModalVisible(false)}
      >
        {renderBackupRuns()}
      </Modal>
    </div>
  );
};

export default MaintenancePage;


