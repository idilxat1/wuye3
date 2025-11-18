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
exports.ElectricityMerchantsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const electricity_service_1 = require("./electricity.service");
const create_merchant_dto_1 = require("./dto/create-merchant.dto");
const update_merchant_dto_1 = require("./dto/update-merchant.dto");
const query_merchant_dto_1 = require("./dto/query-merchant.dto");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const logs_service_1 = require("../logs/logs.service");
let ElectricityMerchantsController = class ElectricityMerchantsController {
    constructor(electricityService, logsService) {
        this.electricityService = electricityService;
        this.logsService = logsService;
    }
    async create(user, dto) {
        const result = await this.electricityService.createMerchant(dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Create Electricity Merchant", "electricity-merchant", { merchantId: result.id });
        return result;
    }
    findAll(user, query) {
        return this.electricityService.listMerchants(query, user.role, user.companyId ?? undefined);
    }
    async update(user, id, dto) {
        const result = await this.electricityService.updateMerchant(id, dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Update Electricity Merchant", "electricity-merchant", { merchantId: id });
        return result;
    }
    async remove(user, id) {
        const result = await this.electricityService.deleteMerchant(id, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Delete Electricity Merchant", "electricity-merchant", { merchantId: id });
        return result;
    }
};
exports.ElectricityMerchantsController = ElectricityMerchantsController;
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN, client_1.UserRole.SYS_ADMIN),
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_merchant_dto_1.CreateMerchantDto]),
    __metadata("design:returntype", Promise)
], ElectricityMerchantsController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN, client_1.UserRole.SYS_ADMIN),
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_merchant_dto_1.QueryMerchantDto]),
    __metadata("design:returntype", void 0)
], ElectricityMerchantsController.prototype, "findAll", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN, client_1.UserRole.SYS_ADMIN),
    (0, common_1.Put)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_merchant_dto_1.UpdateMerchantDto]),
    __metadata("design:returntype", Promise)
], ElectricityMerchantsController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN, client_1.UserRole.SYS_ADMIN),
    (0, common_1.Delete)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ElectricityMerchantsController.prototype, "remove", null);
exports.ElectricityMerchantsController = ElectricityMerchantsController = __decorate([
    (0, swagger_1.ApiTags)("electricity-merchants"),
    (0, common_1.Controller)("electricity/merchants"),
    __metadata("design:paramtypes", [electricity_service_1.ElectricityService,
        logs_service_1.LogsService])
], ElectricityMerchantsController);
