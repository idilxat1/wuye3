"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseMaintenanceModule = void 0;
const common_1 = require("@nestjs/common");
const database_maintenance_service_1 = require("./database-maintenance.service");
const database_maintenance_controller_1 = require("./database-maintenance.controller");
const logs_module_1 = require("../logs/logs.module");
let DatabaseMaintenanceModule = class DatabaseMaintenanceModule {
};
exports.DatabaseMaintenanceModule = DatabaseMaintenanceModule;
exports.DatabaseMaintenanceModule = DatabaseMaintenanceModule = __decorate([
    (0, common_1.Module)({
        imports: [logs_module_1.LogsModule],
        controllers: [database_maintenance_controller_1.DatabaseMaintenanceController],
        providers: [database_maintenance_service_1.DatabaseMaintenanceService]
    })
], DatabaseMaintenanceModule);
