export const COMPANY_CONTACT_POINTS_LIMIT = 10
export const CONTACTS_LIMIT = 10
export const PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT = 5
export const PERSON_CONTACT_POINTS_GLOBAL_LIMIT = 50
export const KNOWLEDGE_LIMIT = 100

export type CompanyWorkspaceLimitMeta = {
  total: number
  returned: number
  truncated: boolean
}

export type CompanyWorkspaceCompanyDto = {
  id: string
  name: string
  website: string | null
  niche: string | null
  city: string | null
  region: string | null
  country: string | null
  size: string | null
  assessment: string
  interactionStage: string
  workState: string
  updatedAt: string
}

export type CompanyWorkspaceContactPointDto = {
  id: string
  type: string
  value: string
  verificationStatus: string
  isPrimary: boolean
  sourceType: string | null
  sourceLabel: string | null
  sourceUrl: string | null
}

export type CompanyWorkspaceContactDto = {
  id: string
  name: string
  position: string | null
  contactPoints: CompanyWorkspaceContactPointDto[]
}

export type CompanyWorkspaceKnowledgeItemDto = {
  id: string
  content: string
  type: string
  verificationStatus: string
  sourceType: string | null
  sourceLabel: string | null
  sourceUrl: string | null
  obtainedAt: string | null
  lastCheckedAt: string | null
}

export type CompanyWorkspaceKnowledgeGroupsDto = {
  confirmed: CompanyWorkspaceKnowledgeItemDto[]
  observations: CompanyWorkspaceKnowledgeItemDto[]
  aiInferences: CompanyWorkspaceKnowledgeItemDto[]
  userInfo: CompanyWorkspaceKnowledgeItemDto[]
  needsVerification: CompanyWorkspaceKnowledgeItemDto[]
}

export type CompanyWorkspaceLimitsDto = {
  companyContactPoints: CompanyWorkspaceLimitMeta
  contacts: CompanyWorkspaceLimitMeta
  personContactPoints: CompanyWorkspaceLimitMeta
  knowledge: CompanyWorkspaceLimitMeta
}

export type CompanyWorkspaceResponseDto = {
  company: CompanyWorkspaceCompanyDto
  companyContactPoints: CompanyWorkspaceContactPointDto[]
  contacts: CompanyWorkspaceContactDto[]
  knowledge: CompanyWorkspaceKnowledgeGroupsDto
  limits: CompanyWorkspaceLimitsDto
}

export function toLimitMeta(total: number, returned: number): CompanyWorkspaceLimitMeta {
  return {
    total,
    returned,
    truncated: total > returned,
  }
}
