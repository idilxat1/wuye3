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
exports.PropertyBillsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const fees_service_1 = require("./fees.service");
const create_bill_dto_1 = require("./dto/create-bill.dto");
const update_bill_dto_1 = require("./dto/update-bill.dto");
const query_bill_dto_1 = require("./dto/query-bill.dto");
const update_bill_status_dto_1 = require("./dto/update-bill-status.dto");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const logs_service_1 = require("../logs/logs.service");
let PropertyBillsController = class PropertyBillsController {
    constructor(feesService, logsService) {
        this.feesService = feesService;
        this.logsService = logsService;
    }
    async create(user, dto) {
        const result = await this.feesService.createBill(dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Create Property Bill", "property-bill", { billId: result.id });
        return result;
    }
    findAll(user, query) {
        return this.feesService.listBills(query, user.role, user.companyId ?? undefined);
    }
    async update(user, id, dto) {
        const result = await this.feesService.updateBill(id, dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Update Property Bill", "property-bill", { billId: id });
        return result;
    }
    async updateStatus(user, id, dto) {
        const result = await this.feesService.updateBillStatus(id, dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Update Property Bill Status", "property-bill", {
            billId: id,
            status: dto.status
        });
        return result;
    }
    async export(user, query, res) {
        const file = await this.feesService.exportBills(query, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Export Property Bills", "property-bill", { filename: file.filename });
        res.setHeader("Content-Type", file.mimeType);
        res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
        return res.send(file.buffer);
    }
};
exports.PropertyBillsController = PropertyBillsController;
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_bill_dto_1.CreateBillDto]),
    __metadata("design:returntype", Promise)
], PropertyBillsController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_bill_dto_1.QueryBillDto]),
    __metadata("design:returntype", void 0)
], PropertyBillsController.prototype, "findAll", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Put)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_bill_dto_1.UpdateBillDto]),
    __metadata("design:returntype", Promise)
], PropertyBillsController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Patch)(":id/status"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_bill_status_dto_1.UpdateBillStatusDto]),
    __metadata("design:returntype", Promise)
], PropertyBillsController.prototype, "updateStatus", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)("export/excel"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_bill_dto_1.QueryBillDto, Object]),
    __metadata("design:returntype", Promise)
], PropertyBillsController.prototype, "export", null);
exports.PropertyBillsController = PropertyBillsController = __decorate([
    (0, swagger_1.ApiTags)("property-bills"),
    (0, common_1.Controller)("fees/bills"),
    __metadata("design:paramtypes", [fees_service_1.FeesService,
        logs_service_1.LogsService])
], PropertyBillsController);
