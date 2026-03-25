// Nooks integration
// Phase 3: CSV import (works today)
// Phase 3+: Nooks API auto-push when API key available
// Docs: https://docs.nooks.ai (check your Nooks dashboard for API access)

import type { Contact } from './types';

// Nooks dial list CSV format
// Compatible with Nooks "Import Contacts" flow
const NOOKS_HEADERS = [
  'First Name',
  'Last Name',
  'Phone Number',
  'Company',
  'Title',
  'Email',
  'Tags',
];

function escapeCell(val: string): string {
  return `"${String(val ?? '').replace(/"/g, '""')}"`;
}

export function toNooksCSV(contacts: Contact[]): string {
  // Only export contacts with a phone number — Nooks is a dialer
  const dialable = contacts.filter(c => c.phone && c.phone !== '—');

  const rows = dialable.map(c => [
    c.firstName ?? '',
    c.lastName  ?? '',
    c.phone     ?? '',
    c.companyName ?? '',
    c.jobTitle  ?? '',
    c.email     ?? '',
    c.ats && c.ats !== 'Unknown' ? `ATS:${c.ats}` : '',
  ]);

  return [
    NOOKS_HEADERS.join(','),
    ...rows.map(r => r.map(escapeCell).join(',')),
  ].join('\n');
}

// Phase 3: Nooks API push (stub — enable when API key available)
export async function pushToNooks(contacts: Contact[]) {
  if (!process.env.NOOKS_API_KEY) {
    throw new Error('NOOKS_API_KEY not configured');
  }
  // Nooks API endpoint TBD — check https://docs.nooks.ai for current spec
  // This is a placeholder for the real implementation
  const dialable = contacts.filter(c => c.phone && c.phone !== '—');
  console.log(`[nooks] Would push ${dialable.length} contacts to Nooks dial list`);
  // TODO: implement when Nooks API is available
  return { pushed: dialable.length };
}
