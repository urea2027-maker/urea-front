import whiteMartinsLogo from '@/assets/brand/white-martins-logo.webp';

/** Companies hosted by the UREA platform. Adding one means adding its id, name and logo here. */
export const COMPANY_IDS = ['white-martins'] as const;

export type CompanyId = (typeof COMPANY_IDS)[number];

export interface Company {
  id: CompanyId;
  name: string;
  logo: string;
}

export const COMPANIES: Record<CompanyId, Company> = {
  'white-martins': { id: 'white-martins', name: 'White Martins', logo: whiteMartinsLogo },
};

/** Company shown before anyone signs in (single-tenant deployment for now). */
export const DEFAULT_COMPANY_ID: CompanyId = 'white-martins';

export function isCompanyId(value: unknown): value is CompanyId {
  return COMPANY_IDS.some((id) => id === value);
}
