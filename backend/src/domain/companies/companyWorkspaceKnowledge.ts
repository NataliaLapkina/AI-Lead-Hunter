import {
  KnowledgeType,
  KnowledgeVerificationStatus,
} from '@prisma/client'
import type {
  CompanyWorkspaceKnowledgeGroupsDto,
  CompanyWorkspaceKnowledgeItemDto,
} from './companyWorkspaceResponse.js'

export type CompanyWorkspaceKnowledgeRow = {
  id: string
  content: string
  type: KnowledgeType
  verificationStatus: KnowledgeVerificationStatus
  sourceType: string | null
  sourceLabel: string | null
  sourceUrl: string | null
  obtainedAt: Date | null
  lastCheckedAt: Date | null
}

function toIsoOrNull(value: Date | null): string | null {
  return value ? value.toISOString() : null
}

function toKnowledgeItem(
  row: CompanyWorkspaceKnowledgeRow,
): CompanyWorkspaceKnowledgeItemDto {
  return {
    id: row.id,
    content: row.content,
    type: row.type,
    verificationStatus: row.verificationStatus,
    sourceType: row.sourceType,
    sourceLabel: row.sourceLabel,
    sourceUrl: row.sourceUrl,
    obtainedAt: toIsoOrNull(row.obtainedAt),
    lastCheckedAt: toIsoOrNull(row.lastCheckedAt),
  }
}

/**
 * Company Workspace knowledge grouping (Workspace-specific).
 * verificationStatus has priority for non-VERIFIED rows.
 * Every eligible item appears in exactly one group.
 * Original type is preserved (AI_INFERENCE never becomes FACT).
 * Do not reuse for Search detail grouping.
 */
export function groupKnowledgeForCompanyWorkspace(
  items: CompanyWorkspaceKnowledgeRow[],
): CompanyWorkspaceKnowledgeGroupsDto {
  const confirmed: CompanyWorkspaceKnowledgeItemDto[] = []
  const observations: CompanyWorkspaceKnowledgeItemDto[] = []
  const aiInferences: CompanyWorkspaceKnowledgeItemDto[] = []
  const userInfo: CompanyWorkspaceKnowledgeItemDto[] = []
  const needsVerification: CompanyWorkspaceKnowledgeItemDto[] = []

  for (const item of items) {
    if (
      item.verificationStatus ===
        KnowledgeVerificationStatus.NEEDS_VERIFICATION ||
      item.verificationStatus === KnowledgeVerificationStatus.ASSUMPTION ||
      item.verificationStatus === KnowledgeVerificationStatus.OUTDATED
    ) {
      needsVerification.push(toKnowledgeItem(item))
      continue
    }

    if (item.verificationStatus !== KnowledgeVerificationStatus.VERIFIED) {
      continue
    }

    if (item.type === KnowledgeType.FACT) {
      confirmed.push(toKnowledgeItem(item))
      continue
    }

    if (item.type === KnowledgeType.OBSERVATION) {
      observations.push(toKnowledgeItem(item))
      continue
    }

    if (item.type === KnowledgeType.AI_INFERENCE) {
      aiInferences.push(toKnowledgeItem(item))
      continue
    }

    if (item.type === KnowledgeType.USER_INFO) {
      userInfo.push(toKnowledgeItem(item))
    }
  }

  return {
    confirmed,
    observations,
    aiInferences,
    userInfo,
    needsVerification,
  }
}

export function countGroupedKnowledgeItems(
  groups: CompanyWorkspaceKnowledgeGroupsDto,
): number {
  return (
    groups.confirmed.length +
    groups.observations.length +
    groups.aiInferences.length +
    groups.userInfo.length +
    groups.needsVerification.length
  )
}
