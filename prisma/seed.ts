import { Role, UserStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "../src/config/prisma";
import { env } from "../src/config/env";

async function main() {
  const adminEmail = env.ADMIN_EMAIL;
  const adminPassword = env.ADMIN_PASSWORD;
  const adminPhone = env.ADMIN_PHONE;
  const adminFullName = env.ADMIN_FULL_NAME;

  console.log("🌱 Seeding database...");

  // Check if admin already exists by email or phone number
  const existingAdmin = await prisma.user.findFirst({
    where: {
      OR: [
        { email: adminEmail },
        { phoneNumber: adminPhone }
      ]
    }
  });

  if (existingAdmin) {
    console.log(`⚠️ Admin user with email "${adminEmail}" or phone "${adminPhone}" already exists.`);
    return;
  }

  const hashedPassword = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.create({
    data: {
      fullName: adminFullName,
      email: adminEmail,
      phoneNumber: adminPhone,
      password: hashedPassword,
      role: Role.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  console.log(`✅ Admin user seeded successfully!`);
  console.log(`Email: ${admin.email}`);
  console.log(`Phone: ${admin.phoneNumber}`);
  console.log(`Role: ${admin.role}`);
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });


