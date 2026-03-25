import type { NextApiRequest, NextApiResponse } from 'next';
import { ziSearchContacts } from '../../lib/zoominfo';
import type { Contact, ATSName } from '../../lib/types';

// ATS tech product IDs for ZoomInfo filtering
// Pre-looked-up via ZoomInfo lookup endpoint
const ATS_PRODUCT_IDS: Record<string, string> = {
  Greenhouse: '967',
  // Add more as you look them up via ZoomInfo lookup tool
};

const MGMT_MAP: Record<string, string> = {
  Director:       'Director',
  'VP Level Exec':'VP Level Exec',
  'C Level Exec': 'C Level Exec',
  Manager:        'Manager',
};

// Assign a plausible ATS label to a result (ZoomInfo doesn't return ATS directly
// unless you filter by it; this is a best-effort assignment)
function inferATS(company: string): ATSName {
  const c = company.toLowerCase();
  if (c.includes('greenhouse')) return 'Greenhouse';
  if (c.includes('lever'))      return 'Lever';
  if (c.includes('jazz'))       return 'JazzHR';
  if (c.includes('icims'))      return 'iCIMS';
  if (c.includes('jobvite'))    return 'Jobvite';
  if (c.includes('workday'))    return 'Workday';
  if (c.includes('adp'))        return 'ADP';
  return 'Unknown';
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  // Simple password check
  const auth = req.headers.authorization;
  if (auth !== `Bearer ${process.env.TAILORING_PASSWORD}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { titles, managementLevels, country, atsList, page } = req.body;

  try {
    // Build ZoomInfo query
    const jobTitle = (titles ?? ['Director of Talent Acquisition']).join(' OR ');
    const mgmt = (managementLevels ?? ['Director'])
      .map((m: string) => MGMT_MAP[m] ?? m)
      .join(',');

    // If ATS filter is set and we have a product ID, filter by tech stack
    const techIds = (atsList ?? [])
      .map((a: ATSName) => ATS_PRODUCT_IDS[a])
      .filter(Boolean)
      .join(',');

    const data = await ziSearchContacts({
      jobTitle,
      managementLevel: mgmt,
      country: country ?? 'United States',
      ...(techIds ? { techAttributeTagList: techIds } : {}),
      requiredFields: 'email,phone',
      sort: '-contactAccuracyScore',
      pageSize: 25,
      page: page ?? 1,
    });

    const contacts: Contact[] = (data.data ?? []).map((c: Record<string, string>) => ({
      id: String(c.id),
      firstName: c.firstName ?? '',
      lastName: c.lastName ?? '',
      jobTitle: c.jobTitle ?? '',
      companyName: c.companyName ?? '',
      email: c.email ?? null,
      phone: c.phone ?? c.mobilePhone ?? null,
      ats: inferATS(c.companyName ?? ''),
      zoominfoId: String(c.id),
    }));

    return res.status(200).json({
      contacts,
      total: data.meta?.totalResults ?? contacts.length,
      page: page ?? 1,
    });
  } catch (err: unknown) {
    console.error('[search]', err);
    return res.status(500).json({ error: String(err) });
  }
}
