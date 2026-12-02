import {
  CompanyAssessment,
  CompanyWorkState,
  Prisma,
  type KnowledgeType,
  type KnowledgeVerificationStatus,
} from '@prisma/client'
import {
  COMPANY_CONTACT_POINTS_LIMIT,
  CONTACTS_LIMIT,
  KNOWLEDGE_LIMIT,
  PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT,
} from '../../domain/companies/companyWorkspaceResponse.js'
import type { CompanyWorkspaceKnowledgeRow } from '../../domain/companies/companyWorkspaceKnowledge.js'
import { prisma } from '../prisma.js'

export async function findBusinessById(businessId: string) {
  return prisma.business.findUnique({
    where: { id: businessId },
    select: { id: true },
  })
}

export async function findWorkingCompaniesByBusinessId(businessId: string) {
  return prisma.company.findMany({
    where: {
      businessId,
      workState: {
        not: CompanyWorkState.NOT_STARTED,
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
    select: {
      id: true,
      name: true,
      website: true,
      niche: true,
      city: true,
      assessment: true,
      interactionStage: true,
      workState: true,
      createdAt: true,
      updatedAt: true,
    },
  })
}

export async function findCompanyInBusiness(
  businessId: string,
  companyId: string,
) {
  return prisma.company.findFirst({
    where: {
      id: companyId,
      businessId,
    },
    select: { id: true },
  })
}

export async function findCompanyWorkContextInBusiness(
  businessId: string,
  companyId: string,
) {
  return prisma.company.findFirst({
    where: {
      id: companyId,
      businessId,
    },
    select: {
      id: true,
      assessment: true,
      workState: true,
      updatedAt: true,
    },
  })
}

export async function updateCompanyAssessmentField(
  companyId: string,
  assessment: CompanyAssessment,
) {
  return prisma.company.update({
    where: { id: companyId },
    data: {
      assessment,
    },
    select: {
      id: true,
      assessment: true,
      updatedAt: true,
    },
  })
}

export type StartedCompanyWorkRow = {
  id: string
  workState: CompanyWorkState
  updatedAt: Date
}

export async function tryStartCompanyWorkAtomic(
  businessId: string,
  companyId: string,
): Promise<StartedCompanyWorkRow | null> {
  // Prisma updateMany cannot RETURNING; use parameterized UPDATE ... RETURNING.
  // updatedAt is set explicitly: raw SQL bypasses Prisma @updatedAt.
  const rows = await prisma.$queryRaw<StartedCompanyWorkRow[]>`
    UPDATE "Company"
    SET
      "workState" = CAST(${CompanyWorkState.ACTIVE} AS "CompanyWorkState"),
      "updatedAt" = CURRENT_TIMESTAMP
    WHERE
      id = ${companyId}
      AND "businessId" = ${businessId}
      AND assessment = CAST(${CompanyAssessment.SUITABLE} AS "CompanyAssessment")
      AND "workState" = CAST(${CompanyWorkState.NOT_STARTED} AS "CompanyWorkState")
    RETURNING id, "workState", "updatedAt"
  `

  return rows[0] ?? null
}

export type CompanyWorkspaceTx = Prisma.TransactionClient

export type CompanyWorkspaceCompanyRow = {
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
  updatedAt: Date
}

export type CompanyWorkspaceContactPointRow = {
  id: string
  contactId: string | null
  type: string
  value: string
  verificationStatus: string
  isPrimary: boolean
  sourceType: string | null
  sourceLabel: string | null
  sourceUrl: string | null
}

export type CompanyWorkspaceContactRow = {
  id: string
  name: string
  position: string | null
}

const contactPointSelect = {
  id: true,
  contactId: true,
  type: true,
  value: true,
  verificationStatus: true,
  isPrimary: true,
  sourceType: true,
  sourceLabel: true,
  sourceUrl: true,
} as const

export async function runCompanyWorkspaceReadTransaction<T>(
  operation: (tx: CompanyWorkspaceTx) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(
    async (tx) => operation(tx),
    {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    },
  )
}

export async function findBusinessIdInTx(
  tx: CompanyWorkspaceTx,
  businessId: string,
) {
  return tx.business.findUnique({
    where: { id: businessId },
    select: { id: true },
  })
}

export async function findCompanyWorkspaceHeaderInTx(
  tx: CompanyWorkspaceTx,
  businessId: string,
  companyId: string,
): Promise<CompanyWorkspaceCompanyRow | null> {
  return tx.company.findFirst({
    where: {
      id: companyId,
      businessId,
    },
    select: {
      id: true,
      name: true,
      website: true,
      niche: true,
      city: true,
      region: true,
      country: true,
      size: true,
      assessment: true,
      interactionStage: true,
      workState: true,
      updatedAt: true,
    },
  })
}

export async function countCompanyLevelContactPointsInTx(
  tx: CompanyWorkspaceTx,
  businessId: string,
  companyId: string,
): Promise<number> {
  return tx.contactPoint.count({
    where: {
      businessId,
      companyId,
      contactId: null,
    },
  })
}

export async function findCompanyLevelContactPointsInTx(
  tx: CompanyWorkspaceTx,
  businessId: string,
  companyId: string,
): Promise<CompanyWorkspaceContactPointRow[]> {
  return tx.contactPoint.findMany({
    where: {
      businessId,
      companyId,
      contactId: null,
    },
    orderBy: [{ isPrimary: 'desc' }, { type: 'asc' }, { id: 'asc' }],
    take: COMPANY_CONTACT_POINTS_LIMIT,
    select: contactPointSelect,
  })
}

export async function countContactsInTx(
  tx: CompanyWorkspaceTx,
  businessId: string,
  companyId: string,
): Promise<number> {
  return tx.contact.count({
    where: {
      businessId,
      companyId,
    },
  })
}

export async function findContactsInTx(
  tx: CompanyWorkspaceTx,
  businessId: string,
  companyId: string,
): Promise<CompanyWorkspaceContactRow[]> {
  return tx.contact.findMany({
    where: {
      businessId,
      companyId,
    },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    take: CONTACTS_LIMIT,
    select: {
      id: true,
      name: true,
      position: true,
    },
  })
}

export async function countEligiblePersonContactPointsInTx(
  tx: CompanyWorkspaceTx,
  businessId: string,
  companyId: string,
): Promise<number> {
  const rows = await tx.$queryRaw<Array<{ total: bigint | number }>>`
    SELECT COUNT(*)::bigint AS total
    FROM "ContactPoint" AS cp
    INNER JOIN "Contact" AS contact
      ON contact.id = cp."contactId"
      AND contact."businessId" = cp."businessId"
      AND contact."companyId" = cp."companyId"
    WHERE
      cp."businessId" = ${businessId}
      AND cp."companyId" = ${companyId}
      AND cp."contactId" IS NOT NULL
  `

  return Number(rows[0]?.total ?? 0)
}

type PersonContactPointSqlRow = CompanyWorkspaceContactPointRow & {
  contactId: string
  rowNumber: bigint | number
}

export async function findBoundedPersonContactPointsForContactsInTx(
  tx: CompanyWorkspaceTx,
  businessId: string,
  companyId: string,
  contactIds: string[],
): Promise<CompanyWorkspaceContactPointRow[]> {
  if (contactIds.length === 0) {
    return []
  }

  const rows = await tx.$queryRaw<PersonContactPointSqlRow[]>`
    WITH ranked AS (
      SELECT
        cp.id,
        cp."contactId",
        cp.type,
        cp.value,
        cp."verificationStatus",
        cp."isPrimary",
        cp."sourceType",
        cp."sourceLabel",
        cp."sourceUrl",
        ROW_NUMBER() OVER (
          PARTITION BY cp."contactId"
          ORDER BY
            cp."isPrimary" DESC,
            cp.type ASC,
            cp.id ASC
        ) AS "rowNumber"
      FROM "ContactPoint" AS cp
      INNER JOIN "Contact" AS contact
        ON contact.id = cp."contactId"
        AND contact."businessId" = cp."businessId"
        AND contact."companyId" = cp."companyId"
      WHERE
        cp."businessId" = ${businessId}
        AND cp."companyId" = ${companyId}
        AND cp."contactId" IN (${Prisma.join(contactIds)})
    )
    SELECT
      id,
      "contactId",
      type,
      value,
      "verificationStatus",
      "isPrimary",
      "sourceType",
      "sourceLabel",
      "sourceUrl",
      "rowNumber"
    FROM ranked
    WHERE "rowNumber" <= ${PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT}
    ORDER BY
      "contactId" ASC,
      "isPrimary" DESC,
      type ASC,
      id ASC
  `

  return rows.map((row) => ({
    id: row.id,
    contactId: row.contactId,
    type: row.type,
    value: row.value,
    verificationStatus: row.verificationStatus,
    isPrimary: row.isPrimary,
    sourceType: row.sourceType,
    sourceLabel: row.sourceLabel,
    sourceUrl: row.sourceUrl,
  }))
}

type EligibleKnowledgeSqlRow = {
  id: string
  content: string
  type: KnowledgeType
  verificationStatus: KnowledgeVerificationStatus
  sourceType: string | null
  sourceLabel: string | null
  sourceUrl: string | null
  obtainedAt: Date | null
  lastCheckedAt: Date | null
  createdAt: Date
}

export async function countEligibleCompanyKnowledgeInTx(
  tx: CompanyWorkspaceTx,
  businessId: string,
  companyId: string,
): Promise<number> {
  const rows = await tx.$queryRaw<Array<{ total: bigint | number }>>`
    SELECT COUNT(*)::bigint AS total
    FROM "Knowledge" AS knowledge
    LEFT JOIN "Contact" AS contact
      ON contact.id = knowledge."contactId"
    LEFT JOIN "Interaction" AS interaction
      ON interaction.id = knowledge."interactionId"
    LEFT JOIN "Outcome" AS outcome
      ON outcome.id = knowledge."outcomeId"
    LEFT JOIN "Knowledge" AS previous_knowledge
      ON previous_knowledge.id = knowledge."previousKnowledgeId"
    WHERE
      knowledge."businessId" = ${businessId}
      AND knowledge."companyId" = ${companyId}
      AND (
        knowledge."contactId" IS NULL
        OR (
          contact.id IS NOT NULL
          AND contact."businessId" = ${businessId}
          AND contact."companyId" = ${companyId}
        )
      )
      AND (
        knowledge."interactionId" IS NULL
        OR (
          interaction.id IS NOT NULL
          AND interaction."businessId" = ${businessId}
          AND interaction."companyId" = ${companyId}
        )
      )
      AND (
        knowledge."outcomeId" IS NULL
        OR (
          outcome.id IS NOT NULL
          AND outcome."businessId" = ${businessId}
          AND outcome."companyId" = ${companyId}
        )
      )
      AND (
        knowledge."previousKnowledgeId" IS NULL
        OR (
          previous_knowledge.id IS NOT NULL
          AND previous_knowledge."businessId" = ${businessId}
          AND (
            previous_knowledge."companyId" IS NULL
            OR previous_knowledge."companyId" = ${companyId}
          )
        )
      )
  `

  return Number(rows[0]?.total ?? 0)
}

export async function findEligibleCompanyKnowledgeInTx(
  tx: CompanyWorkspaceTx,
  businessId: string,
  companyId: string,
): Promise<CompanyWorkspaceKnowledgeRow[]> {
  const rows = await tx.$queryRaw<EligibleKnowledgeSqlRow[]>`
    SELECT
      knowledge.id,
      knowledge.content,
      knowledge.type,
      knowledge."verificationStatus",
      knowledge."sourceType",
      knowledge."sourceLabel",
      knowledge."sourceUrl",
      knowledge."obtainedAt",
      knowledge."lastCheckedAt",
      knowledge."createdAt"
    FROM "Knowledge" AS knowledge
    LEFT JOIN "Contact" AS contact
      ON contact.id = knowledge."contactId"
    LEFT JOIN "Interaction" AS interaction
      ON interaction.id = knowledge."interactionId"
    LEFT JOIN "Outcome" AS outcome
      ON outcome.id = knowledge."outcomeId"
    LEFT JOIN "Knowledge" AS previous_knowledge
      ON previous_knowledge.id = knowledge."previousKnowledgeId"
    WHERE
      knowledge."businessId" = ${businessId}
      AND knowledge."companyId" = ${companyId}
      AND (
        knowledge."contactId" IS NULL
        OR (
          contact.id IS NOT NULL
          AND contact."businessId" = ${businessId}
          AND contact."companyId" = ${companyId}
        )
      )
      AND (
        knowledge."interactionId" IS NULL
        OR (
          interaction.id IS NOT NULL
          AND interaction."businessId" = ${businessId}
          AND interaction."companyId" = ${companyId}
        )
      )
      AND (
        knowledge."outcomeId" IS NULL
        OR (
          outcome.id IS NOT NULL
          AND outcome."businessId" = ${businessId}
          AND outcome."companyId" = ${companyId}
        )
      )
      AND (
        knowledge."previousKnowledgeId" IS NULL
        OR (
          previous_knowledge.id IS NOT NULL
          AND previous_knowledge."businessId" = ${businessId}
          AND (
            previous_knowledge."companyId" IS NULL
            OR previous_knowledge."companyId" = ${companyId}
          )
        )
      )
    ORDER BY
      knowledge."createdAt" ASC,
      knowledge.id ASC
    LIMIT ${KNOWLEDGE_LIMIT}
  `

  return rows.map((row) => ({
    id: row.id,
    content: row.content,
    type: row.type,
    verificationStatus: row.verificationStatus,
    sourceType: row.sourceType,
    sourceLabel: row.sourceLabel,
    sourceUrl: row.sourceUrl,
    obtainedAt: row.obtainedAt,
    lastCheckedAt: row.lastCheckedAt,
  }))
}
