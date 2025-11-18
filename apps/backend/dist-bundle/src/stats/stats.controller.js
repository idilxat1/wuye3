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
exports.StatsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const stats_service_1 = require("./stats.service");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const rectification_filter_dto_1 = require("./dto/rectification-filter.dto");
let StatsController = class StatsController {
    constructor(statsService) {
        this.statsService = statsService;
    }
    admin() {
        return this.statsService.adminOverview();
    }
    property(user) {
        const companyId = this.ensureCompanyContext(user);
        return this.statsService.propertyOverview(companyId);
    }
    rectifications(user) {
        const companyId = user.role === client_1.UserRole.PROPERTY_ADMIN ? user.companyId ?? undefined : undefined;
        return this.statsService.rectificationTrend(companyId);
    }
    rectificationOverview(user, query) {
        const companyId = user.role === client_1.UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
        const range = this.resolveDateRange(query);
        return this.statsService.rectificationOverview(companyId, range);
    }
    fees(user) {
        const companyId = user.role === client_1.UserRole.PROPERTY_ADMIN ? user.companyId ?? undefined : undefined;
        return this.statsService.feeCollectionTrend(companyId);
    }
    alerts(user) {
        const companyId = user.role === client_1.UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
        return this.statsService.getAlerts(companyId);
    }
    ensureCompanyContext(user) {
        if (!user.companyId) {
            throw new common_1.BadRequestException("当前账号未绑定所属企业，无法查看数据统计");
        }
        return user.companyId;
    }
    resolveDateRange(query) {
        const start = query.start ? new Date(query.start) : undefined;
        const end = query.end ? new Date(query.end) : undefined;
        if (start && Number.isNaN(start.getTime())) {
            throw new common_1.BadRequestException("开始时间格式不正确");
        }
        if (end && Number.isNaN(end.getTime())) {
            throw new common_1.BadRequestException("结束时间格式不正确");
        }
        if (start && end && start > end) {
            throw new common_1.BadRequestException("开始时间不能大于结束时间");
        }
        return start || end ? { start, end } : undefined;
    }
};
exports.StatsController = StatsController;
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN),
    (0, common_1.Get)("admin"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], StatsController.prototype, "admin", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)("property"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StatsController.prototype, "property", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)("rectifications"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StatsController.prototype, "rectifications", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)("rectifications/overview"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, rectification_filter_dto_1.RectificationFilterDto]),
    __metadata("design:returntype", void 0)
], StatsController.prototype, "rectificationOverview", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)("fees"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StatsController.prototype, "fees", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)("alerts"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StatsController.prototype, "alerts", null);
exports.StatsController = StatsController = __decorate([
    (0, swagger_1.ApiTags)("stats"),
    (0, common_1.Controller)("stats"),
    __metadata("design:paramtypes", [stats_service_1.StatsService])
], StatsController);
