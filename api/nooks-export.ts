import type { NextApiRequest, NextApiResponse } from 'next';
import { toNooksCSV } from '../../lib/nooks';
import type { Contact } from '../../lib/types';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const auth = req.headers.authorization;
  if (auth !== `Bearer ${process.env.TAILORING_PASSWORD}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { contacts } = req.body as { contacts: Contact[] };
  if (!contacts?.length) return res.status(400).json({ error: 'No contacts' });

  const csv = toNooksCSV(contacts);
  const dialCount = contacts.filter(c => c.phone && c.phone !== '—').length;

  if (dialCount === 0) {
    return res.status(400).json({ error: 'No contacts with phone numbers for Nooks export' });
  }

  const filename = `nooks_dials_${new Date().toISOString().slice(0, 10)}.csv`;
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('X-Dial-Count', String(dialCount));
  return res.status(200).send(csv);
}
