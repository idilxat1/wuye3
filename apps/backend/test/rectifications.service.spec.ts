import { describe, expect, it, beforeEach, vi } from "vitest";
import { RectificationsService } from "../src/rectifications/rectifications.service";
import { PrismaService } from "../src/prisma/prisma.service";
import { RectificationStatus, UserRole } from "@prisma/client";

describe("RectificationsService", () => {
  let service: RectificationsService;
  let prisma: PrismaService;

  beforeEach(() => {
    prisma = {
      rectificationNotice: {
        findUnique: vi.fn()
      },
      rectificationIssue: {
        update: vi.fn()
      }
    } as unknown as PrismaService;
    service = new RectificationsService(prisma);
  });

  it("throws when exporting non-passed notice", async () => {
    vi.spyOn(prisma.rectificationNotice, "findUnique").mockResolvedValue({
      id: "n1",
      status: RectificationStatus.REPORTED,
      companyId: "c1",
      communityId: "cm1",
      issueDate: new Date(),
      deadlineDays: 7,
      community: { name: "社区1" },
      company: { name: "企业1" },
      issues: []
    });

    await expect(service.export("n1", UserRole.SYS_ADMIN)).rejects.toThrow("Only passed rectifications");
  });

  it("returns buffer when exporting passed notice", async () => {
    vi.spyOn(prisma.rectificationNotice, "findUnique").mockResolvedValue({
      id: "n1",
      status: RectificationStatus.PASSED,
      companyId: "c1",
      communityId: "cm1",
      issueDate: new Date(),
      deadlineDays: 7,
      reviewedAt: new Date(),
      community: { name: "社区1" },
      company: { name: "企业1" },
      issues: [
        {
          id: "i1",
          content: "电梯故障",
          type: "SAFETY",
          rectificationMeasure: "已修复"
        }
      ]
    });

    const file = await service.export("n1", UserRole.SYS_ADMIN);
    expect(file.filename).toMatch(/rectification/);
    expect(file.buffer).toBeInstanceOf(Buffer);
  });
});
