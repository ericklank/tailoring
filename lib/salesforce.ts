// Salesforce pre-flight check — Phase 5
// Uses Salesforce REST API with OAuth2 client credentials
// Requires: Connected App in Salesforce with API access

const SFDC_INSTANCE = process.env.SFDC_INSTANCE_URL ?? '';
const SFDC_API      = `${SFDC_INSTANCE}/services/data/v59.0`;

let _sfToken: string | null = null;
let _sfExpiry: number = 0;

async function getSFToken(): Promise<string> {
  if (_sfToken && Date.now() < _sfExpiry) return _sfToken;

  const r = await fetch(`${SFDC_INSTANCE}/services/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type:    'client_credentials',
      client_id:     process.env.SFDC_CLIENT_ID!,
      client_secret: process.env.SFDC_CLIENT_SECRET!,
    }),
  });
  if (!r.ok) throw new Error(`SFDC auth failed: ${r.status}`);
  const d = await r.json();
  _sfToken  = d.access_token;
  _sfExpiry = Date.now() + 55 * 60 * 1000;
  return _sfToken!;
}

export type PreflightResult =
  | { safe: true }
  | { safe: false; reason: 'open_opportunity' | 'recent_activity' | 'rep_owned' | 'do_not_contact' };

// ── Pre-flight check ──────────────────────────────────────────────────
// Returns safe:true if account is OK to contact, false + reason if blocked
export async function sfdcPreflightCheck(
  companyName: string,
  contactEmail?: string | null
): Promise<PreflightResult> {
  const token = await getSFToken();

  const soql = `
    SELECT Id, Name, OwnerId, Owner.Name, LastActivityDate,
      (SELECT Id FROM Opportunities WHERE IsClosed = false LIMIT 1)
    FROM Account
    WHERE Name LIKE '${companyName.replace(/'/g, "\\'")}%'
    LIMIT 1
  `.trim().replace(/\s+/g, ' ');

  const r = await fetch(`${SFDC_API}/query?q=${encodeURIComponent(soql)}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });
  if (!r.ok) throw new Error(`SFDC query failed: ${r.status}`);
  const data = await r.json();

  if (!data.records?.length) {
    // Account not in SFDC at all — safe to touch
    return { safe: true };
  }

  const acct = data.records[0];

  // 1. Open opportunity → hard block
  if (acct.Opportunities?.records?.length > 0) {
    return { safe: false, reason: 'open_opportunity' };
  }

  // 2. Account owner is a real rep (not Integration User) → block
  const ownerName: string = acct.Owner?.Name ?? '';
  const isIntegrationUser = ownerName.toLowerCase().includes('integration user');
  if (!isIntegrationUser) {
    return { safe: false, reason: 'rep_owned' };
  }

  // 3. Recent activity within 60 days → block
  if (acct.LastActivityDate) {
    const daysSince = (Date.now() - new Date(acct.LastActivityDate).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSince < 60) {
      return { safe: false, reason: 'recent_activity' };
    }
  }

  return { safe: true };
}

// ── Write activity back to SFDC ──────────────────────────────────────
export async function logActivity(params: {
  contactName: string;
  contactEmail: string;
  companyName: string;
  subject: string;
  description: string;
  activityDate: string; // YYYY-MM-DD
}) {
  const token = await getSFToken();

  // First find or create the contact
  const soql = `SELECT Id FROM Contact WHERE Email = '${params.contactEmail}' LIMIT 1`;
  const r = await fetch(`${SFDC_API}/query?q=${encodeURIComponent(soql)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await r.json();
  const contactId = data.records?.[0]?.Id;
  if (!contactId) return; // can't log without a matching contact

  await fetch(`${SFDC_API}/sobjects/Task`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      WhoId:        contactId,
      Subject:      params.subject,
      Description:  params.description,
      ActivityDate: params.activityDate,
      Status:       'Completed',
      Type:         'Email',
    }),
  });
}
