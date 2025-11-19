import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import RectificationsPage from "../RectificationsPage";
import api from "../../lib/api";
import { useAuthStore } from "../../stores/auth";

type TestNotice = {
  id: string;
  companyId: string;
  communityId: string;
  company: { id: string; name: string };
  community: { id: string; name: string };
  issueDate: string;
  deadlineDays: number;
  status: "PENDING" | "ACCEPTED" | "REPORTED" | "PASSED" | "REJECTED";
  rejectReason?: string | null;
  issues: Array<{
    id: string;
    content: string;
    type: "PERFORMANCE" | "SAFETY" | "FIRE" | "PROFIT" | "OTHER";
    rectificationMeasure?: string | null;
    attachments?: string[] | null;
  }>;
};

const defaultCompanies = [{ id: "comp-1", name: "华润物业" }];
const defaultCommunities = [{ id: "community-1", name: "锦绣花园" }];

const createNotice = (overrides?: Partial<TestNotice>): TestNotice => ({
  id: "notice-1",
  companyId: "comp-1",
  communityId: "community-1",
  company: { id: "comp-1", name: "华润物业" },
  community: { id: "community-1", name: "锦绣花园" },
  issueDate: "2024-11-01T00:00:00.000Z",
  deadlineDays: 7,
  status: "PENDING",
  issues: [
    {
      id: "issue-1",
      content: "楼道消防通道被占用",
      type: "SAFETY",
      rectificationMeasure: null,
      attachments: []
    }
  ],
  ...overrides
});

const setupApiGetMock = (data?: {
  rectifications?: TestNotice[];
  companies?: typeof defaultCompanies;
  communities?: typeof defaultCommunities;
}) => {
  vi.spyOn(api, "get").mockImplementation((url) => {
    if (url === "/companies") {
      return Promise.resolve({ data: { data: data?.companies ?? defaultCompanies } });
    }
    if (url === "/communities") {
      return Promise.resolve({ data: { data: data?.communities ?? defaultCommunities } });
    }
    if (url === "/rectifications") {
      const notices = data?.rectifications ?? [];
      return Promise.resolve({
        data: {
          data: notices,
          meta: {
            total: notices.length,
            page: 1,
            size: 10,
            totalPages: 1
          }
        }
      });
    }
    throw new Error(`Unhandled GET ${url}`);
  });
};

const renderWithProviders = () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false
      }
    }
  });

  return render(
    <QueryClientProvider client={client}>
      <RectificationsPage />
    </QueryClientProvider>
  );
};

describe("RectificationsPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
    act(() =>
      useAuthStore.setState({
        user: undefined
      })
    );
  });

  it("shows system admin specific controls like 新建/审核/导出", async () => {
    setupApiGetMock({
      rectifications: [
        createNotice({
          id: "reported-notice",
          status: "REPORTED",
          issues: [
            {
              id: "issue-r1",
              content: "消防隐患",
              type: "FIRE",
              rectificationMeasure: "已整改",
              attachments: []
            }
          ]
        }),
        createNotice({
          id: "passed-notice",
          status: "PASSED",
          issues: [
            {
              id: "issue-p1",
              content: "公共收益问题",
              type: "PROFIT",
              rectificationMeasure: "公开账本",
              attachments: ["附件1"]
            }
          ]
        })
      ]
    });

    act(() =>
      useAuthStore.setState({
        user: { id: "sys", username: "sys_admin", name: "系统管理员", role: "SYS_ADMIN" }
      })
    );

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText("整改通知")).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: "新建整改通知" })).toBeInTheDocument();
    expect(screen.getByText("审核")).toBeInTheDocument();
    expect(screen.getAllByText("导出")[0]).toBeInTheDocument();
  });

  it("renders受理按钮 for property admin pending notices", async () => {
    setupApiGetMock({
      rectifications: [createNotice()],
      communities: defaultCommunities
    });

    act(() =>
      useAuthStore.setState({
        user: { id: "pa", username: "property-admin", name: "物业管理员", role: "PROPERTY_ADMIN", companyId: "comp-1" }
      })
    );

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText("待受理")).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: "受理" })).toBeInTheDocument();
    expect(screen.queryByText("新建整改通知")).not.toBeInTheDocument();
  });
});
