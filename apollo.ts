// Apollo.io People Search API
// Docs: https://apolloio.github.io/apollo-api-docs/

const APOLLO_BASE = 'https://api.apollo.io/v1';

export async function apolloSearchPeople(params: {
  personTitles?: string[];
  personSeniorities?: string[];
  contactEmailStatusV2?: string[];
  organizationNumEmployeesRanges?: string[];
  page?: number;
  perPage?: number;
  qOrganizationName?: string;
}) {
  const res = await fetch(`${APOLLO_BASE}/mixed_people/search`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
      'X-Api-Key': process.env.APOLLO_API_KEY!,
    },
    body: JSON.stringify({
      ...params,
      per_page: params.perPage ?? 25,
      page: params.page ?? 1,
      // Reveal emails/phones when available
      reveal_personal_emails: false,
      reveal_phone_number: true,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Apollo search failed: ${res.status} ${err}`);
  }
  return res.json();
}
