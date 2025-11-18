"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RectificationsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const exceljs_1 = __importDefault(require("exceljs"));
const docx_1 = require("docx");
const prisma_service_1 = require("../prisma/prisma.service");
let RectificationsService = class RectificationsService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(dto) {
        await this.ensureCompanyCommunityRelation(dto.companyId, dto.communityId);
        return this.prisma.rectificationNotice.create({
            data: {
                companyId: dto.companyId,
                communityId: dto.communityId,
                issueDate: new Date(dto.issueDate),
                deadlineDays: dto.deadlineDays,
                status: client_1.RectificationStatus.PENDING,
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
    async findAll(query, role, currentCompanyId) {
        const { page, size } = query;
        const where = this.buildRectificationWhere(query, role, currentCompanyId);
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
    async exportList(query, role, currentCompanyId) {
        const where = this.buildRectificationWhere(query, role, currentCompanyId);
        const notices = await this.prisma.rectificationNotice.findMany({
            where,
            include: {
                company: true,
                community: true,
                issues: true
            },
            orderBy: { issueDate: "desc" }
        });
        const workbook = new exceljs_1.default.Workbook();
        const sheet = workbook.addWorksheet("整改通知");
        sheet.columns = [
            { header: "物业企业", key: "companyName", width: 24 },
            { header: "企业法人", key: "legalPerson", width: 16 },
            { header: "法人电话", key: "legalPhone", width: 16 },
            { header: "小区名称", key: "communityName", width: 20 },
            { header: "问题分类", key: "issueType", width: 16 },
            { header: "问题内容", key: "issueContent", width: 40 },
            { header: "整改措施", key: "measure", width: 40 }
        ];
        sheet.getRow(1).font = { bold: true };
        notices.forEach((notice) => {
            if (!notice.issues.length) {
                sheet.addRow({
                    companyName: notice.company.name,
                    legalPerson: notice.company.legalPerson,
                    legalPhone: notice.company.legalPhone,
                    communityName: notice.community.name,
                    issueType: "",
                    issueContent: "",
                    measure: ""
                });
                return;
            }
            notice.issues.forEach((issue) => {
                sheet.addRow({
                    companyName: notice.company.name,
                    legalPerson: notice.company.legalPerson,
                    legalPhone: notice.company.legalPhone,
                    communityName: notice.community.name,
                    issueType: this.mapIssueType(issue.type),
                    issueContent: issue.content,
                    measure: issue.rectificationMeasure ?? "（整改措施待填写）"
                });
            });
        });
        sheet.eachRow((row, rowNumber) => {
            if (rowNumber === 1) {
                row.alignment = { vertical: "middle", horizontal: "center" };
            }
            else {
                row.alignment = { vertical: "top", wrapText: true };
            }
        });
        const buffer = await workbook.xlsx.writeBuffer();
        return {
            buffer,
            filename: `rectifications-${new Date().toISOString().split("T")[0]}.xlsx`
        };
    }
    async findOne(id, role, currentCompanyId) {
        const notice = await this.prisma.rectificationNotice.findUnique({
            where: { id },
            include: {
                company: true,
                community: true,
                issues: true
            }
        });
        if (!notice) {
            throw new common_1.NotFoundException("Rectification notice not found");
        }
        if (role === client_1.UserRole.PROPERTY_ADMIN && notice.companyId !== currentCompanyId) {
            throw new common_1.BadRequestException("Access denied");
        }
        return notice;
    }
    async accept(id, role, currentCompanyId) {
        if (role !== client_1.UserRole.PROPERTY_ADMIN) {
            throw new common_1.BadRequestException("Only property administrators can accept notices");
        }
        const notice = await this.ensureNoticeOwnedByCompany(id, currentCompanyId);
        if (notice.status !== client_1.RectificationStatus.PENDING) {
            throw new common_1.BadRequestException("Only pending notices can be accepted");
        }
        return this.prisma.rectificationNotice.update({
            where: { id },
            data: {
                status: client_1.RectificationStatus.ACCEPTED,
                acceptedAt: new Date()
            }
        });
    }
    async report(id, dto, role, currentCompanyId) {
        if (role !== client_1.UserRole.PROPERTY_ADMIN) {
            throw new common_1.BadRequestException("Only property administrators can report rectifications");
        }
        const notice = await this.ensureNoticeOwnedByCompany(id, currentCompanyId);
        const reportableStatuses = [client_1.RectificationStatus.ACCEPTED, client_1.RectificationStatus.REJECTED];
        if (!reportableStatuses.includes(notice.status)) {
            throw new common_1.BadRequestException("Notice must be accepted or rejected to report measures");
        }
        const issueIds = notice.issues.map((issue) => issue.id);
        dto.measures.forEach((measure) => {
            if (!issueIds.includes(measure.issueId)) {
                throw new common_1.BadRequestException(`Invalid issueId ${measure.issueId}`);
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
                status: client_1.RectificationStatus.REPORTED,
                reportedAt: new Date()
            }
        });
    }
    async review(id, dto, role) {
        if (role !== client_1.UserRole.SYS_ADMIN) {
            throw new common_1.BadRequestException("Only system administrators can review rectifications");
        }
        const notice = await this.findOne(id, role);
        if (notice.status !== client_1.RectificationStatus.REPORTED) {
            throw new common_1.BadRequestException("Only reported notices can be reviewed");
        }
        if (dto.status === client_1.RectificationStatus.REJECTED && !dto.rejectReason) {
            throw new common_1.BadRequestException("Reject reason is required when rejecting");
        }
        return this.prisma.rectificationNotice.update({
            where: { id },
            data: {
                status: dto.status,
                rejectReason: dto.status === client_1.RectificationStatus.REJECTED ? dto.rejectReason ?? null : null,
                reviewedAt: new Date()
            }
        });
    }
    async export(id, role, currentCompanyId) {
        const notice = await this.findOne(id, role, currentCompanyId);
        if (notice.status !== client_1.RectificationStatus.PASSED) {
            throw new common_1.BadRequestException("Only passed rectifications can be exported");
        }
        const doc = this.buildDocument(notice);
        const buffer = await docx_1.Packer.toBuffer(doc);
        const fileName = `rectification-${notice.community.name}-${notice.issueDate.toISOString().split("T")[0]}.docx`;
        return {
            filename: fileName,
            buffer
        };
    }
    async ensureNoticeOwnedByCompany(id, companyId) {
        if (!companyId) {
            throw new common_1.BadRequestException("Company context is required");
        }
        const notice = await this.prisma.rectificationNotice.findUnique({
            where: { id },
            include: { issues: true }
        });
        if (!notice) {
            throw new common_1.NotFoundException("Rectification notice not found");
        }
        if (notice.companyId !== companyId) {
            throw new common_1.BadRequestException("Access denied");
        }
        return notice;
    }
    async ensureCompanyCommunityRelation(companyId, communityId) {
        const community = await this.prisma.community.findUnique({
            where: { id: communityId }
        });
        if (!community || community.companyId !== companyId) {
            throw new common_1.BadRequestException("Community does not belong to selected company");
        }
    }
    buildDocument(notice) {
        const issueTable = new docx_1.Table({
            width: {
                size: 100,
                type: docx_1.WidthType.PERCENTAGE
            },
            rows: [
                new docx_1.TableRow({
                    children: ["序号", "问题内容", "问题类型", "整改措施"].map((text) => new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                children: [new docx_1.TextRun({ text, bold: true })]
                            })
                        ]
                    }))
                }),
                ...notice.issues.map((issue, index) => new docx_1.TableRow({
                    children: [
                        new docx_1.TableCell({ children: [new docx_1.Paragraph(String(index + 1))] }),
                        new docx_1.TableCell({ children: [new docx_1.Paragraph(issue.content)] }),
                        new docx_1.TableCell({ children: [new docx_1.Paragraph(this.mapIssueType(issue.type))] }),
                        new docx_1.TableCell({
                            children: [
                                new docx_1.Paragraph(issue.rectificationMeasure ?? "（整改措施待填写）")
                            ]
                        })
                    ]
                }))
            ]
        });
        const doc = new docx_1.Document({
            sections: [
                {
                    properties: {},
                    children: [
                        new docx_1.Paragraph({
                            text: "整改回复",
                            heading: docx_1.HeadingLevel.TITLE,
                            alignment: docx_1.AlignmentType.CENTER
                        }),
                        new docx_1.Paragraph({
                            children: [
                                new docx_1.TextRun({ text: "企业名称：", bold: true }),
                                new docx_1.TextRun(notice.company.name)
                            ]
                        }),
                        new docx_1.Paragraph({
                            children: [
                                new docx_1.TextRun({ text: "小区名称：", bold: true }),
                                new docx_1.TextRun(notice.community.name)
                            ]
                        }),
                        new docx_1.Paragraph({
                            children: [
                                new docx_1.TextRun({ text: "下发日期：", bold: true }),
                                new docx_1.TextRun(notice.issueDate.toISOString().split("T")[0])
                            ]
                        }),
                        new docx_1.Paragraph({
                            children: [
                                new docx_1.TextRun({ text: "整改时限（天）：", bold: true }),
                                new docx_1.TextRun(String(notice.deadlineDays))
                            ]
                        }),
                        new docx_1.Paragraph({
                            children: [
                                new docx_1.TextRun({ text: "审核状态：", bold: true }),
                                new docx_1.TextRun("通过")
                            ]
                        }),
                        new docx_1.Paragraph({ text: " " }),
                        issueTable,
                        new docx_1.Paragraph({ text: " " }),
                        new docx_1.Paragraph({
                            children: [
                                new docx_1.TextRun({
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
    mapIssueType(type) {
        const mapping = {
            PERFORMANCE: "履约不到位",
            SAFETY: "安全问题",
            FIRE: "消防问题",
            PROFIT: "公共收益问题",
            OTHER: "其他问题"
        };
        return mapping[type] ?? type;
    }
    buildRectificationWhere(query, role, currentCompanyId) {
        const { companyId, communityId, status, startDate, endDate, keyword } = query;
        const where = {
            ...(status ? { status } : {}),
            ...(communityId ? { communityId } : {}),
            ...(role === client_1.UserRole.PROPERTY_ADMIN
                ? { companyId: currentCompanyId }
                : companyId
                    ? { companyId }
                    : {})
        };
        if (startDate || endDate) {
            const issueDateFilter = {};
            if (startDate) {
                issueDateFilter.gte = new Date(startDate);
            }
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                issueDateFilter.lte = end;
            }
            if (issueDateFilter.gte && issueDateFilter.lte && issueDateFilter.gte > issueDateFilter.lte) {
                throw new common_1.BadRequestException("Start date cannot be after end date");
            }
            where.issueDate = issueDateFilter;
        }
        if (keyword?.trim()) {
            const trimmedKeyword = keyword.trim();
            const keywordFilter = {
                contains: trimmedKeyword,
                mode: "insensitive"
            };
            where.OR = [
                { company: { name: keywordFilter } },
                { community: { name: keywordFilter } },
                { issues: { some: { content: keywordFilter } } }
            ];
        }
        return where;
    }
};
exports.RectificationsService = RectificationsService;
exports.RectificationsService = RectificationsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RectificationsService);
