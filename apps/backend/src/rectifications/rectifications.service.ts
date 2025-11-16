import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, RectificationStatus, UserRole, IssueType } from "@prisma/client";
import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType
} from "docx";
import { PrismaService } from "../prisma/prisma.service";
import { CreateRectificationDto } from "./dto/create-rectification.dto";
import { UpdateRectificationStatusDto } from "./dto/update-rectification-status.dto";
import { ReportRectificationDto } from "./dto/report-rectification.dto";
import { QueryRectificationDto } from "./dto/query-rectification.dto";

@Injectable()
export class RectificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateRectificationDto) {
    await this.ensureCompanyCommunityRelation(dto.companyId, dto.communityId);

    return this.prisma.rectificationNotice.create({
      data: {
        companyId: dto.companyId,
        communityId: dto.communityId,
        issueDate: new Date(dto.issueDate),
        deadlineDays: dto.deadlineDays,
        status: RectificationStatus.PENDING,
        issues: {
          create: dto.issues.map((issue) => ({
            content: issue.content,
            type: issue.type
          }))
        }
      },
      include: {
        issues: true
      }
    });
  }

  async findAll(query: QueryRectificationDto, role: UserRole, currentCompanyId?: string) {
    const { page, size, companyId, communityId, status } = query;
    const where: Prisma.RectificationNoticeWhereInput = {
      ...(status ? { status } : {}),
      ...(communityId ? { communityId } : {}),
      ...(role === UserRole.PROPERTY_ADMIN
        ? { companyId: currentCompanyId }
        : companyId
          ? { companyId }
          : {})
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.rectificationNotice.findMany({
        where,
        include: {
          company: true,
          community: true,
          issues: true
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * size,
        take: size
      }),
      this.prisma.rectificationNotice.count({ where })
    ]);

    return {
      data,
      meta: {
        total,
        page,
        size,
        totalPages: Math.ceil(total / size) || 1
      }
    };
  }

  async findOne(id: string, role: UserRole, currentCompanyId?: string) {
    const notice = await this.prisma.rectificationNotice.findUnique({
      where: { id },
      include: {
        company: true,
        community: true,
        issues: true
      }
    });
    if (!notice) {
      throw new NotFoundException("Rectification notice not found");
    }
    if (role === UserRole.PROPERTY_ADMIN && notice.companyId !== currentCompanyId) {
      throw new BadRequestException("Access denied");
    }
    return notice;
  }

  async accept(id: string, role: UserRole, currentCompanyId?: string) {
    if (role !== UserRole.PROPERTY_ADMIN) {
      throw new BadRequestException("Only property administrators can accept notices");
    }

    const notice = await this.ensureNoticeOwnedByCompany(id, currentCompanyId);
    if (notice.status !== RectificationStatus.PENDING) {
      throw new BadRequestException("Only pending notices can be accepted");
    }

    return this.prisma.rectificationNotice.update({
      where: { id },
      data: {
        status: RectificationStatus.ACCEPTED,
        acceptedAt: new Date()
      }
    });
  }

  async report(id: string, dto: ReportRectificationDto, role: UserRole, currentCompanyId?: string) {
    if (role !== UserRole.PROPERTY_ADMIN) {
      throw new BadRequestException("Only property administrators can report rectifications");
    }

    const notice = await this.ensureNoticeOwnedByCompany(id, currentCompanyId);
    const reportableStatuses: RectificationStatus[] = [RectificationStatus.ACCEPTED, RectificationStatus.REJECTED];
    if (!reportableStatuses.includes(notice.status)) {
      throw new BadRequestException("Notice must be accepted or rejected to report measures");
    }

    const issueIds = notice.issues.map((issue) => issue.id);
    dto.measures.forEach((measure) => {
      if (!issueIds.includes(measure.issueId)) {
        throw new BadRequestException(`Invalid issueId ${measure.issueId}`);
      }
    });

    for (const measure of dto.measures) {
      await this.prisma.rectificationIssue.update({
        where: { id: measure.issueId },
        data: {
          rectificationMeasure: measure.measure,
          attachments: measure.attachments ?? []
        }
      });
    }

    return this.prisma.rectificationNotice.update({
      where: { id },
      data: {
        status: RectificationStatus.REPORTED,
        reportedAt: new Date()
      }
    });
  }

  async review(id: string, dto: UpdateRectificationStatusDto, role: UserRole) {
    if (role !== UserRole.SYS_ADMIN) {
      throw new BadRequestException("Only system administrators can review rectifications");
    }

    const notice = await this.findOne(id, role);
    if (notice.status !== RectificationStatus.REPORTED) {
      throw new BadRequestException("Only reported notices can be reviewed");
    }

    if (dto.status === RectificationStatus.REJECTED && !dto.rejectReason) {
      throw new BadRequestException("Reject reason is required when rejecting");
    }

    return this.prisma.rectificationNotice.update({
      where: { id },
      data: {
        status: dto.status,
        rejectReason: dto.status === RectificationStatus.REJECTED ? dto.rejectReason ?? null : null,
        reviewedAt: new Date()
      }
    });
  }

  async export(id: string, role: UserRole, currentCompanyId?: string) {
    const notice = await this.findOne(id, role, currentCompanyId);
    if (notice.status !== RectificationStatus.PASSED) {
      throw new BadRequestException("Only passed rectifications can be exported");
    }
    const doc = this.buildDocument(notice);
    const buffer = await Packer.toBuffer(doc);
    const fileName = `rectification-${notice.community.name}-${notice.issueDate.toISOString().split("T")[0]}.docx`;
    return {
      filename: fileName,
      buffer
    };
  }

  private async ensureNoticeOwnedByCompany(id: string, companyId?: string) {
    if (!companyId) {
      throw new BadRequestException("Company context is required");
    }
    const notice = await this.prisma.rectificationNotice.findUnique({
      where: { id },
      include: { issues: true }
    });
    if (!notice) {
      throw new NotFoundException("Rectification notice not found");
    }
    if (notice.companyId !== companyId) {
      throw new BadRequestException("Access denied");
    }
    return notice;
  }

  private async ensureCompanyCommunityRelation(companyId: string, communityId: string) {
    const community = await this.prisma.community.findUnique({
      where: { id: communityId }
    });
    if (!community || community.companyId !== companyId) {
      throw new BadRequestException("Community does not belong to selected company");
    }
  }

  private buildDocument(notice: Awaited<ReturnType<RectificationsService["findOne"]>>) {
    const issueTable = new Table({
      width: {
        size: 100,
        type: WidthType.PERCENTAGE
      },
      rows: [
        new TableRow({
          children: ["序号", "问题内容", "问题类型", "整改措施"].map(
            (text) =>
              new TableCell({
                children: [
                  new Paragraph({
                    children: [new TextRun({ text, bold: true })]
                  })
                ]
              })
          )
        }),
        ...notice.issues.map((issue, index) =>
          new TableRow({
            children: [
              new TableCell({ children: [new Paragraph(String(index + 1))] }),
              new TableCell({ children: [new Paragraph(issue.content)] }),
              new TableCell({ children: [new Paragraph(this.mapIssueType(issue.type))] }),
              new TableCell({
                children: [
                  new Paragraph(
                    issue.rectificationMeasure ?? "（整改措施待填写）"
                  )
                ]
              })
            ]
          })
        )
      ]
    });

    const doc = new Document({
      sections: [
        {
          properties: {},
          children: [
            new Paragraph({
              text: "整改回复",
              heading: HeadingLevel.TITLE,
              alignment: AlignmentType.CENTER
            }),
            new Paragraph({
              children: [
                new TextRun({ text: "企业名称：", bold: true }),
                new TextRun(notice.company.name)
              ]
            }),
            new Paragraph({
              children: [
                new TextRun({ text: "小区名称：", bold: true }),
                new TextRun(notice.community.name)
              ]
            }),
            new Paragraph({
              children: [
                new TextRun({ text: "下发日期：", bold: true }),
                new TextRun(notice.issueDate.toISOString().split("T")[0])
              ]
            }),
            new Paragraph({
              children: [
                new TextRun({ text: "整改时限（天）：", bold: true }),
                new TextRun(String(notice.deadlineDays))
              ]
            }),
            new Paragraph({
              children: [
                new TextRun({ text: "审核状态：", bold: true }),
                new TextRun("通过")
              ]
            }),
            new Paragraph({ text: " " }),
            issueTable,
            new Paragraph({ text: " " }),
            new Paragraph({
              children: [
                new TextRun({
                  text: `审核日期：${notice.reviewedAt?.toISOString().split("T")[0] ?? ""}`
                })
              ]
            })
          ]
        }
      ]
    });

    return doc;
  }

  private mapIssueType(type: IssueType) {
    const mapping: Record<IssueType, string> = {
      PERFORMANCE: "履约不到位",
      SAFETY: "安全问题",
      FIRE: "消防问题",
      PROFIT: "公共收益问题",
      OTHER: "其他问题"
    };
    return mapping[type] ?? type;
  }
}
