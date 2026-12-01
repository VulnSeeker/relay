import { Role } from "@prisma/client";
const rank: Record<Role, number> = { VIEWER: 0, MEMBER: 1, ADMIN: 2, OWNER: 3 };
export const can = (user: Role, required: Role) => rank[user] >= rank[required];
