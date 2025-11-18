"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_process_1 = __importDefault(require("node:process"));
exports.default = () => ({
    nodeEnv: node_process_1.default.env.NODE_ENV ?? "development",
    app: {
        port: Number(node_process_1.default.env.PORT ?? 4000)
    },
    database: {
        url: node_process_1.default.env.DATABASE_URL ?? ""
    },
    auth: {
        jwtSecret: node_process_1.default.env.JWT_SECRET ?? "change-me",
        jwtExpiresIn: node_process_1.default.env.JWT_EXPIRES_IN ?? "2h"
    }
});
