import type { CompanyWorkspaceResponseDto } from '../../domain/companies/companyWorkspaceResponse.js'
import {
  PERSON_CONTACT_POINTS_GLOBAL_LIMIT,
  toLimitMeta,
} from '../../domain/companies/companyWorkspaceResponse.js'
import {
  countGroupedKnowledgeItems,
  groupKnowledgeForCompanyWorkspace,
} from '../../domain/companies/companyWorkspaceKnowledge.js'
import {
  countCompanyLevelContactPointsInTx,
  countContactsInTx,
  countEligibleCompanyKnowledgeInTx,
  countEligiblePersonContactPointsInTx,
  findBoundedPersonContactPointsForContactsInTx,
  findBusinessIdInTx,
  findCompanyLevelContactPointsInTx,
  findCompanyWorkspaceHeaderInTx,
  findContactsInTx,
  findEligibleCompanyKnowledgeInTx,
  runCompanyWorkspaceReadTransaction,
  type CompanyWorkspaceContactPointRow,
} from '../../infrastructure/companies/companyRepository.js'
import { BusinessNotFoundError } from './listCompanies.js'
import { CompanyNotFoundError } from './updateCompanyAssessment.js'

function mapContactPoint(row: CompanyWorkspaceContactPointRow) {
  return {
    id: row.id,
    type: row.type,
    value: row.value,
    verificationStatus: row.verificationStatus,
    isPrimary: row.isPrimary,
    sourceType: row.sourceType,
    sourceLabel: row.sourceLabel,
    sourceUrl: row.sourceUrl,
  }
}

function attachPersonContactPointsInContactOrder(
  contacts: Array<{ id: string; name: string; position: string | null }>,
  personPoints: CompanyWorkspaceContactPointRow[],
) {
  const pointsByContactId = new Map<string, CompanyWorkspaceContactPointRow[]>()

  for (const point of personPoints) {
    if (!point.contactId) {
      continue
    }

    const existing = pointsByContactId.get(point.contactId)
    if (existing) {
      existing.push(point)
    } else {
      pointsByContactId.set(point.contactId, [point])
    }
  }

  const contactsWithPoints = contacts.map((contact) => ({
    id: contact.id,
    name: contact.name,
    position: contact.position,
    contactPoints: (pointsByContactId.get(contact.id) ?? []).map(mapContactPoint),
  }))

  let personReturned = contactsWithPoints.reduce(
    (sum, contact) => sum + contact.contactPoints.length,
    0,
  )

  if (personReturned > PERSON_CONTACT_POINTS_GLOBAL_LIMIT) {
    let remaining = PERSON_CONTACT_POINTS_GLOBAL_LIMIT
    for (const contact of contactsWithPoints) {
      if (remaining <= 0) {
        contact.contactPoints = []
        continue
      }

      if (contact.contactPoints.length > remaining) {
        contact.contactPoints = contact.contactPoints.slice(0, remaining)
      }

      remaining -= contact.contactPoints.length
    }

    personReturned = PERSON_CONTACT_POINTS_GLOBAL_LIMIT
  }

  return {
    contactsWithPoints,
    personReturned,
  }
}

export async function getCompanyWorkspace(input: {
  businessId: string
  companyId: string
}): Promise<CompanyWorkspaceResponseDto> {
  return runCompanyWorkspaceReadTransaction(async (tx) => {
    const business = await findBusinessIdInTx(tx, input.businessId)
    if (!business) {
      throw new BusinessNotFoundError()
    }

    const company = await findCompanyWorkspaceHeaderInTx(
      tx,
      input.businessId,
      input.companyId,
    )
    if (!company) {
      throw new CompanyNotFoundError()
    }

    // Interactive transactions require sequential queries on the same client.
    const companyContactPointsTotal = await countCompanyLevelContactPointsInTx(
      tx,
      input.businessId,
      input.companyId,
    )
    const companyContactPointRows = await findCompanyLevelContactPointsInTx(
      tx,
      input.businessId,
      input.companyId,
    )
    const contactsTotal = await countContactsInTx(
      tx,
      input.businessId,
      input.companyId,
    )
    const contactRows = await findContactsInTx(
      tx,
      input.businessId,
      input.companyId,
    )
    const personContactPointsTotal =
      await countEligiblePersonContactPointsInTx(
        tx,
        input.businessId,
        input.companyId,
      )
    const personPointRows =
      await findBoundedPersonContactPointsForContactsInTx(
        tx,
        input.businessId,
        input.companyId,
        contactRows.map((contact) => contact.id),
      )
    const knowledgeTotal = await countEligibleCompanyKnowledgeInTx(
      tx,
      input.businessId,
      input.companyId,
    )
    const knowledgeRows = await findEligibleCompanyKnowledgeInTx(
      tx,
      input.businessId,
      input.companyId,
    )

    const { contactsWithPoints, personReturned } =
      attachPersonContactPointsInContactOrder(contactRows, personPointRows)

    const knowledge = groupKnowledgeForCompanyWorkspace(knowledgeRows)
    const knowledgeReturned = countGroupedKnowledgeItems(knowledge)

    return {
      company: {
        id: company.id,
        name: company.name,
        website: company.website,
        niche: company.niche,
        city: company.city,
        region: company.region,
        country: company.country,
        size: company.size,
        assessment: company.assessment,
        interactionStage: company.interactionStage,
        workState: company.workState,
        updatedAt: company.updatedAt.toISOString(),
      },
      companyContactPoints: companyContactPointRows.map(mapContactPoint),
      contacts: contactsWithPoints,
      knowledge,
      limits: {
        companyContactPoints: toLimitMeta(
          companyContactPointsTotal,
          companyContactPointRows.length,
        ),
        contacts: toLimitMeta(contactsTotal, contactRows.length),
        personContactPoints: toLimitMeta(
          personContactPointsTotal,
          personReturned,
        ),
        knowledge: toLimitMeta(knowledgeTotal, knowledgeReturned),
      },
    }
  })
}
