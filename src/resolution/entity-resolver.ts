import { prisma } from "../db.js";
export async function resolveContact(orgId: string, label: string, email?: string) {
  if (email) {
    const hit = await prisma.contact.findFirst({ where: { organizationId: orgId, email } });
    if (hit) return hit;
    return prisma.contact.create({ data: { organizationId: orgId, name: label, email } });
  }
  const byName = await prisma.contact.findFirst({ where: { organizationId: orgId, name: label } });
  return byName ?? prisma.contact.create({ data: { organizationId: orgId, name: label } });
}
