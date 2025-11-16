import { beforeEach, describe, expect, it, vi } from "vitest";
import { BadRequestException } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { ElectricityService } from "../src/electricity/electricity.service";
import { PrismaService } from "../src/prisma/prisma.service";

describe("ElectricityService", () => {
  let service: ElectricityService;
  let prisma: PrismaService;

  beforeEach(() => {
    prisma = {
      electricityMerchant: {
        create: vi.fn()
      },
      community: {
        findUnique: vi.fn()
      }
    } as unknown as PrismaService;
    service = new ElectricityService(prisma);
  });

  it("requires company context when property admin creates merchant", async () => {
    await expect(
      service.createMerchant(
        {
          communityId: "cm1",
          name: "供应商",
          price: 0.5
        } as any,
        UserRole.PROPERTY_ADMIN,
        undefined
      )
    ).rejects.toThrow(BadRequestException);
  });

  it("imports records via createRecord", async () => {
    const createRecordSpy = vi.spyOn(service, "createRecord").mockResolvedValue({ id: "r1" } as any);
    const result = await service.importRecords(
      {
        records: [
          {
            merchantId: "m1",
            recordDate: "2025-01-01",
            meterReading: 1,
            electricityUsed: 1,
            amount: 1
          },
          {
            merchantId: "m1",
            recordDate: "2025-02-01",
            meterReading: 2,
            electricityUsed: 2,
            amount: 2
          }
        ]
      },
      UserRole.SYS_ADMIN
    );
    expect(createRecordSpy).toHaveBeenCalledTimes(2);
    expect(result.count).toBe(2);
  });

  it("exports records to CSV", async () => {
    vi.spyOn(service as any, "listRecords").mockResolvedValue({
      data: [
        {
          merchant: { name: "供电 1" },
          recordDate: new Date("2025-01-10"),
          meterReading: 100,
          electricityUsed: 50,
          amount: 30
        }
      ],
      meta: {}
    });

    const result = await service.exportRecords({}, UserRole.SYS_ADMIN);
    expect(result.filename).toMatch(/electricity-records/);
    expect(result.content).toContain("merchantName");
    expect(result.content).toContain("供电 1");
  });
});
