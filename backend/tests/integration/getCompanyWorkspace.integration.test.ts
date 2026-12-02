import {
  CompanyAssessment,
  CompanyInteractionStage,
  CompanyOrigin,
  CompanySize,
  CompanyWorkState,
  ContactPointType,
  ContactPointVerificationStatus,
  InteractionChannel,
  InteractionDirection,
  KnowledgeType,
  KnowledgeVerificationStatus,
  OutcomeType,
  SourceType,
  type PrismaClient,
} from '@prisma/client'
import Fastify, { type FastifyInstance } from 'fastify'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { registerGetCompanyWorkspaceRoute } from '../../src/api/companies/getCompanyWorkspaceRoute.js'
import {
  COMPANY_CONTACT_POINTS_LIMIT,
  CONTACTS_LIMIT,
  KNOWLEDGE_LIMIT,
  PERSON_CONTACT_POINTS_GLOBAL_LIMIT,
  PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT,
} from '../../src/domain/companies/companyWorkspaceResponse.js'
import { disconnectPrisma } from '../../src/infrastructure/prisma.js'
import {
  cleanupKnownTestFixtures,
  createGuardedTestPrisma,
  type KnownTestFixtureIds,
} from '../helpers/testDatabase.js'

const API_PREFIX = '/api/v1'

type LimitMeta = {
  total: number
  returned: number
  truncated: boolean
}

