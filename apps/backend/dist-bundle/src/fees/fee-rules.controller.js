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
exports.FeeRulesController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const fees_service_1 = require("./fees.service");
const create_fee_rule_dto_1 = require("./dto/create-fee-rule.dto");
const update_fee_rule_dto_1 = require("./dto/update-fee-rule.dto");
const query_fee_rule_dto_1 = require("./dto/query-fee-rule.dto");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const logs_service_1 = require("../logs/logs.service");
let FeeRulesController = class FeeRulesController {
    constructor(feesService, logsService) {
        this.feesService = feesService;
        this.logsService = logsService;
    }
    async create(user, dto) {
        const result = await this.feesService.createRule(dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Create Fee Rule", "property-fee-rule", { ruleId: result.id });
        return result;
    }
    findAll(user, query) {
        return this.feesService.listRules(query, user.role, user.companyId ?? undefined);
    }
    async update(user, id, dto) {
        const result = await this.feesService.updateRule(id, dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Update Fee Rule", "property-fee-rule", { ruleId: id });
        return result;
    }
    async remove(user, id) {
        const result = await this.feesService.deleteRule(id, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Delete Fee Rule", "property-fee-rule", { ruleId: id });
        return result;
    }
};
exports.FeeRulesController = FeeRulesController;
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_fee_rule_dto_1.CreateFeeRuleDto]),
    __metadata("design:returntype", Promise)
], FeeRulesController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_fee_rule_dto_1.QueryFeeRuleDto]),
    __metadata("design:returntype", void 0)
], FeeRulesController.prototype, "findAll", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Put)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_fee_rule_dto_1.UpdateFeeRuleDto]),
    __metadata("design:returntype", Promise)
], FeeRulesController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN, client_1.UserRole.PROPERTY_ADMIN),
    (0, common_1.Delete)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], FeeRulesController.prototype, "remove", null);
exports.FeeRulesController = FeeRulesController = __decorate([
    (0, swagger_1.ApiTags)("property-fee-rules"),
    (0, common_1.Controller)("fees/rules"),
    __metadata("design:paramtypes", [fees_service_1.FeesService,
        logs_service_1.LogsService])
], FeeRulesController);
