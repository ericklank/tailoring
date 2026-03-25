import type { Contact } from './types';

// Salesloft People Import CSV format
// Docs: https://help.salesloft.com/s/article/Import-People-into-Salesloft
const SALESLOFT_HEADERS = [
  'first_name',
  'last_name',
  'email_address',
  'title',
  'company',
  'phone',
  'city',
  'state',
  'country',
  'tags',
  'do_not_contact',
];

function escapeCell(val: string): string {
  const str = String(val ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

export function toSalesloftCSV(contacts: Contact[]): string {
  const rows = contacts.map((c) => [
    c.firstName ?? '',
    c.lastName ?? '',
    c.email ?? '',
    c.jobTitle ?? '',
    c.companyName ?? '',
    c.phone ?? '',
    '',                               // city — not in ZI response by default
    '',                               // state
    'United States',
    c.ats && c.ats !== 'Unknown' ? `ATS:${c.ats}` : '',
    'false',
  ]);

  const lines = [
    SALESLOFT_HEADERS.join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  return lines.join('\n');
}