type WorkspaceSuccessBody = {
  data: {
    company: {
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
    companyContactPoints: Array<Record<string, unknown>>
    contacts: Array<{
      id: string
      name: string
      position: string | null
      contactPoints: Array<Record<string, unknown>>
    }>
    knowledge: {
      confirmed: Array<Record<string, unknown>>
      observations: Array<Record<string, unknown>>
      aiInferences: Array<Record<string, unknown>>
      userInfo: Array<Record<string, unknown>>
      needsVerification: Array<Record<string, unknown>>
    }
    limits: {
      companyContactPoints: LimitMeta
      contacts: LimitMeta
      personContactPoints: LimitMeta
      knowledge: LimitMeta
    }
  }
}

type ErrorBody = {
  error: {
    code: string
    message: string
    details: Record<string, unknown>
  }
}

function emptyFixtureIds(): Required<KnownTestFixtureIds> {
  return {
    recommendationIds: [],
    decisionIds: [],
    taskIds: [],
    knowledgeIds: [],
    outcomeIds: [],
    interactionIds: [],
    contactPointIds: [],
    contactIds: [],
    companyIds: [],
    membershipIds: [],
    businessIds: [],
    userIds: [],
  }
}

function knowledgeReturnedCount(
  knowledge: WorkspaceSuccessBody['data']['knowledge'],
): number {
  return (
    knowledge.confirmed.length +
    knowledge.observations.length +
    knowledge.aiInferences.length +
    knowledge.userInfo.length +
    knowledge.needsVerification.length
  )
}

describe('GET /api/v1/businesses/:businessId/companies/:companyId/workspace', () => {
  let app: FastifyInstance
  let prisma: PrismaClient
  let fixtureIds = emptyFixtureIds()

  function uniqueId(label: string): string {
    return `test-company-workspace-${label}-${randomUUID()}`
  }

  function workspaceUrl(businessId: string, companyId: string): string {
    return `${API_PREFIX}/businesses/${encodeURIComponent(businessId)}/companies/${encodeURIComponent(companyId)}/workspace`
  }

  function getWorkspace(businessId: string, companyId: string) {
    return app.inject({
      method: 'GET',
      url: workspaceUrl(businessId, companyId),
    })
  }

  async function seedBusiness(label: string): Promise<string> {
    const businessId = uniqueId(`${label}-business`)
    fixtureIds.businessIds.push(businessId)
    await prisma.business.create({
      data: {
        id: businessId,
        name: `${label} business`,
      },
    })
    return businessId
  }

  async function seedUser(label: string): Promise<string> {
    const userId = uniqueId(`${label}-user`)
    fixtureIds.userIds.push(userId)
    await prisma.user.create({
      data: {
        id: userId,
        email: `${userId}@example.test`,
        name: label,
      },
    })
    return userId
  }

  async function seedCompany(
    businessId: string,
    input: {
      name?: string
      website?: string | null
      niche?: string | null
      city?: string | null
      region?: string | null
      country?: string | null
      size?: CompanySize | null
      assessment?: CompanyAssessment
      interactionStage?: CompanyInteractionStage
      workState?: CompanyWorkState
    } = {},
  ): Promise<string> {
    const companyId = uniqueId('company')
    fixtureIds.companyIds.push(companyId)
    await prisma.company.create({
      data: {
        id: companyId,
        businessId,
        name: input.name ?? 'Workspace Company',
        website: input.website,
        niche: input.niche,
        city: input.city,
        region: input.region,
        country: input.country,
        size: input.size,
        origin: CompanyOrigin.MANUAL,
        assessment: input.assessment ?? CompanyAssessment.SUITABLE,
        interactionStage:
          input.interactionStage ?? CompanyInteractionStage.NO_CONTACT,
        workState: input.workState ?? CompanyWorkState.ACTIVE,
      },
    })
    return companyId
  }

  async function seedContact(
    businessId: string,
    companyId: string,
    name: string,
    position: string | null = null,
    id?: string,
  ): Promise<string> {
    const contactId = id ?? uniqueId('contact')
    fixtureIds.contactIds.push(contactId)
    await prisma.contact.create({
      data: {
        id: contactId,
        businessId,
        companyId,
        name,
        position,
        note: 'internal-note-must-not-leak',
      },
    })
    return contactId
  }

  async function seedContactPoint(input: {
    businessId: string
    companyId: string
    contactId?: string | null
    type?: ContactPointType
    value: string
    isPrimary?: boolean
    verificationStatus?: ContactPointVerificationStatus
    sourceType?: SourceType | null
    sourceLabel?: string | null
    sourceUrl?: string | null
    id?: string
  }): Promise<string> {
    const contactPointId = input.id ?? uniqueId('contact-point')
    fixtureIds.contactPointIds.push(contactPointId)
    await prisma.contactPoint.create({
      data: {
        id: contactPointId,
        businessId: input.businessId,
        companyId: input.companyId,
        contactId: input.contactId ?? null,
        type: input.type ?? ContactPointType.EMAIL,
        value: input.value,
        normalizedValue: input.value.toLowerCase(),
        isPrimary: input.isPrimary ?? false,
        verificationStatus:
          input.verificationStatus ??
          ContactPointVerificationStatus.UNVERIFIED,
        sourceType: input.sourceType,
        sourceLabel: input.sourceLabel,
        sourceUrl: input.sourceUrl,
      },
    })
    return contactPointId
  }

  async function seedKnowledge(input: {
    businessId: string
    companyId?: string | null
    contactId?: string | null
    interactionId?: string | null
    outcomeId?: string | null
    previousKnowledgeId?: string | null
    content?: string
    type?: KnowledgeType
    verificationStatus?: KnowledgeVerificationStatus
    sourceType?: SourceType | null
    sourceLabel?: string | null
    sourceUrl?: string | null
    obtainedAt?: Date | null
    lastCheckedAt?: Date | null
    createdAt?: Date
    id?: string
  }): Promise<string> {
    const knowledgeId = input.id ?? uniqueId('knowledge')
    fixtureIds.knowledgeIds.push(knowledgeId)
    await prisma.knowledge.create({
      data: {
        id: knowledgeId,
        businessId: input.businessId,
        companyId: input.companyId ?? null,
        contactId: input.contactId,
        interactionId: input.interactionId,
        outcomeId: input.outcomeId,
        previousKnowledgeId: input.previousKnowledgeId,
        content: input.content ?? 'Knowledge content',
        type: input.type ?? KnowledgeType.FACT,
        verificationStatus:
          input.verificationStatus ?? KnowledgeVerificationStatus.VERIFIED,
        sourceType: input.sourceType,
        sourceLabel: input.sourceLabel,
        sourceUrl: input.sourceUrl,
        obtainedAt: input.obtainedAt,
        lastCheckedAt: input.lastCheckedAt,
        createdAt: input.createdAt,
      },
    })
    return knowledgeId
  }

  async function seedInteraction(
    businessId: string,
    companyId: string,
    createdById: string,
  ): Promise<string> {
    const interactionId = uniqueId('interaction')
    fixtureIds.interactionIds.push(interactionId)
    await prisma.interaction.create({
      data: {
        id: interactionId,
        businessId,
        companyId,
        channel: InteractionChannel.EMAIL,
        direction: InteractionDirection.OUTBOUND,
        summary: 'Call summary',
        occurredAt: new Date('2026-01-01T00:00:00.000Z'),
        createdById,
      },
    })
    return interactionId
  }

  async function seedOutcome(
    businessId: string,
    companyId: string,
    createdById: string,
  ): Promise<string> {
    const outcomeId = uniqueId('outcome')
    fixtureIds.outcomeIds.push(outcomeId)
    await prisma.outcome.create({
      data: {
        id: outcomeId,
        businessId,
        companyId,
        type: OutcomeType.NEUTRAL,
        summary: 'Outcome summary',
        occurredAt: new Date('2026-01-02T00:00:00.000Z'),
        createdById,
      },
    })
    return outcomeId
  }

  beforeAll(async () => {
    const guardedDatabase = await createGuardedTestPrisma()
    prisma = guardedDatabase.prisma
    app = Fastify({ logger: false })
    await registerGetCompanyWorkspaceRoute(app, API_PREFIX)
    await app.ready()
  })

  afterEach(async () => {
    const completedFixtureIds = fixtureIds
    fixtureIds = emptyFixtureIds()
    await cleanupKnownTestFixtures(prisma, completedFixtureIds)
  })

  afterAll(async () => {
    await app.close()
    await prisma.$disconnect()
    await disconnectPrisma()
  })

  it('returns a full workspace payload with identity, contacts and grouped knowledge', async () => {
    const businessId = await seedBusiness('full')
    const companyId = await seedCompany(businessId, {
      name: 'Северная верфь',
      website: 'https://example.test',
      niche: 'Судостроение',
      city: 'Архангельск',
      region: 'Архангельская область',
      country: 'RU',
      size: CompanySize.MEDIUM,
      assessment: CompanyAssessment.SUITABLE,
      interactionStage: CompanyInteractionStage.CONTACTED,
      workState: CompanyWorkState.ACTIVE,
    })
    const contactId = await seedContact(
      businessId,
      companyId,
      'Иван Петров',
      'Директор',
    )
    await seedContactPoint({
      businessId,
      companyId,
      contactId: null,
      type: ContactPointType.EMAIL,
      value: 'info@example.test',
      isPrimary: true,
      verificationStatus: ContactPointVerificationStatus.VERIFIED,
      sourceType: SourceType.WEBSITE,
      sourceLabel: 'Сайт',
      sourceUrl: 'https://example.test/contacts',
    })
    await seedContactPoint({
      businessId,
      companyId,
      contactId,
      type: ContactPointType.PHONE,
      value: '+79990001122',
      isPrimary: true,
      sourceType: SourceType.USER,
    })
    await seedKnowledge({
      businessId,
      companyId,
      content: 'Работает с 2008 года.',
      type: KnowledgeType.FACT,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      sourceType: SourceType.WEBSITE,
      sourceLabel: 'О компании',
      sourceUrl: 'https://example.test/about',
      obtainedAt: new Date('2026-11-01T10:00:00.000Z'),
      lastCheckedAt: new Date('2026-11-20T12:00:00.000Z'),
      createdAt: new Date('2026-11-01T10:00:00.000Z'),
    })
    await seedKnowledge({
      businessId,
      companyId,
      content: 'Попросили перезвонить.',
      type: KnowledgeType.USER_INFO,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      sourceType: SourceType.USER,
      createdAt: new Date('2026-11-02T10:00:00.000Z'),
    })
    await seedKnowledge({
      businessId,
      companyId,
      content: 'Штат около 40.',
      type: KnowledgeType.OBSERVATION,
      verificationStatus: KnowledgeVerificationStatus.OUTDATED,
      createdAt: new Date('2026-11-03T10:00:00.000Z'),
    })

    const response = await getWorkspace(businessId, companyId)
    expect(response.statusCode).toBe(200)
    const body = response.json() as WorkspaceSuccessBody

    expect(body.data.company).toMatchObject({
      id: companyId,
      name: 'Северная верфь',
      website: 'https://example.test',
      niche: 'Судостроение',
      city: 'Архангельск',
      region: 'Архангельская область',
      country: 'RU',
      size: 'MEDIUM',
      assessment: 'SUITABLE',
      interactionStage: 'CONTACTED',
      workState: 'ACTIVE',
    })
    expect(body.data.company.updatedAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    )
    expect(body.data.company).not.toHaveProperty('businessId')
    expect(body.data.company).not.toHaveProperty('origin')
    expect(body.data.companyContactPoints).toHaveLength(1)
    expect(body.data.companyContactPoints[0]).not.toHaveProperty(
      'normalizedValue',
    )
    expect(body.data.companyContactPoints[0]).not.toHaveProperty('businessId')
    expect(body.data.contacts).toHaveLength(1)
    expect(body.data.contacts[0]).not.toHaveProperty('note')
    expect(body.data.contacts[0]?.contactPoints).toHaveLength(1)
    expect(body.data.knowledge.confirmed).toHaveLength(1)
    expect(body.data.knowledge.userInfo).toHaveLength(1)
    expect(body.data.knowledge.needsVerification).toHaveLength(1)
    expect(body.data.knowledge.observations).toEqual([])
    expect(body.data.knowledge.aiInferences).toEqual([])
    expect(body.data.limits.companyContactPoints).toEqual({
      total: 1,
      returned: 1,
      truncated: false,
    })
    expect(body.data.limits.contacts).toEqual({
      total: 1,
      returned: 1,
      truncated: false,
    })
    expect(body.data.limits.personContactPoints).toEqual({
      total: 1,
      returned: 1,
      truncated: false,
    })
    expect(body.data.limits.knowledge).toEqual({
      total: 3,
      returned: knowledgeReturnedCount(body.data.knowledge),
      truncated: false,
    })
    expect(body.data.limits.knowledge.returned).toBe(3)
  })

  it('returns a minimal NOT_STARTED company with empty collections', async () => {
    const businessId = await seedBusiness('minimal')
    const companyId = await seedCompany(businessId, {
      name: 'Minimal Co',
      website: null,
      niche: null,
      city: null,
      region: null,
      country: null,
      size: null,
      assessment: CompanyAssessment.NOT_ASSESSED,
      interactionStage: CompanyInteractionStage.NO_CONTACT,
      workState: CompanyWorkState.NOT_STARTED,
    })

    const response = await getWorkspace(businessId, companyId)
    expect(response.statusCode).toBe(200)
    const body = response.json() as WorkspaceSuccessBody
    expect(body.data.company.workState).toBe('NOT_STARTED')
    expect(body.data.company.size).toBeNull()
    expect(body.data.companyContactPoints).toEqual([])
    expect(body.data.contacts).toEqual([])
    expect(body.data.knowledge).toEqual({
      confirmed: [],
      observations: [],
      aiInferences: [],
      userInfo: [],
      needsVerification: [],
    })
    expect(body.data.limits).toEqual({
      companyContactPoints: { total: 0, returned: 0, truncated: false },
      contacts: { total: 0, returned: 0, truncated: false },
      personContactPoints: { total: 0, returned: 0, truncated: false },
      knowledge: { total: 0, returned: 0, truncated: false },
    })
  })

  it('returns BUSINESS_NOT_FOUND and COMPANY_NOT_FOUND without leaking cross-business existence', async () => {
    const businessA = await seedBusiness('tenant-a')
    const businessB = await seedBusiness('tenant-b')
    const companyB = await seedCompany(businessB, { name: 'Other Biz Co' })

    const unknownBusiness = await getWorkspace(uniqueId('missing-biz'), companyB)
    expect(unknownBusiness.statusCode).toBe(404)
    expect((unknownBusiness.json() as ErrorBody).error.code).toBe(
      'BUSINESS_NOT_FOUND',
    )

    const unknownCompany = await getWorkspace(businessA, uniqueId('missing-co'))
    expect(unknownCompany.statusCode).toBe(404)
    expect((unknownCompany.json() as ErrorBody).error.code).toBe(
      'COMPANY_NOT_FOUND',
    )

    const crossBusiness = await getWorkspace(businessA, companyB)
    expect(crossBusiness.statusCode).toBe(404)
    expect((crossBusiness.json() as ErrorBody).error.code).toBe(
      'COMPANY_NOT_FOUND',
    )
  })

  it('omits malformed and cross-scope contacts, points and knowledge from totals and payload', async () => {
    const businessId = await seedBusiness('relation-safe')
    const otherBusinessId = await seedBusiness('relation-other')
    const companyId = await seedCompany(businessId, { name: 'Main Co' })
    const otherCompanyId = await seedCompany(businessId, { name: 'Sibling Co' })
    const foreignCompanyId = await seedCompany(otherBusinessId, {
      name: 'Foreign Co',
    })
    const userId = await seedUser('relation')

    const validContactId = await seedContact(businessId, companyId, 'Valid Person')
    const wrongCompanyContactId = await seedContact(
      businessId,
      otherCompanyId,
      'Wrong Company Person',
    )
    const foreignContactId = await seedContact(
      otherBusinessId,
      foreignCompanyId,
      'Foreign Person',
    )

    await seedContactPoint({
      businessId,
      companyId,
      contactId: null,
      value: 'valid-company@example.test',
      isPrimary: true,
    })
    await seedContactPoint({
      businessId,
      companyId,
      contactId: validContactId,
      value: '+70000000001',
      type: ContactPointType.PHONE,
      isPrimary: true,
    })
    await seedContactPoint({
      businessId,
      companyId,
      contactId: wrongCompanyContactId,
      value: '+70000000002',
      type: ContactPointType.PHONE,
    })
    await seedContactPoint({
      businessId: otherBusinessId,
      companyId: foreignCompanyId,
      contactId: foreignContactId,
      value: 'foreign@example.test',
    })

    const validInteractionId = await seedInteraction(
      businessId,
      companyId,
      userId,
    )
    const foreignInteractionId = await seedInteraction(
      otherBusinessId,
      foreignCompanyId,
      userId,
    )
    const validOutcomeId = await seedOutcome(businessId, companyId, userId)
    const foreignOutcomeId = await seedOutcome(
      otherBusinessId,
      foreignCompanyId,
      userId,
    )
    const previousValidId = await seedKnowledge({
      businessId,
      companyId,
      content: 'Previous valid',
      type: KnowledgeType.FACT,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    })
    const previousForeignId = await seedKnowledge({
      businessId: otherBusinessId,
      companyId: foreignCompanyId,
      content: 'Previous foreign',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    })
    const previousSiblingCompanyId = await seedKnowledge({
      businessId,
      companyId: otherCompanyId,
      content: 'Previous sibling company',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    })
    const previousNullCompanyId = await seedKnowledge({
      businessId,
      companyId: null,
      content: 'Previous null company',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    })

    await seedKnowledge({
      businessId,
      companyId,
      content: 'Valid with nulls',
      type: KnowledgeType.FACT,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: new Date('2026-01-02T00:00:00.000Z'),
    })
    await seedKnowledge({
      businessId,
      companyId,
      contactId: validContactId,
      interactionId: validInteractionId,
      outcomeId: validOutcomeId,
      previousKnowledgeId: previousValidId,
      content: 'Valid with matching refs',
      type: KnowledgeType.OBSERVATION,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: new Date('2026-01-03T00:00:00.000Z'),
    })
    await seedKnowledge({
      businessId,
      companyId,
      previousKnowledgeId: previousNullCompanyId,
      content: 'Valid with null-company previous',
      type: KnowledgeType.FACT,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: new Date('2026-01-03T12:00:00.000Z'),
    })
    await seedKnowledge({
      businessId,
      companyId,
      contactId: wrongCompanyContactId,
      content: 'Malformed contact ref',
      createdAt: new Date('2026-01-04T00:00:00.000Z'),
    })
    await seedKnowledge({
      businessId,
      companyId,
      interactionId: foreignInteractionId,
      content: 'Malformed interaction ref',
      createdAt: new Date('2026-01-05T00:00:00.000Z'),
    })
    await seedKnowledge({
      businessId,
      companyId,
      outcomeId: foreignOutcomeId,
      content: 'Malformed outcome ref',
      createdAt: new Date('2026-01-06T00:00:00.000Z'),
    })
    await seedKnowledge({
      businessId,
      companyId,
      previousKnowledgeId: previousForeignId,
      content: 'Malformed previous knowledge ref',
      createdAt: new Date('2026-01-07T00:00:00.000Z'),
    })
    await seedKnowledge({
      businessId,
      companyId,
      previousKnowledgeId: previousSiblingCompanyId,
      content: 'Malformed previous sibling company',
      createdAt: new Date('2026-01-07T12:00:00.000Z'),
    })
    await seedKnowledge({
      businessId: otherBusinessId,
      companyId: foreignCompanyId,
      content: 'Foreign knowledge',
      createdAt: new Date('2026-01-08T00:00:00.000Z'),
    })

    const response = await getWorkspace(businessId, companyId)
    expect(response.statusCode).toBe(200)
    const body = response.json() as WorkspaceSuccessBody

    expect(body.data.companyContactPoints).toHaveLength(1)
    expect(body.data.contacts.map((contact) => contact.id)).toEqual([
      validContactId,
    ])
    expect(body.data.contacts[0]?.contactPoints).toHaveLength(1)
    expect(body.data.limits.personContactPoints).toEqual({
      total: 1,
      returned: 1,
      truncated: false,
    })

    const contents = [
      ...body.data.knowledge.confirmed,
      ...body.data.knowledge.observations,
      ...body.data.knowledge.aiInferences,
      ...body.data.knowledge.userInfo,
      ...body.data.knowledge.needsVerification,
    ].map((item) => item.content)
    expect(contents).toEqual([
      'Previous valid',
      'Valid with nulls',
      'Valid with matching refs',
      'Valid with null-company previous',
    ])
    expect(body.data.limits.knowledge).toEqual({
      total: 4,
      returned: 4,
      truncated: false,
    })
  })

  it('groups all 16 knowledge type/status combinations without duplicates or type mutation', async () => {
    const businessId = await seedBusiness('matrix')
    const companyId = await seedCompany(businessId)
    const types = [
      KnowledgeType.FACT,
      KnowledgeType.OBSERVATION,
      KnowledgeType.AI_INFERENCE,
      KnowledgeType.USER_INFO,
    ] as const
    const statuses = [
      KnowledgeVerificationStatus.VERIFIED,
      KnowledgeVerificationStatus.NEEDS_VERIFICATION,
      KnowledgeVerificationStatus.ASSUMPTION,
      KnowledgeVerificationStatus.OUTDATED,
    ] as const

    let createdAtMs = Date.parse('2026-02-01T00:00:00.000Z')
    for (const type of types) {
      for (const status of statuses) {
        await seedKnowledge({
          businessId,
          companyId,
          content: `${type}:${status}`,
          type,
          verificationStatus: status,
          createdAt: new Date(createdAtMs),
        })
        createdAtMs += 60_000
      }
    }

    const response = await getWorkspace(businessId, companyId)
    const body = response.json() as WorkspaceSuccessBody
    const groups = body.data.knowledge
    const allItems = [
      ...groups.confirmed,
      ...groups.observations,
      ...groups.aiInferences,
      ...groups.userInfo,
      ...groups.needsVerification,
    ]

    expect(allItems).toHaveLength(16)
    expect(new Set(allItems.map((item) => item.content)).size).toBe(16)
    expect(groups.confirmed.map((item) => item.content)).toEqual([
      'FACT:VERIFIED',
    ])
    expect(groups.observations.map((item) => item.content)).toEqual([
      'OBSERVATION:VERIFIED',
    ])
    expect(groups.aiInferences.map((item) => item.content)).toEqual([
      'AI_INFERENCE:VERIFIED',
    ])
    expect(groups.userInfo.map((item) => item.content)).toEqual([
      'USER_INFO:VERIFIED',
    ])
    expect(groups.needsVerification).toHaveLength(12)
    expect(
      groups.aiInferences.every((item) => item.type === 'AI_INFERENCE'),
    ).toBe(true)
    expect(
      groups.needsVerification
        .filter((item) => String(item.content).startsWith('AI_INFERENCE:'))
        .every((item) => item.type === 'AI_INFERENCE'),
    ).toBe(true)
    expect(body.data.limits.knowledge).toEqual({
      total: 16,
      returned: 16,
      truncated: false,
    })
  })

  it('applies collection limits with accurate truncation metadata and deterministic ordering', async () => {
    const businessId = await seedBusiness('limits')
    const companyId = await seedCompany(businessId)

    for (let index = 0; index < COMPANY_CONTACT_POINTS_LIMIT + 2; index += 1) {
      await seedContactPoint({
        businessId,
        companyId,
        contactId: null,
        value: `company-${String(index).padStart(2, '0')}@example.test`,
        isPrimary: index === 0,
        type: ContactPointType.EMAIL,
      })
    }

    const expectedContactNames: string[] = []
    for (let index = 0; index < CONTACTS_LIMIT + 2; index += 1) {
      const name = `Contact ${String.fromCharCode(65 + index)}`
      expectedContactNames.push(name)
      const contactId = await seedContact(businessId, companyId, name)
      for (
        let pointIndex = 0;
        pointIndex < PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT + 2;
        pointIndex += 1
      ) {
        await seedContactPoint({
          businessId,
          companyId,
          contactId,
          type: ContactPointType.PHONE,
          value: `+7111${index}${pointIndex}${randomUUID().slice(0, 4)}`,
          isPrimary: pointIndex === 0,
        })
      }
    }

    for (let index = 0; index < KNOWLEDGE_LIMIT + 3; index += 1) {
      await seedKnowledge({
        businessId,
        companyId,
        content: `Knowledge ${String(index).padStart(3, '0')}`,
        type: KnowledgeType.FACT,
        verificationStatus: KnowledgeVerificationStatus.VERIFIED,
        createdAt: new Date(Date.parse('2026-03-01T00:00:00.000Z') + index * 1000),
      })
    }

    const response = await getWorkspace(businessId, companyId)
    const body = response.json() as WorkspaceSuccessBody

    expect(body.data.companyContactPoints).toHaveLength(
      COMPANY_CONTACT_POINTS_LIMIT,
    )
    expect(body.data.limits.companyContactPoints).toEqual({
      total: COMPANY_CONTACT_POINTS_LIMIT + 2,
      returned: COMPANY_CONTACT_POINTS_LIMIT,
      truncated: true,
    })
    expect(body.data.companyContactPoints[0]?.isPrimary).toBe(true)

    expect(body.data.contacts).toHaveLength(CONTACTS_LIMIT)
    expect(body.data.limits.contacts).toEqual({
      total: CONTACTS_LIMIT + 2,
      returned: CONTACTS_LIMIT,
      truncated: true,
    })
    expect(body.data.contacts.map((contact) => contact.name)).toEqual(
      expectedContactNames.slice(0, CONTACTS_LIMIT),
    )

    for (const contact of body.data.contacts) {
      expect(contact.contactPoints.length).toBeLessThanOrEqual(
        PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT,
      )
    }

    const personReturned = body.data.contacts.reduce(
      (sum, contact) => sum + contact.contactPoints.length,
      0,
    )
    expect(personReturned).toBeLessThanOrEqual(
      PERSON_CONTACT_POINTS_GLOBAL_LIMIT,
    )
    expect(body.data.limits.personContactPoints.returned).toBe(personReturned)
    expect(body.data.limits.personContactPoints.total).toBe(
      (CONTACTS_LIMIT + 2) * (PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT + 2),
    )
    expect(body.data.limits.personContactPoints.truncated).toBe(true)

    expect(knowledgeReturnedCount(body.data.knowledge)).toBe(KNOWLEDGE_LIMIT)
    expect(body.data.limits.knowledge).toEqual({
      total: KNOWLEDGE_LIMIT + 3,
      returned: KNOWLEDGE_LIMIT,
      truncated: true,
    })
    expect(body.data.knowledge.confirmed[0]?.content).toBe('Knowledge 000')
    expect(
      body.data.knowledge.confirmed[body.data.knowledge.confirmed.length - 1]
        ?.content,
    ).toBe(`Knowledge ${String(KNOWLEDGE_LIMIT - 1).padStart(3, '0')}`)
  })

  it('filters malformed knowledge before applying the knowledge limit', async () => {
    const businessId = await seedBusiness('filter-before-limit')
    const companyId = await seedCompany(businessId, { name: 'Filter Co' })
    const siblingCompanyId = await seedCompany(businessId, {
      name: 'Sibling Filter Co',
    })
    const wrongCompanyContactId = await seedContact(
      businessId,
      siblingCompanyId,
      'Wrong Company Person',
      null,
      'cw-filter-wrong-contact',
    )

    const malformedBaseMs = Date.parse('2026-04-01T00:00:00.000Z')
    const eligibleBaseMs = Date.parse('2026-04-02T00:00:00.000Z')
    const malformedIds: string[] = []
    const eligibleIds: string[] = []

    for (let index = 0; index < KNOWLEDGE_LIMIT; index += 1) {
      const id = `cw-mal-${String(index).padStart(3, '0')}`
      malformedIds.push(id)
      await seedKnowledge({
        id,
        businessId,
        companyId,
        contactId: wrongCompanyContactId,
        content: `malformed-${String(index).padStart(3, '0')}`,
        type: KnowledgeType.FACT,
        verificationStatus: KnowledgeVerificationStatus.VERIFIED,
        createdAt: new Date(malformedBaseMs + index * 1000),
      })
    }

    for (let index = 0; index < KNOWLEDGE_LIMIT; index += 1) {
      const id = `cw-elg-${String(index).padStart(3, '0')}`
      eligibleIds.push(id)
      await seedKnowledge({
        id,
        businessId,
        companyId,
        content: `eligible-${String(index).padStart(3, '0')}`,
        type: KnowledgeType.FACT,
        verificationStatus: KnowledgeVerificationStatus.VERIFIED,
        createdAt: new Date(eligibleBaseMs + index * 1000),
      })
    }

    const exactResponse = await getWorkspace(businessId, companyId)
    expect(exactResponse.statusCode).toBe(200)
    const exactBody = exactResponse.json() as WorkspaceSuccessBody
    const exactItems = [
      ...exactBody.data.knowledge.confirmed,
      ...exactBody.data.knowledge.observations,
      ...exactBody.data.knowledge.aiInferences,
      ...exactBody.data.knowledge.userInfo,
      ...exactBody.data.knowledge.needsVerification,
    ]

    expect(exactItems.map((item) => item.id)).toEqual(eligibleIds)
    expect(
      exactItems.every(
        (item) =>
          typeof item.content === 'string' &&
          item.content.startsWith('eligible-') &&
          !item.content.startsWith('malformed-'),
      ),
    ).toBe(true)
    expect(exactBody.data.limits.knowledge).toEqual({
      total: KNOWLEDGE_LIMIT,
      returned: knowledgeReturnedCount(exactBody.data.knowledge),
      truncated: false,
    })
    expect(exactBody.data.limits.knowledge.returned).toBe(KNOWLEDGE_LIMIT)

    const overflowId = 'cw-elg-100'
    await seedKnowledge({
      id: overflowId,
      businessId,
      companyId,
      content: 'eligible-100',
      type: KnowledgeType.FACT,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: new Date(eligibleBaseMs + KNOWLEDGE_LIMIT * 1000),
    })

    const overflowResponse = await getWorkspace(businessId, companyId)
    expect(overflowResponse.statusCode).toBe(200)
    const overflowBody = overflowResponse.json() as WorkspaceSuccessBody
    const overflowItems = [
      ...overflowBody.data.knowledge.confirmed,
      ...overflowBody.data.knowledge.observations,
      ...overflowBody.data.knowledge.aiInferences,
      ...overflowBody.data.knowledge.userInfo,
      ...overflowBody.data.knowledge.needsVerification,
    ]

    expect(overflowItems.map((item) => item.id)).toEqual(eligibleIds)
    expect(overflowItems.map((item) => item.id)).not.toContain(overflowId)
    expect(
      overflowItems.some((item) => String(item.content).startsWith('malformed-')),
    ).toBe(false)
    expect(overflowBody.data.limits.knowledge).toEqual({
      total: KNOWLEDGE_LIMIT + 1,
      returned: knowledgeReturnedCount(overflowBody.data.knowledge),
      truncated: true,
    })
    expect(overflowBody.data.limits.knowledge.returned).toBe(KNOWLEDGE_LIMIT)
  })

  it('preserves long strings without silent truncation', async () => {
    const businessId = await seedBusiness('long-strings')
    const longName = `Северная верфь ${'N'.repeat(240)}-ENDNAME`
    const longContent = `FACT-CONTENT-${'Ж'.repeat(1800)}-ENDCONTENT`
    const longPointValue = `value-${'V'.repeat(900)}-ENDVALUE`
    const longSourceUrl = `https://example.test/path/${'u'.repeat(700)}-endurl`

    const companyId = await seedCompany(businessId, {
      name: longName,
      website: 'https://example.test',
    })
    const contactId = await seedContact(
      businessId,
      companyId,
      `Contact ${'C'.repeat(200)}-ENDCONTACT`,
      'Director',
      'cw-long-contact',
    )
    await seedContactPoint({
      id: 'cw-long-company-point',
      businessId,
      companyId,
      contactId: null,
      type: ContactPointType.EMAIL,
      value: longPointValue,
      isPrimary: true,
      sourceType: SourceType.WEBSITE,
      sourceUrl: longSourceUrl,
    })
    await seedContactPoint({
      id: 'cw-long-person-point',
      businessId,
      companyId,
      contactId,
      type: ContactPointType.PHONE,
      value: `+7${'9'.repeat(40)}-ENDPHONE`,
      isPrimary: true,
      sourceUrl: null,
    })
    await seedKnowledge({
      id: 'cw-long-knowledge',
      businessId,
      companyId,
      content: longContent,
      type: KnowledgeType.FACT,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      sourceType: SourceType.WEBSITE,
      sourceUrl: longSourceUrl,
      createdAt: new Date('2026-05-01T00:00:00.000Z'),
    })

    const response = await getWorkspace(businessId, companyId)
    expect(response.statusCode).toBe(200)
    const body = response.json() as WorkspaceSuccessBody

    expect(body.data.company.name).toBe(longName)
    expect(body.data.contacts[0]?.name).toBe(
      `Contact ${'C'.repeat(200)}-ENDCONTACT`,
    )
    expect(body.data.companyContactPoints[0]?.value).toBe(longPointValue)
    expect(body.data.companyContactPoints[0]?.sourceUrl).toBe(longSourceUrl)
    expect(body.data.contacts[0]?.contactPoints[0]?.value).toBe(
      `+7${'9'.repeat(40)}-ENDPHONE`,
    )
    expect(body.data.knowledge.confirmed[0]?.content).toBe(longContent)
    expect(body.data.knowledge.confirmed[0]?.sourceUrl).toBe(longSourceUrl)
    expect(body.data.limits.companyContactPoints).toEqual({
      total: 1,
      returned: 1,
      truncated: false,
    })
    expect(body.data.limits.contacts).toEqual({
      total: 1,
      returned: 1,
      truncated: false,
    })
    expect(body.data.limits.personContactPoints).toEqual({
      total: 1,
      returned: 1,
      truncated: false,
    })
    expect(body.data.limits.knowledge).toEqual({
      total: 1,
      returned: 1,
      truncated: false,
    })
  })

  it('applies deterministic tie-breakers using explicit fixture ids', async () => {
    const businessId = await seedBusiness('tie-break')
    const companyId = await seedCompany(businessId, { name: 'Tie Break Co' })

    for (let index = 0; index < COMPANY_CONTACT_POINTS_LIMIT - 1; index += 1) {
      await seedContactPoint({
        id: `cw-cp-primary-${String(index).padStart(2, '0')}`,
        businessId,
        companyId,
        contactId: null,
        type: ContactPointType.EMAIL,
        value: `primary-${String(index).padStart(2, '0')}@example.test`,
        isPrimary: true,
      })
    }

    await seedContactPoint({
      id: 'cw-cp-tie-b',
      businessId,
      companyId,
      contactId: null,
      type: ContactPointType.PHONE,
      value: 'tie-b@example.test',
      isPrimary: false,
    })
    await seedContactPoint({
      id: 'cw-cp-tie-a',
      businessId,
      companyId,
      contactId: null,
      type: ContactPointType.PHONE,
      value: 'tie-a@example.test',
      isPrimary: false,
    })
    await seedContactPoint({
      id: 'cw-cp-tie-c',
      businessId,
      companyId,
      contactId: null,
      type: ContactPointType.PHONE,
      value: 'tie-c@example.test',
      isPrimary: false,
    })

    await seedContact(businessId, companyId, 'Same Name', null, 'cw-ct-b')
    await seedContact(businessId, companyId, 'Same Name', null, 'cw-ct-a')
    await seedContact(businessId, companyId, 'Other Name', null, 'cw-ct-c')

    const personContactId = 'cw-ct-a'
    await seedContactPoint({
      id: 'cw-pp-tie-b',
      businessId,
      companyId,
      contactId: personContactId,
      type: ContactPointType.TELEGRAM,
      value: '@tie-b',
      isPrimary: false,
    })
    await seedContactPoint({
      id: 'cw-pp-tie-a',
      businessId,
      companyId,
      contactId: personContactId,
      type: ContactPointType.TELEGRAM,
      value: '@tie-a',
      isPrimary: false,
    })
    await seedContactPoint({
      id: 'cw-pp-tie-c',
      businessId,
      companyId,
      contactId: personContactId,
      type: ContactPointType.TELEGRAM,
      value: '@tie-c',
      isPrimary: false,
    })
    await seedContactPoint({
      id: 'cw-pp-tie-d',
      businessId,
      companyId,
      contactId: personContactId,
      type: ContactPointType.TELEGRAM,
      value: '@tie-d',
      isPrimary: false,
    })
    await seedContactPoint({
      id: 'cw-pp-tie-e',
      businessId,
      companyId,
      contactId: personContactId,
      type: ContactPointType.TELEGRAM,
      value: '@tie-e',
      isPrimary: false,
    })
    await seedContactPoint({
      id: 'cw-pp-tie-f',
      businessId,
      companyId,
      contactId: personContactId,
      type: ContactPointType.TELEGRAM,
      value: '@tie-f',
      isPrimary: false,
    })

    const sharedCreatedAt = new Date('2026-06-01T12:00:00.000Z')
    await seedKnowledge({
      id: 'cw-kn-tie-b',
      businessId,
      companyId,
      content: 'tie-b',
      type: KnowledgeType.FACT,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: sharedCreatedAt,
    })
    await seedKnowledge({
      id: 'cw-kn-tie-a',
      businessId,
      companyId,
      content: 'tie-a',
      type: KnowledgeType.FACT,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: sharedCreatedAt,
    })
    await seedKnowledge({
      id: 'cw-kn-obs-b',
      businessId,
      companyId,
      content: 'obs-b',
      type: KnowledgeType.OBSERVATION,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: sharedCreatedAt,
    })
    await seedKnowledge({
      id: 'cw-kn-obs-a',
      businessId,
      companyId,
      content: 'obs-a',
      type: KnowledgeType.OBSERVATION,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: sharedCreatedAt,
    })

    const response = await getWorkspace(businessId, companyId)
    expect(response.statusCode).toBe(200)
    const body = response.json() as WorkspaceSuccessBody

    expect(body.data.companyContactPoints.map((point) => point.id)).toEqual([
      'cw-cp-primary-00',
      'cw-cp-primary-01',
      'cw-cp-primary-02',
      'cw-cp-primary-03',
      'cw-cp-primary-04',
      'cw-cp-primary-05',
      'cw-cp-primary-06',
      'cw-cp-primary-07',
      'cw-cp-primary-08',
      'cw-cp-tie-a',
    ])
    expect(
      body.data.companyContactPoints.map((point) => point.id),
    ).not.toContain('cw-cp-tie-b')
    expect(
      body.data.companyContactPoints.map((point) => point.id),
    ).not.toContain('cw-cp-tie-c')
    expect(body.data.limits.companyContactPoints).toEqual({
      total: COMPANY_CONTACT_POINTS_LIMIT - 1 + 3,
      returned: COMPANY_CONTACT_POINTS_LIMIT,
      truncated: true,
    })

    expect(body.data.contacts.map((contact) => contact.id)).toEqual([
      'cw-ct-c',
      'cw-ct-a',
      'cw-ct-b',
    ])
    expect(body.data.contacts.map((contact) => contact.name)).toEqual([
      'Other Name',
      'Same Name',
      'Same Name',
    ])

    const personContact = body.data.contacts.find(
      (contact) => contact.id === 'cw-ct-a',
    )
    expect(personContact?.contactPoints.map((point) => point.id)).toEqual([
      'cw-pp-tie-a',
      'cw-pp-tie-b',
      'cw-pp-tie-c',
      'cw-pp-tie-d',
      'cw-pp-tie-e',
    ])
    expect(
      personContact?.contactPoints.map((point) => point.id),
    ).not.toContain('cw-pp-tie-f')

    expect(body.data.knowledge.confirmed.map((item) => item.id)).toEqual([
      'cw-kn-tie-a',
      'cw-kn-tie-b',
    ])
    expect(body.data.knowledge.observations.map((item) => item.id)).toEqual([
      'cw-kn-obs-a',
      'cw-kn-obs-b',
    ])
  })

  it('does not change company or related timestamps on repeated GET', async () => {
    const businessId = await seedBusiness('readonly')
    const companyId = await seedCompany(businessId, {
      assessment: CompanyAssessment.UNDECIDED,
      interactionStage: CompanyInteractionStage.REPLIED,
      workState: CompanyWorkState.PAUSED,
    })
    await seedKnowledge({
      businessId,
      companyId,
      content: 'Stable knowledge',
      type: KnowledgeType.AI_INFERENCE,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
    })

    const before = await prisma.company.findUniqueOrThrow({
      where: { id: companyId },
    })
    const knowledgeBefore = await prisma.knowledge.findMany({
      where: { companyId },
      orderBy: { id: 'asc' },
    })

    const first = await getWorkspace(businessId, companyId)
    const second = await getWorkspace(businessId, companyId)
    expect(first.statusCode).toBe(200)
    expect(second.statusCode).toBe(200)
    expect(first.json()).toEqual(second.json())

    const after = await prisma.company.findUniqueOrThrow({
      where: { id: companyId },
    })
    const knowledgeAfter = await prisma.knowledge.findMany({
      where: { companyId },
      orderBy: { id: 'asc' },
    })

    expect(after.assessment).toBe(CompanyAssessment.UNDECIDED)
    expect(after.interactionStage).toBe(CompanyInteractionStage.REPLIED)
    expect(after.workState).toBe(CompanyWorkState.PAUSED)
    expect(after.updatedAt.toISOString()).toBe(before.updatedAt.toISOString())
    expect(knowledgeAfter).toEqual(knowledgeBefore)
  })
})
