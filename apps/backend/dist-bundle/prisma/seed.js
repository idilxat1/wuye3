"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const constants_1 = require("../src/auth/constants");
const prisma = new client_1.PrismaClient();
async function main() {
    const username = "idilxat";
    const plainPassword = "Ds200604";
    const hashedPassword = await bcryptjs_1.default.hash(plainPassword, constants_1.PASSWORD_SALT_ROUNDS);
    await prisma.user.upsert({
        where: { username },
        update: {
            password: hashedPassword,
            name: "系统管理员",
            role: client_1.UserRole.SYS_ADMIN
        },
        create: {
            username,
            password: hashedPassword,
            name: "系统管理员",
            role: client_1.UserRole.SYS_ADMIN
        }
    });
    console.info(`✅ 默认系统管理员账号已准备就绪：${username} / ${plainPassword}`);
}
main()
    .catch((error) => {
    console.error("Seed failed", error);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
