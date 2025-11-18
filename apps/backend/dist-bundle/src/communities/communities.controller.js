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
exports.CommunitiesController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const communities_service_1 = require("./communities.service");
const create_community_dto_1 = require("./dto/create-community.dto");
const update_community_dto_1 = require("./dto/update-community.dto");
const query_community_dto_1 = require("./dto/query-community.dto");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const logs_service_1 = require("../logs/logs.service");
let CommunitiesController = class CommunitiesController {
    constructor(communitiesService, logsService) {
        this.communitiesService = communitiesService;
        this.logsService = logsService;
    }
    async create(user, dto) {
        const companyId = this.ensureCompanyContext(user);
        const result = await this.communitiesService.create(dto, companyId);
        await this.logsService.record(user, "Create Community", "community", { communityId: result.id });
        return result;
    }
    findAll(user, query) {
        const companyId = user.role === client_1.UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
        return this.communitiesService.findAll(query, companyId);
    }
    findOne(user, id) {
        const companyId = user.role === client_1.UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
        return this.communitiesService.findOne(id, companyId);
    }
    async update(user, id, dto) {
        const companyId = user.role === client_1.UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
        const result = await this.communitiesService.update(id, dto, companyId);
        await this.logsService.record(user, "Update Community", "community", { communityId: id });
        return result;
    }
    async remove(user, id) {
        const companyId = this.ensureCompanyContext(user);
        const result = await this.communitiesService.remove(id, companyId);
        await this.logsService.record(user, "Delete Community", "community", { communityId: id });
        return result;
    }
    async exportExcel(user, query, res) {
        const companyId = user.role === client_1.UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
        const file = await this.communitiesService.exportCommunities(query, companyId);
        await this.logsService.record(user, "Export Communities", "community", { filename: file.filename });
        res.setHeader("Content-Type", file.mimeType);
        res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
        return res.send(file.buffer);
    }
    ensureCompanyContext(user) {
        if (!user.companyId) {
            throw new common_1.BadRequestException("Current user is not linked to a company");
        }
        return user.companyId;
    }
};
exports.CommunitiesController = CommunitiesController;
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_community_dto_1.CreateCommunityDto]),
    __metadata("design:returntype", Promise)
], CommunitiesController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_community_dto_1.QueryCommunityDto]),
    __metadata("design:returntype", void 0)
], CommunitiesController.prototype, "findAll", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CommunitiesController.prototype, "findOne", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Put)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_community_dto_1.UpdateCommunityDto]),
    __metadata("design:returntype", Promise)
], CommunitiesController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Delete)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], CommunitiesController.prototype, "remove", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)("export/excel"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_community_dto_1.QueryCommunityDto, Object]),
    __metadata("design:returntype", Promise)
], CommunitiesController.prototype, "exportExcel", null);
exports.CommunitiesController = CommunitiesController = __decorate([
    (0, swagger_1.ApiTags)("communities"),
    (0, common_1.Controller)("communities"),
    __metadata("design:paramtypes", [communities_service_1.CommunitiesService,
        logs_service_1.LogsService])
], CommunitiesController);
