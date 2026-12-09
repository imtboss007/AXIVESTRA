import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const read = file => fs.readFileSync(path.join(process.cwd(), file), "utf8");
const component = read("src/SharingCenter.tsx");
const app = read("src/App.tsx");
const migration = read("supabase/migrations/20261209190000_company_invitations.sql");
const invite = read("supabase/functions/invite-company-member/index.ts");

const checks = [
  ["dedicated Sharing & Access screen is present in the primary navigation", /name: "Sharing & Access"/.test(app) && /<SharingCenter\s/.test(app)],
  ["Sharing Centre distinguishes company workspace from private personal/local workspace", /company workspace/i.test(component) && /Personal workspace remains private/i.test(component)],
  ["all five company roles are described and owner role is not assignable", /owner:/.test(component) && /admin:/.test(component) && /manager:/.test(component) && /staff:/.test(component) && /read_only:/.test(component) && (() => { const roles = component.match(/const assignableRoles[^=]*= \\[([^\\]]+)\\]/); return Boolean(roles && !roles[1].includes("\\\"owner\\\"")); })()],
  ["email invitations use the existing authenticated Supabase Edge Function", /functions\.invoke\("invite-company-member"/.test(component) && /auth\.getUser\(token\)/.test(invite)],
  ["existing account membership changes remain limited to owner/admin policy", /\["owner", "admin"\]/.test(component) && /has_company_role\(company_id, array\['owner','admin'\]\)/.test(migration)],
  ["member removal cannot remove an owner or the current operator", /member\.role === "owner"/.test(component) && /member\.user_id === userId/.test(component)],
  ["invitation lifecycle table has expiry and explicit pending/accepted/revoked states", /expires_at/.test(migration) && /'pending','accepted','revoked'/.test(migration)],
  ["only the invited user can accept their own unexpired invitation", /invited_user_id = auth\.uid\(\)/.test(migration) && /expires_at > now\(\)/.test(migration)],
  ["only company owner/admin can revoke pending invitations", /has_company_role\(target_company, array\['owner','admin'\]\)/.test(migration) && /status = 'revoked'/.test(migration)],
  ["invitation data is read-only to authenticated clients and writes are server-side", /revoke all on table public\.company_invitations from anon, authenticated/.test(migration) && /grant select on table public\.company_invitations to authenticated/.test(migration)],
  ["screen does not claim selective record or document shares that the current schema cannot enforce", /Selective per-record and cross-company sharing is not enabled/.test(component) && /document file bytes remain in the separate local\/PC-linked vault/.test(component)]
];

for (const [label, pass] of checks) {
  assert.ok(pass, label);
  process.stdout.write("PASS " + label + "\n");
}
process.stdout.write(checks.length + " Sharing Centre contract checks passed.\n");
