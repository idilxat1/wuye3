import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../lib/api";
import { useAuthStore } from "../stores/auth";

type CompanyStats = {
  total: number;
  withParty: number;
  withoutParty: number;
  singleParty: number;
  jointParty: number;
  singlePartyMembers: number;
  jointPartyMembers: number;
  partyMembers: number;
};

type CommunityStats = {
  total: number;
  totalHouses: number;
  actualHouses: number;
  parkingSpots: number;
  elevators: number;
  ebikeCharging: number;
  carCharging: number;
  ebikeCount: number;
  secondaryWaterCommunities: number;
  transferElectricityCommunities: number;
  ownersCommitteeCommunities: number;
  ownersCommitteePartyCommunities: number;
  ownersCommitteePartyMembers: number;
};

type ChartData = {
  communityIssueRanking: Array<{ communityId: string; name: string; issueCount: number }>;
  issueTypeShare: Array<{ type: string; count: number }>;
  companyEfficiency: Array<{ companyId: string; name: string; passed: number; total: number; efficiency: number }>;
};

type AdminStats = {
  companies?: CompanyStats;
  communities: CommunityStats;
  rectifications: Record<string, { count: number }>;
  electricity: { amount: number; electricityUsed: number };
  propertyFees: Record<string, { count: number; amount?: number }>;
  charts?: ChartData;
};

type RectificationOverview = {
  rectifications: Record<string, { count: number }>;
  charts?: ChartData;
};

type DisplayCard = {
  title: string;
  value: string | number;
  desc: string;
  accent: string;
  icon: ReactNode;
};

const createIcon = (path: string) => (
  <div className="rounded-2xl bg-white/10 p-2 text-white shadow-inner shadow-black/30">
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6 opacity-90">
      <path d={path} />
    </svg>
  </div>
);

const ICONS = {
  enterprise: createIcon("M3 21h18v-2H3v2zm2-4h2v-5H5v5zm4 0h2v-5H9v5zm4 0h2v-5h-2v5zm4 0h2v-9h-2v9zm1-11-7-5-7 5v2h14V6z"),
  party: createIcon("M12 2l2.4 6.4H21l-5.4 4 2 6.6L12 15.6 6.4 19l2-6.6L3 8.4h6.6L12 2z"),
  community: createIcon("M4 10h4V4h8v6h4l-8 9-8-9z"),
  facility: createIcon("M3 8h18v10.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5V8zm5 3v7h2v-7H8zm6 0v7h2v-7h-2zM9 3h6v2H9V3z"),
  rectification: createIcon("M5 3h14a1 1 0 0 1 1 1v4H4V4a1 1 0 0 1 1-1zm-1 7h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V10zm7 2-3.5 4h7L11 12z"),
  warning: createIcon("M12 2 2 22h20L12 2zm1 14h-2v2h2v-2zm0-6h-2v4h2v-4z"),
  energy: createIcon("M11 1 6 12h4v9l7-13h-5l-.01-7z"),
  finance: createIcon("M4 6h16v12H4V6zm8 2c-2.21 0-4 1.12-4 2.5S9.79 13 12 13s4-1.12 4-2.5S14.21 8 12 8z"),
  chart: createIcon("M4 18h3v-7H4v7zm5 0h3V6H9v12zm5 0h3V10h-3v8zm5 0h3V4h-3v14z")
};

const ISSUE_TYPE_LABELS: Record<string, string> = {
  PERFORMANCE: "履约不到位",
  SAFETY: "安全隐患",
  FIRE: "消防问题",
  PROFIT: "公共收益",
  OTHER: "其他问题"
};

