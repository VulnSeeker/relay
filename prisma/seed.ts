import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
async function main() {
  const org = await prisma.organization.upsert({ where: { id: "org_demo" }, update: {}, create: { id: "org_demo", name: "Acme Services" } });
  const user = await prisma.user.upsert({
    where: { email: "owner@acme.test" }, update: {},
    create: { email: "owner@acme.test", name: "Owner", passwordHash: await bcrypt.hash("password", 10) },
  });
  await prisma.membership.upsert({
    where: { userId_organizationId: { userId: user.id, organizationId: org.id } },
    update: { role: "OWNER" }, create: { userId: user.id, organizationId: org.id, role: "OWNER" },
  });
  console.log("Seed OK. Login as owner@acme.test / password, x-org-id=org_demo");
}
main().finally(() => prisma.$disconnect());
