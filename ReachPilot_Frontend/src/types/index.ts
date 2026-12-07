
export type Page =
  | 'home'
  | 'signup'
  | 'login'
  | 'profile'
  | 'discover'
  | 'startups'
  | 'studio'
  | 'tracker';

export type Founder = {
  id?: string;
  name: string;
  initials: string;
  role: string;
  company: string;
  sector: string;
  city: string;
  bio: string;
  tags: string[];

  // Contact and source transparency
  email?: string;
  emailStatus?: 'unknown' | 'unverified' | 'provider_reported' | 'verified';
  linkedinUrl?: string;
  website?: string;
  source?: string;
  sourceUrl?: string;
  sourceType?: 
    | 'official_company'
    | 'government_portal'
    | 'accelerator'
    | 'licensed_dataset'
    | 'user_submitted'
    | 'demo';
};
