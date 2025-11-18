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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RectificationsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const rectifications_service_1 = require("./rectifications.service");
const create_rectification_dto_1 = require("./dto/create-rectification.dto");
const update_rectification_status_dto_1 = require("./dto/update-rectification-status.dto");
const report_rectification_dto_1 = require("./dto/report-rectification.dto");
const query_rectification_dto_1 = require("./dto/query-rectification.dto");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const logs_service_1 = require("../logs/logs.service");
let RectificationsController = class RectificationsController {
    constructor(rectificationsService, logsService) {
        this.rectificationsService = rectificationsService;
        this.logsService = logsService;
    }
    async create(user, dto) {
        const result = await this.rectificationsService.create(dto);
        await this.logsService.record(user, "Create Rectification Notice", "rectification", { noticeId: result.id });
        return result;
    }
    findAll(user, query) {
        return this.rectificationsService.findAll(query, user.role, user.companyId ?? undefined);
    }
    async exportList(user, query, res) {
        return this.sendExportList(user, query, res);
    }
    async exportListExcel(user, query, res) {
        return this.sendExportList(user, query, res);
    }
    findOne(user, id) {
        return this.rectificationsService.findOne(id, user.role, user.companyId ?? undefined);
    }
    async accept(user, id) {
        const result = await this.rectificationsService.accept(id, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Accept Rectification", "rectification", { noticeId: id });
        return result;
    }
    async report(user, id, dto) {
        const result = await this.rectificationsService.report(id, dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Report Rectification Measures", "rectification", { noticeId: id });
        return result;
    }
    async review(id, dto, user) {
        const result = await this.rectificationsService.review(id, dto, user.role);
        await this.logsService.record(user, "Review Rectification", "rectification", {
            noticeId: id,
            status: dto.status
        });
        return result;
    }
    async export(user, id, res) {
        const file = await this.rectificationsService.export(id, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Export Rectification", "rectification", { noticeId: id });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
        res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
        return res.send(file.buffer);
    }
    async sendExportList(user, query, res) {
        const file = await this.rectificationsService.exportList(query, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Export Rectification List", "rectification", {
            filters: query
        });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
        return res.send(file.buffer);
    }
};
exports.RectificationsController = RectificationsController;
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN),
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_rectification_dto_1.CreateRectificationDto]),
    __metadata("design:returntype", Promise)
], RectificationsController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_rectification_dto_1.QueryRectificationDto]),
    __metadata("design:returntype", void 0)
], RectificationsController.prototype, "findAll", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)("export"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_rectification_dto_1.QueryRectificationDto, Object]),
    __metadata("design:returntype", Promise)
], RectificationsController.prototype, "exportList", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)("export/excel"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_rectification_dto_1.QueryRectificationDto, Object]),
    __metadata("design:returntype", Promise)
], RectificationsController.prototype, "exportListExcel", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RectificationsController.prototype, "findOne", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Patch)(":id/accept"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], RectificationsController.prototype, "accept", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Patch)(":id/report"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, report_rectification_dto_1.ReportRectificationDto]),
    __metadata("design:returntype", Promise)
], RectificationsController.prototype, "report", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN),
    (0, common_1.Patch)(":id/review"),
    __param(0, (0, common_1.Param)("id")),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_rectification_status_dto_1.UpdateRectificationStatusDto, Object]),
    __metadata("design:returntype", Promise)
], RectificationsController.prototype, "review", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)(":id/export"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], RectificationsController.prototype, "export", null);
exports.RectificationsController = RectificationsController = __decorate([
    (0, swagger_1.ApiTags)("rectifications"),
    (0, common_1.Controller)("rectifications"),
    __metadata("design:paramtypes", [rectifications_service_1.RectificationsService,
        logs_service_1.LogsService])
], RectificationsController);
