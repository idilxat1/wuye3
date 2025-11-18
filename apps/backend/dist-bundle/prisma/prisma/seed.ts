import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PASSWORD_SALT_ROUNDS } from "../src/auth/constants";

const prisma = new PrismaClient();

async function main() {
  const username = "idilxat";
  const plainPassword = "Ds200604";
  const hashedPassword = await bcrypt.hash(plainPassword, PASSWORD_SALT_ROUNDS);

  await prisma.user.upsert({
    where: { username },
    update: {
      password: hashedPassword,
      name: "系统管理员",
      role: UserRole.SYS_ADMIN
    },
    create: {
      username,
      password: hashedPassword,
      name: "系统管理员",
      role: UserRole.SYS_ADMIN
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
