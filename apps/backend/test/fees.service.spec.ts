import { beforeEach, describe, expect, it, vi } from "vitest";
import { FeesService } from "../src/fees/fees.service";
import { PrismaService } from "../src/prisma/prisma.service";
import { UserRole } from "@prisma/client";
import { BadRequestException } from "@nestjs/common";

describe("FeesService", () => {
  let service: FeesService;
  let prisma: PrismaService;

  beforeEach(() => {
    prisma = {
      propertyFeeRule: {
        findUnique: vi.fn(),
        create: vi.fn()
      },
      community: {
        findUnique: vi.fn()
      },
      propertyBill: {
        findMany: vi.fn(),
        create: vi.fn()
      },
      $transaction: vi.fn((operations: any[]) => Promise.all(operations))
    } as unknown as PrismaService;
    service = new FeesService(prisma);
  });

  it("rejects rule creation if community not owned by company", async () => {
    vi.spyOn(prisma.community, "findUnique").mockResolvedValueOnce({ companyId: "other" });
    await expect(
      service.createRule(
        {
          communityId: "c1",
          name: "Rule",
          unitPrice: 2,
          cycle: "MONTHLY",
          graceDays: 0
        } as any,
        UserRole.PROPERTY_ADMIN,
        "company-a"
      )
    ).rejects.toThrow(BadRequestException);
  });

  it("calculates amount when creating bill without amount", async () => {
    vi.spyOn(service as any, "ensureRuleAccessible").mockResolvedValue({
      id: "rule-1",
      unitPrice: 2
    });
    vi.spyOn(prisma.propertyBill, "create").mockResolvedValue({ id: "bill-1" } as any);

    await service.createBill(
      {
        ruleId: "rule-1",
        houseNumber: "1-101",
        area: 100,
        cycle: "MONTHLY",
        startDate: "2025-01-01",
        endDate: "2025-01-31"
      } as any,
      UserRole.SYS_ADMIN
    );

    expect(prisma.propertyBill.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          amount: expect.any(Number)
        })
      })
    );
  });

  it("exports bills as CSV", async () => {
    vi.spyOn(service as any, "listBills").mockResolvedValue({
      data: [
        {
          rule: { name: "Rule A" },
          houseNumber: "1-101",
          cycle: "MONTHLY",
          startDate: new Date("2025-01-01"),
          endDate: new Date("2025-01-31"),
          area: 80,
          amount: 100,
          status: "PAID"
        }
      ],
      meta: {}
    });

    const result = await service.exportBills({}, UserRole.SYS_ADMIN);
    expect(result.content).toContain("Rule A");
    expect(result.filename).toMatch(/property-bills/);
  });
});
