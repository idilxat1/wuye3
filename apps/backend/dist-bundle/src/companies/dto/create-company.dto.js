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
exports.CreateCompanyDto = exports.PartyType = void 0;
const class_validator_1 = require("class-validator");
var PartyType;
(function (PartyType) {
    PartyType["SINGLE"] = "SINGLE";
    PartyType["JOINT"] = "JOINT";
})(PartyType || (exports.PartyType = PartyType = {}));
class CreateCompanyDto {
}
exports.CreateCompanyDto = CreateCompanyDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], CreateCompanyDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(50),
    __metadata("design:type", String)
], CreateCompanyDto.prototype, "legalPerson", void 0);
__decorate([
    (0, class_validator_1.Matches)(/^1[3-9]\d{9}$/, { message: "legalPhone must be a valid 11-digit mobile number" }),
    __metadata("design:type", String)
], CreateCompanyDto.prototype, "legalPhone", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(50),
    __metadata("design:type", String)
], CreateCompanyDto.prototype, "leader", void 0);
__decorate([
    (0, class_validator_1.Matches)(/^1[3-9]\d{9}$/, { message: "leaderPhone must be a valid 11-digit mobile number" }),
    __metadata("design:type", String)
], CreateCompanyDto.prototype, "leaderPhone", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(32),
    __metadata("design:type", String)
], CreateCompanyDto.prototype, "unifiedCode", void 0);
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateCompanyDto.prototype, "hasParty", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((o) => o.hasParty === true),
    (0, class_validator_1.IsEnum)(PartyType),
    __metadata("design:type", String)
], CreateCompanyDto.prototype, "partyType", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((o) => o.hasParty === true),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateCompanyDto.prototype, "partyMemberCount", void 0);
