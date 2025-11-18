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
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueryBackupRunDto = exports.RecordBackupRunDto = exports.UpdateBackupPlanDto = exports.CreateBackupPlanDto = exports.QueryBackupPlanDto = void 0;
const mapped_types_1 = require("@nestjs/mapped-types");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
const pagination_query_dto_1 = require("../../common/dto/pagination-query.dto");
class QueryBackupPlanDto extends pagination_query_dto_1.PaginationQueryDto {
}
exports.QueryBackupPlanDto = QueryBackupPlanDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.BackupType),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryBackupPlanDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.MaintenancePlanStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryBackupPlanDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryBackupPlanDto.prototype, "keyword", void 0);
class CreateBackupPlanDto {
    constructor() {
        this.retentionDays = 30;
    }
}
exports.CreateBackupPlanDto = CreateBackupPlanDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreateBackupPlanDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.BackupType),
    __metadata("design:type", String)
], CreateBackupPlanDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateBackupPlanDto.prototype, "scheduleCron", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Object)
], CreateBackupPlanDto.prototype, "retentionDays", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateBackupPlanDto.prototype, "storageEndpoint", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateBackupPlanDto.prototype, "storageRegion", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.MaintenancePlanStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateBackupPlanDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateBackupPlanDto.prototype, "nextRunAt", void 0);
class UpdateBackupPlanDto extends (0, mapped_types_1.PartialType)(CreateBackupPlanDto) {
}
exports.UpdateBackupPlanDto = UpdateBackupPlanDto;
class RecordBackupRunDto {
}
exports.RecordBackupRunDto = RecordBackupRunDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.MaintenanceRunStatus),
    __metadata("design:type", String)
], RecordBackupRunDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordBackupRunDto.prototype, "startedAt", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordBackupRunDto.prototype, "completedAt", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], RecordBackupRunDto.prototype, "durationMs", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], RecordBackupRunDto.prototype, "sizeBytes", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordBackupRunDto.prototype, "artifactUri", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordBackupRunDto.prototype, "checksum", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordBackupRunDto.prototype, "failureReason", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordBackupRunDto.prototype, "nextRunAt", void 0);
class QueryBackupRunDto extends pagination_query_dto_1.PaginationQueryDto {
}
exports.QueryBackupRunDto = QueryBackupRunDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryBackupRunDto.prototype, "planId", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.MaintenanceRunStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryBackupRunDto.prototype, "status", void 0);