const ISSUE_TYPE_ORDER = ["PERFORMANCE", "SAFETY", "FIRE", "PROFIT", "OTHER"];
const ISSUE_CARD_ACCENTS = [
  "from-sky-500/20 to-sky-400/5 border-sky-500/20",
  "from-emerald-500/20 to-emerald-400/5 border-emerald-500/20",
  "from-amber-500/20 to-amber-400/5 border-amber-500/20",
  "from-rose-500/20 to-rose-400/5 border-rose-500/20",
  "from-purple-500/20 to-purple-400/5 border-purple-500/20"
];

type FilterMode = "ALL" | "DAY" | "MONTH" | "YEAR" | "RANGE";

const formatDateInput = (value: Date) => value.toISOString().slice(0, 10);
const formatMonthInput = (value: Date) => value.toISOString().slice(0, 7);
const formatYearInput = (value: Date) => String(value.getFullYear());

const parseDateInput = (value?: string) => {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if ([year, month, day].some((item) => Number.isNaN(item))) return undefined;
  return new Date(year, (month ?? 1) - 1, day ?? 1);
};

const buildDayRange = (value: string) => {
  const base = parseDateInput(value);
  if (!base) return undefined;
  const start = new Date(base);
  start.setHours(0, 0, 0, 0);
  const end = new Date(base);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

const buildMonthRange = (value: string) => {
  if (!value) return undefined;
  const [year, month] = value.split("-").map(Number);
  if ([year, month].some((item) => Number.isNaN(item))) return undefined;
  const start = new Date(year, (month ?? 1) - 1, 1);
  start.setHours(0, 0, 0, 0);
  const end = new Date(year, month ?? 1, 0);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

const buildYearRange = (value: string) => {
  if (!value) return undefined;
  const yearNumber = Number(value);
  if (Number.isNaN(yearNumber)) return undefined;
  const start = new Date(yearNumber, 0, 1);
  start.setHours(0, 0, 0, 0);
  const end = new Date(yearNumber, 11, 31);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

const DashboardPage = () => {
  const auth = useAuthStore();
  const isPropertyAdmin = auth.user?.role === "PROPERTY_ADMIN";

  const { data, isLoading, error } = useQuery<AdminStats>({
    queryKey: ["stats", auth.user?.role, auth.user?.companyId],
    enabled: !!auth.user,
    queryFn: async () => {
      const url = isPropertyAdmin ? "/stats/property" : "/stats/admin";
      const res = await api.get<AdminStats>(url);
      return res.data;
    }
  });

  const today = useMemo(() => new Date(), []);
  const [filterMode, setFilterMode] = useState<FilterMode>("ALL");
  const [dayValue, setDayValue] = useState(() => formatDateInput(today));
  const [monthValue, setMonthValue] = useState(() => formatMonthInput(today));
  const [yearValue, setYearValue] = useState(() => formatYearInput(today));
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");

  const selectedRange = useMemo(() => {
    switch (filterMode) {
      case "DAY":
        return buildDayRange(dayValue);
      case "MONTH":
        return buildMonthRange(monthValue);
      case "YEAR":
        return buildYearRange(yearValue);
      case "RANGE": {
        const startParsed = parseDateInput(rangeStart);
        const endParsed = parseDateInput(rangeEnd);
        if (!startParsed || !endParsed || startParsed > endParsed) return undefined;
        const start = new Date(startParsed);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endParsed);
        end.setHours(23, 59, 59, 999);
        return { start, end };
      }
      default:
        return undefined;
    }
  }, [filterMode, dayValue, monthValue, yearValue, rangeStart, rangeEnd]);

  const rectificationOverviewQuery = useQuery<RectificationOverview>({
    queryKey: [
      "stats",
      "rectifications-overview",
      auth.user?.role,
      auth.user?.companyId,
      filterMode,
      selectedRange?.start?.toISOString() ?? null,
      selectedRange?.end?.toISOString() ?? null
    ],
    enabled: !!auth.user,
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (selectedRange?.start) params.start = selectedRange.start.toISOString();
      if (selectedRange?.end) params.end = selectedRange.end.toISOString();
      const res = await api.get<RectificationOverview>("/stats/rectifications/overview", {
        params: Object.keys(params).length ? params : undefined
      });
      return res.data;
    }
  });

  const resetFilters = () => {
    setFilterMode("ALL");
    setDayValue(formatDateInput(today));
    setMonthValue(formatMonthInput(today));
    setYearValue(formatYearInput(today));
    setRangeStart("");
    setRangeEnd("");
  };

  const numberFormatter = useMemo(() => new Intl.NumberFormat("zh-CN"), []);

  const formatNumber = (value?: number | null) => {
    if (value === undefined || value === null) return "--";
    return numberFormatter.format(value);
  };

  const formatCurrency = (amount?: number | null) => {
    if (amount === undefined || amount === null) return "--";
    return `¥${amount.toFixed(2)}`;
  };

  const charts = data?.charts;
  const rectificationOverview =
    rectificationOverviewQuery.data ?? (data ? { rectifications: data.rectifications, charts } : undefined);
  const filteredCharts = rectificationOverview?.charts ?? charts;
  const rectifications = rectificationOverview?.rectifications ?? data?.rectifications ?? {};
  const rectificationFilterLoading = rectificationOverviewQuery.isFetching;
  const rawIssueStats = filteredCharts?.issueTypeShare ?? [];
  const issueStatsMap = new Map(rawIssueStats.map((item) => [item.type, item.count]));
  const normalizedIssueStats = ISSUE_TYPE_ORDER.map((type) => ({
    type,
    count: issueStatsMap.get(type) ?? 0
  }));
  const totalIssueCount = normalizedIssueStats.reduce((sum, item) => sum + item.count, 0);

  const enterpriseCards: DisplayCard[] = [];
  if (data?.companies) {
    enterpriseCards.push(
      {
        title: "企业总数",
        value: formatNumber(data.companies.total),
        desc: isPropertyAdmin ? "当前账号所属企业" : "系统入驻企业数量",
        accent: "from-sky-500/20 to-sky-400/5 border-sky-500/20",
        icon: ICONS.enterprise
      },
      {
        title: "有党支部企业",
        value: formatNumber(data.companies.withParty),
        desc: "已建立党支部",
        accent: "from-emerald-500/20 to-emerald-400/5 border-emerald-500/20",
        icon: ICONS.party
      },
      {
        title: "无党支部企业",
        value: formatNumber(data.companies.withoutParty),
        desc: "尚未建立党支部",
        accent: "from-amber-500/20 to-amber-400/5 border-amber-500/20",
        icon: ICONS.party
      },
      {
        title: "单独党支部企业",
        value: formatNumber(data.companies.singleParty),
        desc: "独立建立党支部",
        accent: "from-indigo-500/20 to-indigo-400/5 border-indigo-500/20",
        icon: ICONS.party
      },
      {
        title: "联合党支部企业",
        value: formatNumber(data.companies.jointParty),
        desc: "联合建立党支部",
        accent: "from-purple-500/20 to-purple-400/5 border-purple-500/20",
        icon: ICONS.party
      },
      {
        title: "单独党支部党员数",
        value: formatNumber(data.companies.singlePartyMembers),
        desc: "单独党支部党员总数",
        accent: "from-rose-500/20 to-rose-400/5 border-rose-500/20",
        icon: ICONS.party
      },
      {
        title: "联合党支部党员数",
        value: formatNumber(data.companies.jointPartyMembers),
        desc: "联合党支部党员总数",
        accent: "from-fuchsia-500/20 to-fuchsia-400/5 border-fuchsia-500/20",
        icon: ICONS.party
      },
      {
        title: "企业党员总数",
        value: formatNumber(data.companies.partyMembers),
        desc: "全部企业党员汇总",
        accent: "from-cyan-500/20 to-cyan-400/5 border-cyan-500/20",
        icon: ICONS.enterprise
      }
    );
  }

  const communityCards: DisplayCard[] = data
    ? [
        {
          title: "小区总数",
          value: formatNumber(data.communities.total),
          desc: isPropertyAdmin ? "本企业管理小区" : "全平台登记小区",
          accent: "from-slate-500/20 to-slate-400/5 border-slate-500/20",
          icon: ICONS.community
        },
        {
          title: "总户数",
          value: formatNumber(data.communities.totalHouses),
          desc: "登记户数总计",
          accent: "from-lime-500/20 to-lime-400/5 border-lime-500/20",
          icon: ICONS.community
        },
        {
          title: "实际户数",
          value: formatNumber(data.communities.actualHouses),
          desc: "实际入住户数",
          accent: "from-emerald-500/20 to-emerald-400/5 border-emerald-500/20",
          icon: ICONS.community
        },
        {
          title: "停车位总数",
          value: formatNumber(data.communities.parkingSpots),
          desc: "全部小区停车位",
          accent: "from-amber-500/20 to-amber-400/5 border-amber-500/20",
          icon: ICONS.facility
        },
        {
          title: "电梯总数",
          value: formatNumber(data.communities.elevators),
          desc: "全部小区电梯数量",
          accent: "from-indigo-500/20 to-indigo-400/5 border-indigo-500/20",
          icon: ICONS.facility
        },
        {
          title: "电瓶车充电桩",
          value: formatNumber(data.communities.ebikeCharging),
          desc: "电瓶车桩数量",
          accent: "from-cyan-500/20 to-cyan-400/5 border-cyan-500/20",
          icon: ICONS.energy
        },
        {
          title: "汽车充电桩",
          value: formatNumber(data.communities.carCharging),
          desc: "汽车充电桩数量",
          accent: "from-purple-500/20 to-purple-400/5 border-purple-500/20",
          icon: ICONS.energy
        },
        {
          title: "电瓶车保有量",
          value: formatNumber(data.communities.ebikeCount),
          desc: "登记的电瓶车数量",
          accent: "from-rose-500/20 to-rose-400/5 border-rose-500/20",
          icon: ICONS.energy
        },
        {
          title: "二次供水小区",
          value: formatNumber(data.communities.secondaryWaterCommunities),
          desc: "具备二次供水设施",
          accent: "from-sky-500/20 to-sky-400/5 border-sky-500/20",
          icon: ICONS.facility
        },
        {
          title: "转供电小区",
          value: formatNumber(data.communities.transferElectricityCommunities),
          desc: "采用转供电模式",
          accent: "from-orange-500/20 to-orange-400/5 border-orange-500/20",
          icon: ICONS.energy
        },
        {
          title: "有业委会小区",
          value: formatNumber(data.communities.ownersCommitteeCommunities),
          desc: "已成立业委会",
          accent: "from-teal-500/20 to-teal-400/5 border-teal-500/20",
          icon: ICONS.community
        },
        {
          title: "业委会建党支部",
          value: formatNumber(data.communities.ownersCommitteePartyCommunities),
          desc: "业委会党支部数量",
          accent: "from-pink-500/20 to-pink-400/5 border-pink-500/20",
          icon: ICONS.party
        },
        {
          title: "业委会党员数",
          value: formatNumber(data.communities.ownersCommitteePartyMembers),
          desc: "业委会党员总数",
          accent: "from-yellow-500/20 to-yellow-400/5 border-yellow-500/20",
          icon: ICONS.party
        }
      ]
    : [];

  const totalRectifications = Object.values(rectifications).reduce((sum, item) => sum + item.count, 0);
  const rectificationProcessing =
    (rectifications.PENDING?.count ?? 0) + (rectifications.ACCEPTED?.count ?? 0);
  const rectificationProgressPercent =
    totalRectifications > 0 ? (rectifications.PASSED?.count ?? 0) / totalRectifications : 0;
  const rectificationProgressDisplay =
    totalRectifications > 0 ? `${Math.round(rectificationProgressPercent * 100)}%` : "0%";
  const issueTypeCards: DisplayCard[] = normalizedIssueStats.map((item, idx) => {
    const baseTitle = ISSUE_TYPE_LABELS[item.type] ?? item.type;
    const title = baseTitle.endsWith("问题") ? baseTitle : `${baseTitle}问题`;
    return {
      title,
      value: formatNumber(item.count),
      desc: "该类型整改问题数量",
      accent: ISSUE_CARD_ACCENTS[idx % ISSUE_CARD_ACCENTS.length],
      icon: ICONS.warning
    };
  });

  const rectificationCards: DisplayCard[] = data
    ? [
        {
          title: "整改通知总数",
          value: formatNumber(totalRectifications),
          desc: "累计发出的整改单",
          accent: "from-slate-500/20 to-slate-400/5 border-slate-500/20",
          icon: ICONS.rectification
        },
        {
          title: "已通过",
          value: formatNumber(rectifications.PASSED?.count ?? 0),
          desc: "审核通过的整改单",
          accent: "from-emerald-500/20 to-emerald-400/5 border-emerald-500/20",
          icon: ICONS.rectification
        },
        {
          title: "处理中",
          value: formatNumber(rectificationProcessing),
          desc: "待处理 / 受理阶段",
          accent: "from-amber-500/20 to-amber-400/5 border-amber-500/20",
          icon: ICONS.warning
        },
        {
          title: "已上报",
          value: formatNumber(rectifications.REPORTED?.count ?? 0),
          desc: "物业已提交整改情况",
          accent: "from-sky-500/20 to-sky-400/5 border-sky-500/20",
          icon: ICONS.rectification
        },
        {
          title: "被驳回",
          value: formatNumber(rectifications.REJECTED?.count ?? 0),
          desc: "审核未通过的整改单",
          accent: "from-rose-500/20 to-rose-400/5 border-rose-500/20",
          icon: ICONS.warning
        },
        {
          title: "问题总数",
          value: formatNumber(totalIssueCount),
          desc: "按问题类型统计问题数量",
          accent: "from-blue-500/20 to-blue-400/5 border-blue-500/20",
          icon: ICONS.chart
        },
        {
          title: "整改进度",
          value: rectificationProgressDisplay,
          desc: "已通过 / 整改通知总数",
          accent: "from-teal-500/20 to-teal-400/5 border-teal-500/20",
          icon: ICONS.chart
        },
        ...issueTypeCards
      ]
    : [];

  const propertyFees = data?.propertyFees ?? {};
  const financeCards: DisplayCard[] = data
    ? [
        {
          title: "累计电费支出",
          value: formatCurrency(data.electricity.amount),
          desc: "录入的电费支付金额",
          accent: "from-indigo-500/20 to-indigo-400/5 border-indigo-500/20",
          icon: ICONS.energy
        },
        {
          title: "累计用电量(度)",
          value: formatNumber(data.electricity.electricityUsed),
          desc: "电费记录中的用电量",
          accent: "from-cyan-500/20 to-cyan-400/5 border-cyan-500/20",
          icon: ICONS.energy
        },
        {
          title: "物业费已收",
          value:
            propertyFees.PAID?.amount !== undefined
              ? formatCurrency(propertyFees.PAID.amount ?? 0)
              : "--",
          desc: "物业费累计收款金额",
          accent: "from-emerald-500/20 to-emerald-400/5 border-emerald-500/20",
          icon: ICONS.finance
        },
        {
          title: "未缴账单数",
          value: formatNumber(propertyFees.PENDING?.count ?? 0),
          desc: "尚未支付的物业费账单",
          accent: "from-amber-500/20 to-amber-400/5 border-amber-500/20",
          icon: ICONS.warning
        },
        {
          title: "逾期账单数",
          value: formatNumber(propertyFees.OVERDUE?.count ?? 0),
          desc: "已过宽限期的账单",
          accent: "from-rose-500/20 to-rose-400/5 border-rose-500/20",
          icon: ICONS.warning
        }
      ]
    : [];

  return (
    <section className="space-y-8">
      <header>
        <p className="text-sm uppercase tracking-widest text-slate-400">Overview</p>
        <h2 className="text-2xl font-semibold text-white">仪表盘数据</h2>
        <p className="mt-2 text-sm text-slate-400">
          汇总企业、小区、整改与费用数据，并提供问题排行、类型分布与处理效率三大图表，帮助你快速洞察风险点。
        </p>
      </header>

      {isLoading && <p className="text-slate-400">数据加载中...</p>}
      {error && <p className="text-red-400">数据统计失败，请稍后再试</p>}

      {!isLoading && !error && data && (
        <>
          <CardGroup
            title="企业党组织概览"
            subtitle="掌握企业入驻与党组织建设情况"
            cards={enterpriseCards}
          />
          <CardGroup
            title="小区运行概览"
            subtitle="户数、设施与特殊属性全览"
            cards={communityCards}
          />
          <RectificationFilterBar
            mode={filterMode}
            dayValue={dayValue}
            monthValue={monthValue}
            yearValue={yearValue}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            onModeChange={setFilterMode}
            onDayChange={setDayValue}
            onMonthChange={setMonthValue}
            onYearChange={setYearValue}
            onRangeStartChange={setRangeStart}
            onRangeEndChange={setRangeEnd}
            onReset={resetFilters}
            loading={rectificationFilterLoading}
          />
          <CardGroup
            title="整改通知进度"
            subtitle="跟踪整改执行与审核情况"
            cards={rectificationCards}
          />
          <CardGroup
            title="能耗与物业费"
            subtitle="费用收支、未缴与逾期提醒"
            cards={financeCards}
          />

          <section className="space-y-4">
            <header className="flex flex-col gap-1">
              <h3 className="text-xl font-semibold text-white">数据图表洞察</h3>
              <p className="text-sm text-slate-400">
                小区问题排行、问题类型占比、物业企业处理效率三个维度，快速定位重点区域。
              </p>
            </header>
            <div className="grid gap-6 lg:grid-cols-3">
              <ChartPanel
                title="小区问题数量排名"
                description="按问题条数排序，查看问题集中小区。"
              >
                <BarRanking data={filteredCharts?.communityIssueRanking ?? []} />
              </ChartPanel>
              <ChartPanel title="问题类型占比" description="按问题类型拆分占比，识别主要隐患。">
                <PieDistribution data={filteredCharts?.issueTypeShare ?? []} />
              </ChartPanel>
              <ChartPanel
                title="物业企业处理效率"
                description="统计整改通过率，倒推处理效率。"
              >
                <EfficiencyChart data={filteredCharts?.companyEfficiency ?? []} />
              </ChartPanel>
            </div>
          </section>
        </>
      )}
    </section>
  );
};

const CardGroup = ({ title, subtitle, cards }: { title: string; subtitle: string; cards: DisplayCard[] }) => {
  if (!cards.length) return null;

  const rows: DisplayCard[][] = [];
  for (let i = 0; i < cards.length; i += 5) {
    rows.push(cards.slice(i, i + 5));
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-slate-950/60 p-6 shadow-inner shadow-black/10">
      <div className="space-y-4">
        <header>
          <h3 className="text-xl font-semibold text-white">{title}</h3>
          <p className="text-sm text-slate-400">{subtitle}</p>
        </header>
        <div className="space-y-4">
          {rows.map((rowCards, rowIndex) => {
            const columnCount = Math.min(rowCards.length, 5) || 1;
            return (
              <div
                key={`${title}-row-${rowIndex}`}
                className="grid gap-4"
                style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
              >
                {rowCards.map((card, cardIndex) => (
                  <StatCard key={`${card.title}-${rowIndex}-${cardIndex}`} {...card} />
                ))}
              </div>
            );
          })}
        </div>
    </div>
  </section>
);
};

const StatCard = ({ title, value, desc, accent, icon }: DisplayCard) => (
  <div
    className={`rounded-2xl border bg-gradient-to-br ${accent} p-5 text-center shadow-lg shadow-black/20 transition-transform duration-200 ease-out hover:scale-[1.03] focus-visible:scale-[1.03]`}
    tabIndex={0}
  >
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center justify-center">{icon}</div>
      <p className="text-sm font-medium text-slate-200">{title}</p>
    </div>
    <p className="mt-2 text-3xl font-semibold text-white">{value}</p>
    <p className="mt-1 text-xs text-slate-400">{desc}</p>
  </div>
);

const ChartPanel = ({
  title,
  description,
  children
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-5">
    <div className="mb-4">
      <p className="text-base font-semibold text-white">{title}</p>
      <p className="text-xs text-slate-500">{description}</p>
    </div>
    {children}
  </div>
);

const EmptyState = ({ message }: { message?: string }) => (
  <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-slate-500">
    {message ?? "暂无数据"}
  </div>
);

const BarRanking = ({ data }: { data: Array<{ communityId: string; name: string; issueCount: number }> }) => {
  if (!data.length) return <EmptyState message="暂无整改问题数据" />;
  const max = Math.max(...data.map((item) => item.issueCount), 1);
  return (
    <ul className="space-y-4">
      {data.map((item, index) => {
        const percent = (item.issueCount / max) * 100;
        return (
          <li key={item.communityId}>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-white">
                {index + 1}. {item.name}
              </span>
              <span className="text-slate-400">{item.issueCount} 条</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300"
                style={{ width: `${percent}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
};

type RectificationFilterBarProps = {
  mode: FilterMode;
  dayValue: string;
  monthValue: string;
  yearValue: string;
  rangeStart: string;
  rangeEnd: string;
  onModeChange: (value: FilterMode) => void;
  onDayChange: (value: string) => void;
  onMonthChange: (value: string) => void;
  onYearChange: (value: string) => void;
  onRangeStartChange: (value: string) => void;
  onRangeEndChange: (value: string) => void;
  onReset: () => void;
  loading: boolean;
};

const RectificationFilterBar = ({
  mode,
  dayValue,
  monthValue,
  yearValue,
  rangeStart,
  rangeEnd,
  onModeChange,
  onDayChange,
  onMonthChange,
  onYearChange,
  onRangeStartChange,
  onRangeEndChange,
  onReset,
  loading
}: RectificationFilterBarProps) => (
  <section className="rounded-3xl border border-white/10 bg-slate-950/50 p-5 shadow-inner shadow-black/20">
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-wrap items-end gap-4">
        <label className="text-sm text-slate-300">
          筛选方式
          <select
            value={mode}
            onChange={(event) => onModeChange(event.target.value as FilterMode)}
            className="mt-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
          >
            <option value="ALL">不限</option>
            <option value="DAY">按日</option>
            <option value="MONTH">按月</option>
            <option value="YEAR">按年</option>
            <option value="RANGE">时间段</option>
          </select>
        </label>
        {mode === "DAY" && (
          <label className="text-sm text-slate-300">
            选择日期
            <input
              type="date"
              value={dayValue}
              onChange={(event) => onDayChange(event.target.value)}
              className="mt-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
            />
          </label>
        )}
        {mode === "MONTH" && (
          <label className="text-sm text-slate-300">
            选择月份
            <input
              type="month"
              value={monthValue}
              onChange={(event) => onMonthChange(event.target.value)}
              className="mt-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
            />
          </label>
        )}
        {mode === "YEAR" && (
          <label className="text-sm text-slate-300">
            选择年份
            <input
              type="number"
              value={yearValue}
              onChange={(event) => onYearChange(event.target.value)}
              className="mt-1 w-32 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
            />
          </label>
        )}
        {mode === "RANGE" && (
          <div className="flex flex-wrap items-end gap-3 text-sm text-slate-300">
            <label>
              开始日期
              <input
                type="date"
                value={rangeStart}
                onChange={(event) => onRangeStartChange(event.target.value)}
                className="mt-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
              />
            </label>
            <label>
              结束日期
              <input
                type="date"
                value={rangeEnd}
                onChange={(event) => onRangeEndChange(event.target.value)}
                className="mt-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
              />
            </label>
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        {loading && <span className="text-sm text-slate-400">筛选中...</span>}
        <button
          onClick={onReset}
          className="rounded-full border border-white/20 px-4 py-2 text-sm text-white transition hover:border-white/40"
        >
          重置
        </button>
      </div>
    </div>
    <p className="mt-3 text-xs text-slate-400">仅影响整改通知与问题统计模块</p>
  </section>
);

const PIE_COLORS = ["#60a5fa", "#34d399", "#fbbf24", "#f87171", "#c084fc", "#2dd4bf"];

const PieDistribution = ({ data }: { data: Array<{ type: string; count: number }> }) => {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  if (!total) return <EmptyState message="暂无问题类型数据" />;

  let accumulator = 0;
  const segments = data.map((item, idx) => {
    const start = accumulator;
    const value = (item.count / total) * 100;
    accumulator += value;
    const end = accumulator;
    const color = PIE_COLORS[idx % PIE_COLORS.length];
    return `${color} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
  });

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative mx-auto h-40 w-40">
        <div
          className="h-full w-full rounded-full"
          style={{ backgroundImage: `conic-gradient(${segments.join(",")})` }}
        />
        <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-slate-950">
          <p className="text-2xl font-semibold text-white">{total}</p>
          <p className="text-xs text-slate-400">问题总数</p>
        </div>
      </div>
      <ul className="flex-1 space-y-2">
        {data.map((item, idx) => (
          <li key={item.type} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm">
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
              />
              <span className="text-white">{ISSUE_TYPE_LABELS[item.type] ?? item.type}</span>
            </div>
            <span className="text-slate-400">
              {item.count} 条 · {Math.round((item.count / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const EfficiencyChart = ({
  data
}: {
  data: Array<{ companyId: string; name: string; passed: number; total: number; efficiency: number }>;
}) => {
  if (!data.length) return <EmptyState message="暂无整改效率数据" />;
  const sanitizedPoints =
    data.length === 1
      ? [
          { x: 0, y: 100 - data[0].efficiency * 100 },
          { x: 100, y: 100 - data[0].efficiency * 100 }
        ]
      : data.map((item, idx) => ({
          x: (idx / (data.length - 1)) * 100,
          y: 100 - item.efficiency * 100
        }));

  const polylinePoints = sanitizedPoints.map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <div className="space-y-4">
      <svg viewBox="0 0 100 100" className="h-40 w-full overflow-visible">
        <defs>
          <linearGradient id="efficiencyLine" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#60a5fa" />
          </linearGradient>
        </defs>
        <polyline
          fill="none"
          stroke="url(#efficiencyLine)"
          strokeWidth={2.5}
          strokeLinecap="round"
          points={polylinePoints}
        />
        {sanitizedPoints.map((point, idx) => (
          <circle
            key={`${point.x}-${idx}`}
            cx={point.x}
            cy={point.y}
            r={1.6}
            fill="#fff"
            stroke="#0f172a"
            strokeWidth={0.5}
          />
        ))}
      </svg>
      <ul className="space-y-3">
        {data.map((item) => (
          <li key={item.companyId}>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-white">{item.name}</span>
              <span className="text-slate-400">
                {Math.round(item.efficiency * 100)}% · {item.passed}/{item.total}
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                style={{ width: `${Math.min(item.efficiency * 100, 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default DashboardPage;
