export type ATSName =
  | 'Jobvite' | 'Lever' | 'JazzHR' | 'iCIMS' | 'Greenhouse'
  | 'ADP' | 'Dayforce' | 'UKG' | 'SAP SuccessFactors' | 'Workday' | 'Unknown';

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  companyName: string;
  email: string | null;
  phone: string | null;
  ats: ATSName;
  location?: string;
  linkedinUrl?: string;
  zoominfoId?: string;
}

export interface SearchFilters {
  atsList: ATSName[];
  titles: string[];
  managementLevels: string[];
  industry: string;
  country: string;
  page: number;
}

export interface PitchRequest {
  contact?: Contact;
  ats?: string;
  angles: ('speed' | 'ai' | 'ui')[];
}
