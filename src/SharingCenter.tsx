import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, CheckCircle2, Clock3, Mail, RefreshCw, ShieldCheck, UserPlus, Users, XCircle } from "lucide-react";
import { supabase, type CompanyRole, type WorkspaceCompany } from "./lib/supabase";

type MemberRow = { user_id: string; role: CompanyRole; created_at: string };
type InvitationRow = {
  id: string;
  company_id: string;
  email: string;
  invited_user_id: string;
  role: Exclude<CompanyRole, "owner">;
  status: "pending" | "accepted" | "revoked";
  created_at: string;
  expires_at: string;
};

const assignableRoles: Array<Exclude<CompanyRole, "owner">> = ["admin", "manager", "staff", "read_only"];
const roleHelp: Record<CompanyRole, string> = {
  owner: "Owns the company workspace and controls its membership.",
  admin: "Manages company settings, members and all workspace records.",
  manager: "Works across the workspace and can manage operational records.",
  staff: "Creates and updates operational records; cannot manage membership or delete company records.",
  read_only: "Can view company workspace records without editing them."
};

function friendlyError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function SharingCenter({
  company,
  userId,
  onSwitchWorkspace
}: {
  company?: WorkspaceCompany;
  userId?: string;
  onSwitchWorkspace?: () => void;
}) {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [outgoing, setOutgoing] = useState<InvitationRow[]>([]);
  const [incoming, setIncoming] = useState<InvitationRow[]>([]);
  const [email, setEmail] = useState("");
  const [existingUserId, setExistingUserId] = useState("");
  const [role, setRole] = useState<Exclude<CompanyRole, "owner">>("staff");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [invitationSchemaReady, setInvitationSchemaReady] = useState(true);

  const canManage = Boolean(company && userId && ["owner", "admin"].includes(company.role));

  const refresh = useCallback(async () => {
    if (!supabase || !userId) return;
    setLoading(true);
    setError("");
    try {
      const incomingQuery = supabase.from("company_invitations")
        .select("id,company_id,email,invited_user_id,role,status,created_at,expires_at")
        .eq("invited_user_id", userId).eq("status", "pending").order("created_at", { ascending: false });
      const [incomingResult, memberResult, outgoingResult] = await Promise.all([
        incomingQuery,
        company
          ? supabase.from("company_memberships").select("user_id,role,created_at").eq("company_id", company.id).order("created_at", { ascending: true })
          : Promise.resolve({ data: [], error: null }),
        company && canManage
          ? supabase.from("company_invitations").select("id,company_id,email,invited_user_id,role,status,created_at,expires_at").eq("company_id", company.id).eq("status", "pending").order("created_at", { ascending: false })
          : Promise.resolve({ data: [], error: null })
      ]);

      if (incomingResult.error) {
        setInvitationSchemaReady(false);
        setIncoming([]);
        if (incomingResult.error.message.toLowerCase().includes("company_invitations")) {
          setError("Invitation tracking is not ready yet. Apply the AXIVESTRA company-invitations migration from this PR, then refresh.");
        } else throw incomingResult.error;
      } else {
        setInvitationSchemaReady(true);
        setIncoming((incomingResult.data || []) as InvitationRow[]);
      }
      if (memberResult.error) throw memberResult.error;
      setMembers((memberResult.data || []) as MemberRow[]);
      if (outgoingResult.error) {
        setInvitationSchemaReady(false);
        setOutgoing([]);
        if (!incomingResult.error) setError("Pending invitation history is unavailable until the company-invitations migration is applied.");
      } else setOutgoing((outgoingResult.data || []) as InvitationRow[]);
    } catch (cause) {
      setError("Could not refresh sharing details: " + friendlyError(cause));
    } finally {
      setLoading(false);
    }
  }, [company?.id, canManage, userId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const activeMembers = useMemo(() => members.filter(member => member.role), [members]);

  const inviteByEmail = async (event: FormEvent) => {
    event.preventDefault();
    if (!company || !userId || !supabase || !canManage) return;
    const address = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("invite-company-member", {
        body: { companyId: company.id, email: address, role }
      });
      if (invokeError) throw new Error(invokeError.message || "Invitation request failed.");
      if (!data?.ok) throw new Error(String(data?.error || "The invitation could not be sent."));
      setEmail("");
      setMessage(String(data.message || "Invitation sent."));
      await refresh();
    } catch (cause) {
      setError("Invitation failed: " + friendlyError(cause));
    } finally { setBusy(false); }
  };

  const addExistingAccount = async (event: FormEvent) => {
    event.preventDefault();
    if (!company || !userId || !supabase || !canManage) return;
    const target = existingUserId.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(target)) {
      setError("Enter a valid Supabase Auth user UUID.");
      return;
    }
    setBusy(true); setError(""); setMessage("");
    try {
      const current = members.find(member => member.user_id === target);
      if (current?.role === "owner") throw new Error("Owner membership cannot be changed here.");
      const result = current
        ? await supabase.from("company_memberships").update({ role, updated_by: userId }).eq("company_id", company.id).eq("user_id", target)
        : await supabase.from("company_memberships").insert({ company_id: company.id, user_id: target, role, created_by: userId });
      if (result.error) throw result.error;
      setExistingUserId("");
      setMessage(current ? "Company role updated." : "Existing account added to this company workspace.");
      await refresh();
    } catch (cause) {
      setError("Could not update company access: " + friendlyError(cause));
    } finally { setBusy(false); }
  };

  const changeMemberRole = async (member: MemberRow, nextRole: Exclude<CompanyRole, "owner">) => {
    if (!company || !userId || !supabase || !canManage || member.role === "owner") return;
    if (member.role === nextRole) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { error: updateError } = await supabase.from("company_memberships")
        .update({ role: nextRole, updated_by: userId }).eq("company_id", company.id).eq("user_id", member.user_id);
      if (updateError) throw updateError;
      setMessage("Member role updated.");
      await refresh();
    } catch (cause) {
      setError("Role update failed: " + friendlyError(cause));
    } finally { setBusy(false); }
  };

  const removeMember = async (member: MemberRow) => {
    if (!company || !userId || !supabase || !canManage || member.role === "owner") return;
    if (member.user_id === userId) {
      setError("You cannot remove your own access from this screen. Ask another owner or admin to make that change.");
      return;
    }
    if (!window.confirm("Remove this person's access to " + company.name + "? Their personal account and personal workspace will not be deleted.")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { error: deleteError } = await supabase.from("company_memberships").delete()
        .eq("company_id", company.id).eq("user_id", member.user_id);
      if (deleteError) throw deleteError;
      setMessage("Company workspace access removed.");
      await refresh();
    } catch (cause) {
      setError("Could not remove member: " + friendlyError(cause));
    } finally { setBusy(false); }
  };

  const revokeInvitation = async (invitation: InvitationRow) => {
    if (!supabase || !canManage) return;
    if (!window.confirm("Revoke the pending invitation for " + invitation.email + "?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: rpcError } = await supabase.rpc("revoke_company_invitation", { target_invitation: invitation.id });
      if (rpcError) throw rpcError;
      if (data !== true) throw new Error("This invitation is no longer pending or has already expired.");
      setMessage("Pending invitation revoked.");
      await refresh();
    } catch (cause) {
      setError("Could not revoke invitation: " + friendlyError(cause));
    } finally { setBusy(false); }
  };

  const acceptInvitation = async (invitation: InvitationRow) => {
    if (!supabase || !userId) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: rpcError } = await supabase.rpc("accept_company_invitation", { target_invitation: invitation.id });
      if (rpcError) throw rpcError;
      if (data !== true) throw new Error("This invitation has expired or is no longer available. Ask the company owner to send a new invitation.");
      setMessage("Invitation accepted. Switch to the invited company workspace to open its shared records.");
      await refresh();
    } catch (cause) {
      setError("Could not accept invitation: " + friendlyError(cause));
    } finally { setBusy(false); }
  };

  if (!supabase || !userId) {
    return <section className="data-panel ax-sharing-center">
      <div className="section-heading"><div><span className="section-kicker">WORKSPACE COLLABORATION</span><h2>Sharing & access</h2><p>Share a company workspace with the right people and manage their roles.</p></div></div>
      <div className="sharing-empty"><Users size={25}/><h3>Sign in to use company sharing</h3><p>Sharing is available in a secure Company workspace. Local-only and Personal workspaces stay private.</p>{onSwitchWorkspace && <button className="primary-button" onClick={onSwitchWorkspace}>Sign in / choose a company <ArrowRight size={16}/></button>}</div>
    </section>;
  }

  return <section className="data-panel ax-sharing-center">
    <div className="section-heading">
      <div><span className="section-kicker">WORKSPACE COLLABORATION</span><h2>Sharing & access</h2><p>Invite teammates, review access and control who can enter this company workspace.</p></div>
      <button type="button" className="secondary-button" onClick={() => void refresh()} disabled={loading || busy}><RefreshCw size={15}/> Refresh</button>
    </div>

    {!company ? <div className="sharing-empty"><Users size={25}/><h3>Open a Company workspace</h3><p>Your Personal workspace remains private to your account. Switch to a company workspace to share work with a team.</p>{onSwitchWorkspace && <button className="primary-button" onClick={onSwitchWorkspace}>Choose a company <ArrowRight size={16}/></button>}</div> : <>
      <div className="sharing-workspace-summary">
        <div className="sharing-summary-icon"><Users size={22}/></div>
        <div><span>COMPANY WORKSPACE</span><h3>{company.name}</h3><p>{activeMembers.length} member{activeMembers.length === 1 ? "" : "s"} · Your role: <strong>{company.role.replace("_", " ")}</strong></p></div>
        <span className="sharing-secure-label"><ShieldCheck size={15}/> Membership protected</span>
      </div>

      <div className="sharing-scope-note">
        <strong>What is shared in this workspace?</strong>
        <p>All current company members can access the company's shared records under the existing server-side company membership rules. The role shown below controls editing, approvals and administration.</p>
        <small>Selective per-record and cross-company sharing is not enabled in the current data model. Document file bytes remain in the separate local/PC-linked vault, so this screen does not create public file links or claim cloud document sharing.</small>
      </div>

      {message && <div className="sharing-message" role="status"><CheckCircle2 size={16}/>{message}</div>}
      {error && <div className="sharing-error" role="alert"><XCircle size={16}/>{error}</div>}

      {canManage ? <div className="sharing-grid">
        <article className="sharing-card">
          <div className="sharing-card-title"><Mail size={18}/><div><h3>Invite by email</h3><p>Send a secure account invitation to a new teammate.</p></div></div>
          <form onSubmit={inviteByEmail}>
            <label>Email address<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="colleague@company.com" /></label>
            <label>Workspace role<select value={role} onChange={event => setRole(event.target.value as Exclude<CompanyRole, "owner">)}>{assignableRoles.map(item => <option key={item} value={item}>{item.replace("_", " ")}</option>)}</select></label>
            <button type="submit" className="primary-button" disabled={busy || !invitationSchemaReady}>{busy ? "Please wait…" : "Send invitation"}</button>
          </form>
          <small>Requires the existing Supabase invitation Edge Function and the company-invitations migration. No paid invite service is used.</small>
        </article>
        <article className="sharing-card">
          <div className="sharing-card-title"><UserPlus size={18}/><div><h3>Add an existing account</h3><p>Grant access to someone who already has an AXIVESTRA account.</p></div></div>
          <form onSubmit={addExistingAccount}>
            <label>Supabase user UUID<input required value={existingUserId} onChange={event => setExistingUserId(event.target.value)} placeholder="00000000-0000-4000-8000-000000000000" /></label>
            <label>Workspace role<select value={role} onChange={event => setRole(event.target.value as Exclude<CompanyRole, "owner">)}>{assignableRoles.map(item => <option key={item} value={item}>{item.replace("_", " ")}</option>)}</select></label>
            <button type="submit" className="secondary-button" disabled={busy}>Add / update account</button>
          </form>
          <small>Access changes are enforced by Supabase Row Level Security; this form does not grant owner status.</small>
        </article>
      </div> : <div className="sharing-permission-note"><ShieldCheck size={18}/><div><strong>Member administration is restricted</strong><p>Your role is <b>{company.role.replace("_", " ")}</b>. Only this company's owner or admin can invite, change roles or remove members.</p></div></div>}

      <article className="sharing-card sharing-members-card">
        <div className="sharing-card-title"><Users size={18}/><div><h3>People with workspace access</h3><p>Membership is scoped to this company; it does not change anyone's personal workspace.</p></div></div>
        {loading ? <div className="ax-sharing-skeleton" role="status" aria-label="Loading company members">
          <span className="ax-sharing-skeleton-label">Loading current access…</span>
          {[0,1,2].map(item=><div className="ax-sharing-skeleton-row" key={item}><i/><span><b/><small/></span><em/></div>)}
        </div> : activeMembers.length ? <div className="sharing-member-list">
          {activeMembers.map(member => <div className="sharing-member-row" key={member.user_id}>
            <div className="sharing-member-avatar">{member.role === "owner" ? "O" : member.role === "admin" ? "A" : member.role === "manager" ? "M" : member.role === "read_only" ? "R" : "S"}</div>
            <div className="sharing-member-main"><strong>{member.user_id === userId ? "You" : "Account " + member.user_id.slice(0, 8) + "…"}</strong><small>{roleHelp[member.role]} · added {dateLabel(member.created_at)}</small></div>
            {canManage && member.role !== "owner" ? <div className="sharing-member-actions"><select aria-label={"Role for " + member.user_id} value={member.role} disabled={busy} onChange={event => void changeMemberRole(member, event.target.value as Exclude<CompanyRole, "owner">)}>{assignableRoles.map(item => <option key={item} value={item}>{item.replace("_", " ")}</option>)}</select><button type="button" className="sharing-remove-button" disabled={busy || member.user_id === userId} onClick={() => void removeMember(member)}>Remove</button></div> : <span className="sharing-role-pill">{member.role.replace("_", " ")}</span>}
          </div>)}
        </div> : <p className="sharing-muted">No company memberships were returned.</p>}
      </article>

      {canManage && <article className="sharing-card sharing-invites-card">
        <div className="sharing-card-title"><Clock3 size={18}/><div><h3>Pending invitations</h3><p>Invitations waiting for the recipient to finish account access.</p></div></div>
        {!invitationSchemaReady ? <p className="sharing-muted">Apply the company-invitations database migration to view and revoke pending invitations.</p> : outgoing.length ? <div className="sharing-invite-list">{outgoing.map(invitation => {
          const expired = new Date(invitation.expires_at).getTime() < Date.now();
          return <div className="sharing-invite-row" key={invitation.id}><div><strong>{invitation.email}</strong><small>{invitation.role.replace("_", " ")} · sent {dateLabel(invitation.created_at)} · {expired ? "expired" : "expires " + dateLabel(invitation.expires_at)}</small></div><button type="button" className="sharing-remove-button" disabled={busy} onClick={() => void revokeInvitation(invitation)}>Revoke</button></div>;
        })}</div> : <p className="sharing-muted">No pending invitations.</p>}
      </article>}
    </>}

    {incoming.length > 0 && <article className="sharing-card sharing-incoming-card">
      <div className="sharing-card-title"><Mail size={18}/><div><h3>Invitations for your account</h3><p>Accept a company invitation to use its shared workspace.</p></div></div>
      <div className="sharing-invite-list">{incoming.map(invitation => {
        const expired = new Date(invitation.expires_at).getTime() < Date.now();
        return <div className="sharing-invite-row" key={invitation.id}><div><strong>{invitation.email}</strong><small>{invitation.role.replace("_", " ")} · invited {dateLabel(invitation.created_at)} · {expired ? "expired" : "expires " + dateLabel(invitation.expires_at)}</small></div><button type="button" className="primary-button" disabled={busy || expired} onClick={() => void acceptInvitation(invitation)}>{expired ? "Expired" : "Accept"}</button></div>;
      })}</div>
    </article>}
  </section>;
}
