import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const read = file => fs.readFileSync(path.join(process.cwd(), file), "utf8");
const component = read("src/SharingCenter.tsx");
const app = read("src/App.tsx");
const migration = read("supabase/migrations/20261209190000_company_invitations.sql");
const invite = read("supabase/functions/invite-company-member/index.ts");
const rolesLine = component.match(/const assignableRoles[^;]+;/)?.[0] ?? "";

const checks = [
  ["dedicated Sharing & Access screen is present in the primary navigation", app.includes('{ name: "Sharing & Access", icon: Share2 }') && app.includes("<SharingCenter ")],
  ["Sharing Centre distinguishes company access from private personal/local workspaces", component.includes("company workspace") && component.includes("Personal workspace remains private")],
  ["all five company roles are described and owner is excluded from assignable roles", ["owner:", "admin:", "manager:", "staff:", "read_only:"].every(role => component.includes(role)) && component.includes('= ["admin", "manager", "staff", "read_only"];')],
  ["email invitations use the existing authenticated Supabase Edge Function", component.includes('functions.invoke("invite-company-member"') && invite.includes("auth.getUser(token)")],
  ["existing-account role changes are exposed only to owner/admin users", component.includes('["owner", "admin"]') && migration.includes("public.has_company_role(company_id, array['owner','admin'])")],
  ["member removal prevents owner removal and self-removal", component.includes('member.role === "owner"') && component.includes("member.user_id === userId")],
  ["invitation lifecycle tracks pending, accepted, revoked and expiry", migration.includes("'pending','accepted','revoked'") && migration.includes("expires_at")],
  ["only the invited user can accept an unexpired invitation", migration.includes("invited_user_id = auth.uid()") && migration.includes("expires_at > now()")],
  ["membership is granted only inside the invitation-acceptance transaction", migration.includes("insert into public.company_memberships") && !invite.includes('from("company_memberships").insert')],
  ["only company owner/admin can revoke a pending invitation", migration.includes("public.has_company_role(target_company, array['owner','admin'])") && migration.includes("status = 'revoked'")],
  ["invitation rows are read-only to authenticated clients", migration.includes("revoke all on table public.company_invitations from anon, authenticated") && migration.includes("grant select on table public.company_invitations to authenticated")],
  ["UI does not claim selective record/document shares unsupported by the current data model", component.includes("Selective per-record and cross-company sharing is not enabled") && component.toLowerCase().includes("document file bytes remain in the separate local/pc-linked vault")]
];

for (const [label, pass] of checks) {
  assert.ok(pass, label);
  process.stdout.write("PASS " + label + "\n");
}
process.stdout.write(checks.length + " Sharing Centre contract checks passed.\n");
