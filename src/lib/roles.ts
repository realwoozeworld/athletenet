import type { ProfileRole } from "@/lib/database.types";

export type { ProfileRole } from "@/lib/database.types";

export function normalizeRole(value: unknown): ProfileRole {
  if (typeof value !== "string") return "athlete";

  const role = value.toLowerCase();
  if (role.includes("club") || role.includes("manager")) return "club";
  if (role.includes("scout")) return "scout";
  return "athlete";
}
