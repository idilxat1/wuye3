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
exports.ElectricityRecordsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const electricity_service_1 = require("./electricity.service");
const create_record_dto_1 = require("./dto/create-record.dto");
const update_record_dto_1 = require("./dto/update-record.dto");
const query_record_dto_1 = require("./dto/query-record.dto");
const import_records_dto_1 = require("./dto/import-records.dto");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const logs_service_1 = require("../logs/logs.service");
let ElectricityRecordsController = class ElectricityRecordsController {
    constructor(electricityService, logsService) {
        this.electricityService = electricityService;
        this.logsService = logsService;
    }
    async create(user, dto) {
        const result = await this.electricityService.createRecord(dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Create Electricity Record", "electricity-record", { recordId: result.id });
        return result;
    }
    findAll(user, query) {
        return this.electricityService.listRecords(query, user.role, user.companyId ?? undefined);
    }
    async update(user, id, dto) {
        const result = await this.electricityService.updateRecord(id, dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Update Electricity Record", "electricity-record", { recordId: id });
        return result;
    }
    async remove(user, id) {
        const result = await this.electricityService.deleteRecord(id, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Delete Electricity Record", "electricity-record", { recordId: id });
        return result;
    }
    async import(user, dto) {
        const result = await this.electricityService.importRecords(dto, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Import Electricity Records", "electricity-record", { count: result.count });
        return result;
    }
    async export(user, query, res) {
        const file = await this.electricityService.exportRecords(query, user.role, user.companyId ?? undefined);
        await this.logsService.record(user, "Export Electricity Records", "electricity-record", { filename: file.filename });
        res.setHeader("Content-Type", file.mimeType);
        res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
        return res.send(file.buffer);
    }
};
exports.ElectricityRecordsController = ElectricityRecordsController;
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN, client_1.UserRole.SYS_ADMIN),
    (0, common_1.Post)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_record_dto_1.CreateRecordDto]),
    __metadata("design:returntype", Promise)
], ElectricityRecordsController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN, client_1.UserRole.SYS_ADMIN),
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_record_dto_1.QueryRecordDto]),
    __metadata("design:returntype", void 0)
], ElectricityRecordsController.prototype, "findAll", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN, client_1.UserRole.SYS_ADMIN),
    (0, common_1.Put)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_record_dto_1.UpdateRecordDto]),
    __metadata("design:returntype", Promise)
], ElectricityRecordsController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN, client_1.UserRole.SYS_ADMIN),
    (0, common_1.Delete)(":id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ElectricityRecordsController.prototype, "remove", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN, client_1.UserRole.SYS_ADMIN),
    (0, common_1.Post)("import"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, import_records_dto_1.ImportRecordsDto]),
    __metadata("design:returntype", Promise)
], ElectricityRecordsController.prototype, "import", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.UserRole.PROPERTY_ADMIN, client_1.UserRole.SYS_ADMIN),
    (0, common_1.Get)("export/excel"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_record_dto_1.QueryRecordDto, Object]),
    __metadata("design:returntype", Promise)
], ElectricityRecordsController.prototype, "export", null);
exports.ElectricityRecordsController = ElectricityRecordsController = __decorate([
    (0, swagger_1.ApiTags)("electricity-records"),
    (0, common_1.Controller)("electricity/records"),
    __metadata("design:paramtypes", [electricity_service_1.ElectricityService,
        logs_service_1.LogsService])
], ElectricityRecordsController);
