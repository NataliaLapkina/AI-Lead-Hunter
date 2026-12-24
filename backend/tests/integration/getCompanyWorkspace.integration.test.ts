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

// PostgreSQL orders enum columns by declaration order, not as text.
// Verified against prisma/schema.prisma and the init migration:
// CREATE TYPE "ContactPointType" AS ENUM
//   ('EMAIL', 'PHONE', 'TELEGRAM', 'VK', 'WHATSAPP', 'OTHER');
// so `type ASC` yields EMAIL < PHONE < TELEGRAM < VK < WHATSAPP < OTHER,
// which differs from text ordering, where OTHER would sort second.
const CONTACT_POINT_TYPE_DECLARATION_ORDER = [
  ContactPointType.EMAIL,
  ContactPointType.PHONE,
  ContactPointType.TELEGRAM,
  ContactPointType.VK,
  ContactPointType.WHATSAPP,
  ContactPointType.OTHER,
] as const

// Ordering-sensitive fixtures need deterministic relative ids, but a globally
// fixed primary key would collide on a re-run if cleanup ever failed. A shared
// random prefix with ordered suffixes keeps relative lexicographic order while
// staying unique per run.
const FIXTURE_ID_PREFIX = `test-company-workspace-${randomUUID()}`

function scopedId(suffix: string): string {
  return `${FIXTURE_ID_PREFIX}-${suffix}`
}

// Approved DTO field allowlists, taken from
// src/domain/companies/companyWorkspaceResponse.ts and sorted for comparison
// against Object.keys().
const COMPANY_DTO_KEYS = [
  'assessment',
  'city',
  'country',
  'id',
  'interactionStage',
  'name',
  'niche',
  'region',
  'size',
  'updatedAt',
  'website',
  'workState',
]

const CONTACT_POINT_DTO_KEYS = [
  'id',
  'isPrimary',
  'sourceLabel',
  'sourceType',
  'sourceUrl',
  'type',
  'value',
  'verificationStatus',
]

const CONTACT_DTO_KEYS = ['contactPoints', 'id', 'name', 'position']

const KNOWLEDGE_ITEM_DTO_KEYS = [
  'content',
  'id',
  'lastCheckedAt',
  'obtainedAt',
  'sourceLabel',
  'sourceType',
  'sourceUrl',
  'type',
  'verificationStatus',
]

// Columns that exist on the Prisma models but are not part of the approved
// read model and must never reach the response.
const FORBIDDEN_RESPONSE_KEYS = [
  'businessId',
  'companyId',
  'contactId',
  'createdAt',
  'interactionId',
  'normalizedValue',
  'note',
  'origin',
  'originUrl',
  'outcomeId',
  'previousKnowledgeId',
]

function sortedKeys(value: unknown): string[] {
  return Object.keys(value as Record<string, unknown>).sort()
}

function expectContractKeys(
  value: unknown,
  allowedKeys: string[],
  extraForbiddenKeys: string[] = [],
): void {
  const keys = sortedKeys(value)
  expect(keys).toEqual(allowedKeys)
  for (const forbidden of [...FORBIDDEN_RESPONSE_KEYS, ...extraForbiddenKeys]) {
    expect(keys).not.toContain(forbidden)
  }
}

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
      // obtainedAt set, lastCheckedAt left null: the two timestamps must be
      // serialized independently of each other.
      obtainedAt: new Date('2026-11-03T09:15:30.123Z'),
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

    // Exact response shape: every DTO exposes the approved field allowlist and
    // nothing else, so an added internal column fails here instead of leaking.
    expect(sortedKeys(body.data)).toEqual([
      'company',
      'companyContactPoints',
      'contacts',
      'knowledge',
      'limits',
    ])
    expect(sortedKeys(body.data.knowledge)).toEqual([
      'aiInferences',
      'confirmed',
      'needsVerification',
      'observations',
      'userInfo',
    ])
    expect(sortedKeys(body.data.limits)).toEqual([
      'companyContactPoints',
      'contacts',
      'knowledge',
      'personContactPoints',
    ])
    expect(sortedKeys(body.data.limits.companyContactPoints)).toEqual([
      'returned',
      'total',
      'truncated',
    ])
    expectContractKeys(body.data.company, COMPANY_DTO_KEYS)

    expect(body.data.companyContactPoints).toHaveLength(1)
    const companyPoint = body.data.companyContactPoints[0]
    expectContractKeys(companyPoint, CONTACT_POINT_DTO_KEYS, ['updatedAt'])
    expect(companyPoint).toEqual({
      id: expect.any(String),
      type: 'EMAIL',
      value: 'info@example.test',
      verificationStatus: 'VERIFIED',
      isPrimary: true,
      sourceType: 'WEBSITE',
      sourceLabel: 'Сайт',
      sourceUrl: 'https://example.test/contacts',
    })

    expect(body.data.contacts).toHaveLength(1)
    const contact = body.data.contacts[0]
    expectContractKeys(contact, CONTACT_DTO_KEYS, ['updatedAt'])
    expect(contact?.id).toBe(contactId)
    expect(contact?.name).toBe('Иван Петров')
    expect(contact?.position).toBe('Директор')
    expect(contact?.contactPoints).toHaveLength(1)
    const personPoint = contact?.contactPoints[0]
    expectContractKeys(personPoint, CONTACT_POINT_DTO_KEYS, ['updatedAt'])
    expect(personPoint).toEqual({
      id: expect.any(String),
      type: 'PHONE',
      value: '+79990001122',
      verificationStatus: 'UNVERIFIED',
      isPrimary: true,
      sourceType: 'USER',
      sourceLabel: null,
      sourceUrl: null,
    })

    expect(body.data.knowledge.confirmed).toHaveLength(1)
    expect(body.data.knowledge.userInfo).toHaveLength(1)
    expect(body.data.knowledge.needsVerification).toHaveLength(1)
    expect(body.data.knowledge.observations).toEqual([])
    expect(body.data.knowledge.aiInferences).toEqual([])
    for (const item of [
      ...body.data.knowledge.confirmed,
      ...body.data.knowledge.userInfo,
      ...body.data.knowledge.needsVerification,
    ]) {
      expectContractKeys(item, KNOWLEDGE_ITEM_DTO_KEYS, ['updatedAt'])
    }

    // Knowledge timestamps come from raw SQL over TIMESTAMP(3) columns, so the
    // exact instant is asserted, not just the ISO-8601 shape. A timezone shift
    // introduced by driver-level date parsing would fail here.
    // Local QA must also run this suite under a non-UTC TZ: a process-local
    // parse of TIMESTAMP(3) would shift these values while keeping the format.
    expect(body.data.knowledge.confirmed[0]).toEqual({
      id: expect.any(String),
      content: 'Работает с 2008 года.',
      type: 'FACT',
      verificationStatus: 'VERIFIED',
      sourceType: 'WEBSITE',
      sourceLabel: 'О компании',
      sourceUrl: 'https://example.test/about',
      obtainedAt: '2026-11-01T10:00:00.000Z',
      lastCheckedAt: '2026-11-20T12:00:00.000Z',
    })
    // Both timestamps null.
    expect(body.data.knowledge.userInfo[0]?.obtainedAt).toBeNull()
    expect(body.data.knowledge.userInfo[0]?.lastCheckedAt).toBeNull()
    // obtainedAt present with millisecond precision, lastCheckedAt null.
    expect(body.data.knowledge.needsVerification[0]?.obtainedAt).toBe(
      '2026-11-03T09:15:30.123Z',
    )
    expect(body.data.knowledge.needsVerification[0]?.lastCheckedAt).toBeNull()
    expect(body.data.knowledge.needsVerification[0]?.type).toBe('OBSERVATION')
    expect(body.data.knowledge.needsVerification[0]?.verificationStatus).toBe(
      'OUTDATED',
    )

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
    const unknownBusinessBody = unknownBusiness.json() as ErrorBody
    expect(sortedKeys(unknownBusinessBody)).toEqual(['error'])
    expect(sortedKeys(unknownBusinessBody.error)).toEqual([
      'code',
      'details',
      'message',
    ])
    expect(unknownBusinessBody).toEqual({
      error: {
        code: 'BUSINESS_NOT_FOUND',
        message: 'Business not found.',
        details: {},
      },
    })

    const unknownCompany = await getWorkspace(businessA, uniqueId('missing-co'))
    expect(unknownCompany.statusCode).toBe(404)
    const unknownCompanyBody = unknownCompany.json() as ErrorBody
    expect(sortedKeys(unknownCompanyBody)).toEqual(['error'])
    expect(sortedKeys(unknownCompanyBody.error)).toEqual([
      'code',
      'details',
      'message',
    ])
    expect(unknownCompanyBody).toEqual({
      error: {
        code: 'COMPANY_NOT_FOUND',
        message: 'Company not found.',
        details: {},
      },
    })

    const crossBusiness = await getWorkspace(businessA, companyB)
    expect(crossBusiness.statusCode).toBe(404)
    expect(crossBusiness.json()).toEqual({
      error: {
        code: 'COMPANY_NOT_FOUND',
        message: 'Company not found.',
        details: {},
      },
    })

    // A company of another business must be indistinguishable from a company
    // that does not exist: same status code and byte-identical payload.
    expect(crossBusiness.statusCode).toBe(unknownCompany.statusCode)
    expect(crossBusiness.json()).toEqual(unknownCompany.json())
    expect(crossBusiness.payload).toBe(unknownCompany.payload)
    expect(crossBusiness.payload).not.toContain(businessB)
    expect(crossBusiness.payload).not.toContain(companyB)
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

    // The approved contract preserves createdAt ASC, id ASC order *inside* each
    // group. It does not produce a globally chronological sequence once the
    // groups are concatenated, so each group is asserted independently.
    expect(body.data.knowledge.confirmed.map((item) => item.content)).toEqual([
      'Previous valid',
      'Valid with nulls',
      'Valid with null-company previous',
    ])
    expect(
      body.data.knowledge.observations.map((item) => item.content),
    ).toEqual(['Valid with matching refs'])
    expect(body.data.knowledge.aiInferences).toEqual([])
    expect(body.data.knowledge.userInfo).toEqual([])
    expect(body.data.knowledge.needsVerification).toEqual([])

    const contents = [
      ...body.data.knowledge.confirmed,
      ...body.data.knowledge.observations,
      ...body.data.knowledge.aiInferences,
      ...body.data.knowledge.userInfo,
      ...body.data.knowledge.needsVerification,
    ].map((item) => item.content)
    expect(contents).toHaveLength(4)
    expect(new Set(contents).size).toBe(4)
    for (const excluded of [
      'Malformed contact ref',
      'Malformed interaction ref',
      'Malformed outcome ref',
      'Malformed previous knowledge ref',
      'Malformed previous sibling company',
      'Previous foreign',
      'Previous sibling company',
      'Previous null company',
      'Foreign knowledge',
    ]) {
      expect(contents).not.toContain(excluded)
    }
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

    // Every seeded contact holds more points than the per-contact limit, so
    // each returned contact must be capped at exactly that limit.
    for (const contact of body.data.contacts) {
      expect(contact.contactPoints).toHaveLength(
        PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT,
      )
    }

    const personReturned = body.data.contacts.reduce(
      (sum, contact) => sum + contact.contactPoints.length,
      0,
    )
    expect(personReturned).toBe(PERSON_CONTACT_POINTS_GLOBAL_LIMIT)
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
      scopedId('filter-wrong-contact'),
    )

    const malformedBaseMs = Date.parse('2026-04-01T00:00:00.000Z')
    const eligibleBaseMs = Date.parse('2026-04-02T00:00:00.000Z')
    const malformedIds: string[] = []
    const eligibleIds: string[] = []

    for (let index = 0; index < KNOWLEDGE_LIMIT; index += 1) {
      const id = scopedId(`mal-${String(index).padStart(3, '0')}`)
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
      const id = scopedId(`elg-${String(index).padStart(3, '0')}`)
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

    const overflowId = scopedId('elg-100')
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
      scopedId('long-contact'),
    )
    await seedContactPoint({
      id: scopedId('long-company-point'),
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
      id: scopedId('long-person-point'),
      businessId,
      companyId,
      contactId,
      type: ContactPointType.PHONE,
      value: `+7${'9'.repeat(40)}-ENDPHONE`,
      isPrimary: true,
      sourceUrl: null,
    })
    await seedKnowledge({
      id: scopedId('long-knowledge'),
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
        id: scopedId(`cp-primary-${String(index).padStart(2, '0')}`),
        businessId,
        companyId,
        contactId: null,
        type: ContactPointType.EMAIL,
        value: `primary-${String(index).padStart(2, '0')}@example.test`,
        isPrimary: true,
      })
    }

    await seedContactPoint({
      id: scopedId('cp-tie-b'),
      businessId,
      companyId,
      contactId: null,
      type: ContactPointType.PHONE,
      value: 'tie-b@example.test',
      isPrimary: false,
    })
    await seedContactPoint({
      id: scopedId('cp-tie-a'),
      businessId,
      companyId,
      contactId: null,
      type: ContactPointType.PHONE,
      value: 'tie-a@example.test',
      isPrimary: false,
    })
    await seedContactPoint({
      id: scopedId('cp-tie-c'),
      businessId,
      companyId,
      contactId: null,
      type: ContactPointType.PHONE,
      value: 'tie-c@example.test',
      isPrimary: false,
    })

    await seedContact(
      businessId,
      companyId,
      'Same Name',
      null,
      scopedId('ct-b'),
    )
    await seedContact(
      businessId,
      companyId,
      'Same Name',
      null,
      scopedId('ct-a'),
    )
    await seedContact(
      businessId,
      companyId,
      'Other Name',
      null,
      scopedId('ct-c'),
    )

    const personContactId = scopedId('ct-a')
    for (const suffix of ['b', 'a', 'c', 'd', 'e', 'f']) {
      await seedContactPoint({
        id: scopedId(`pp-tie-${suffix}`),
        businessId,
        companyId,
        contactId: personContactId,
        type: ContactPointType.TELEGRAM,
        value: `@tie-${suffix}`,
        isPrimary: false,
      })
    }

    const sharedCreatedAt = new Date('2026-06-01T12:00:00.000Z')
    await seedKnowledge({
      id: scopedId('kn-tie-b'),
      businessId,
      companyId,
      content: 'tie-b',
      type: KnowledgeType.FACT,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: sharedCreatedAt,
    })
    await seedKnowledge({
      id: scopedId('kn-tie-a'),
      businessId,
      companyId,
      content: 'tie-a',
      type: KnowledgeType.FACT,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: sharedCreatedAt,
    })
    await seedKnowledge({
      id: scopedId('kn-obs-b'),
      businessId,
      companyId,
      content: 'obs-b',
      type: KnowledgeType.OBSERVATION,
      verificationStatus: KnowledgeVerificationStatus.VERIFIED,
      createdAt: sharedCreatedAt,
    })
    await seedKnowledge({
      id: scopedId('kn-obs-a'),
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
      scopedId('cp-primary-00'),
      scopedId('cp-primary-01'),
      scopedId('cp-primary-02'),
      scopedId('cp-primary-03'),
      scopedId('cp-primary-04'),
      scopedId('cp-primary-05'),
      scopedId('cp-primary-06'),
      scopedId('cp-primary-07'),
      scopedId('cp-primary-08'),
      scopedId('cp-tie-a'),
    ])
    expect(
      body.data.companyContactPoints.map((point) => point.id),
    ).not.toContain(scopedId('cp-tie-b'))
    expect(
      body.data.companyContactPoints.map((point) => point.id),
    ).not.toContain(scopedId('cp-tie-c'))
    expect(body.data.limits.companyContactPoints).toEqual({
      total: COMPANY_CONTACT_POINTS_LIMIT - 1 + 3,
      returned: COMPANY_CONTACT_POINTS_LIMIT,
      truncated: true,
    })

    expect(body.data.contacts.map((contact) => contact.id)).toEqual([
      scopedId('ct-c'),
      scopedId('ct-a'),
      scopedId('ct-b'),
    ])
    expect(body.data.contacts.map((contact) => contact.name)).toEqual([
      'Other Name',
      'Same Name',
      'Same Name',
    ])

    const personContact = body.data.contacts.find(
      (contact) => contact.id === scopedId('ct-a'),
    )
    expect(personContact?.contactPoints.map((point) => point.id)).toEqual([
      scopedId('pp-tie-a'),
      scopedId('pp-tie-b'),
      scopedId('pp-tie-c'),
      scopedId('pp-tie-d'),
      scopedId('pp-tie-e'),
    ])
    expect(
      personContact?.contactPoints.map((point) => point.id),
    ).not.toContain(scopedId('pp-tie-f'))

    expect(body.data.knowledge.confirmed.map((item) => item.id)).toEqual([
      scopedId('kn-tie-a'),
      scopedId('kn-tie-b'),
    ])
    expect(body.data.knowledge.observations.map((item) => item.id)).toEqual([
      scopedId('kn-obs-a'),
      scopedId('kn-obs-b'),
    ])
  })

  it('orders contact points by enum declaration order ahead of id', async () => {
    // PostgreSQL compares enum values by declaration order, so `type ASC` means
    // EMAIL < PHONE < TELEGRAM < VK < WHATSAPP < OTHER, not text order (which
    // would place OTHER second). Every point here shares isPrimary = false and
    // carries an id suffix that is the exact reverse of the expected type
    // order, so a sort that ignored `type` would return the opposite sequence.
    const businessId = await seedBusiness('type-order')
    const companyId = await seedCompany(businessId, { name: 'Type Order Co' })
    const contactId = await seedContact(
      businessId,
      companyId,
      'Type Order Person',
      null,
      scopedId('type-contact'),
    )

    const companyTypesByDescendingIdPriority = [
      ...CONTACT_POINT_TYPE_DECLARATION_ORDER,
    ].reverse()
    const companyIdSuffixes = ['a', 'b', 'c', 'd', 'e', 'f']
    for (const [
      index,
      pointType,
    ] of companyTypesByDescendingIdPriority.entries()) {
      await seedContactPoint({
        id: scopedId(`type-cp-${companyIdSuffixes[index]}`),
        businessId,
        companyId,
        contactId: null,
        type: pointType,
        value: `company-${pointType}@example.test`,
        isPrimary: false,
      })
    }

    // Person-linked points use five types so that none are dropped by the
    // per-contact limit of five, which would otherwise hide the tail of the
    // enum order.
    const personTypes = [
      ContactPointType.EMAIL,
      ContactPointType.PHONE,
      ContactPointType.TELEGRAM,
      ContactPointType.WHATSAPP,
      ContactPointType.OTHER,
    ]
    const personTypesByDescendingIdPriority = [...personTypes].reverse()
    const personIdSuffixes = ['a', 'b', 'c', 'd', 'e']
    for (const [
      index,
      pointType,
    ] of personTypesByDescendingIdPriority.entries()) {
      await seedContactPoint({
        id: scopedId(`type-pp-${personIdSuffixes[index]}`),
        businessId,
        companyId,
        contactId,
        type: pointType,
        value: `person-${pointType}@example.test`,
        isPrimary: false,
      })
    }

    const response = await getWorkspace(businessId, companyId)
    expect(response.statusCode).toBe(200)
    const body = response.json() as WorkspaceSuccessBody

    const expectedCompanyTypes = [...CONTACT_POINT_TYPE_DECLARATION_ORDER]
    const expectedCompanyIds = [...companyIdSuffixes]
      .reverse()
      .map((suffix) => scopedId(`type-cp-${suffix}`))
    const returnedCompanyIds = body.data.companyContactPoints.map(
      (point) => point.id,
    )

    expect(body.data.companyContactPoints.map((point) => point.type)).toEqual(
      expectedCompanyTypes,
    )
    expect(returnedCompanyIds).toEqual(expectedCompanyIds)
    // Ordering by id alone would produce a different, reversed sequence.
    expect(returnedCompanyIds).not.toEqual([...returnedCompanyIds].sort())
    expect([...returnedCompanyIds].reverse()).toEqual(
      [...returnedCompanyIds].sort(),
    )
    expect(body.data.limits.companyContactPoints).toEqual({
      total: expectedCompanyTypes.length,
      returned: expectedCompanyTypes.length,
      truncated: false,
    })

    const personContact = body.data.contacts.find(
      (candidate) => candidate.id === contactId,
    )
    const returnedPersonIds =
      personContact?.contactPoints.map((point) => point.id) ?? []
    const expectedPersonIds = [...personIdSuffixes]
      .reverse()
      .map((suffix) => scopedId(`type-pp-${suffix}`))

    expect(personContact?.contactPoints.map((point) => point.type)).toEqual(
      personTypes,
    )
    expect(returnedPersonIds).toEqual(expectedPersonIds)
    expect(returnedPersonIds).not.toEqual([...returnedPersonIds].sort())
    expect([...returnedPersonIds].reverse()).toEqual(
      [...returnedPersonIds].sort(),
    )
    expect(body.data.limits.personContactPoints).toEqual({
      total: personTypes.length,
      returned: personTypes.length,
      truncated: false,
    })
  })

  it('reports no truncation when collections sit exactly on their limits', async () => {
    const businessId = await seedBusiness('exact-limits')
    const companyId = await seedCompany(businessId, { name: 'Exact Limit Co' })

    for (let index = 0; index < COMPANY_CONTACT_POINTS_LIMIT; index += 1) {
      await seedContactPoint({
        businessId,
        companyId,
        contactId: null,
        type: ContactPointType.EMAIL,
        value: `exact-company-${String(index).padStart(2, '0')}@example.test`,
        isPrimary: index === 0,
      })
    }

    for (let index = 0; index < CONTACTS_LIMIT; index += 1) {
      const contactId = await seedContact(
        businessId,
        companyId,
        `Exact Contact ${String(index).padStart(2, '0')}`,
      )
      for (
        let pointIndex = 0;
        pointIndex < PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT;
        pointIndex += 1
      ) {
        await seedContactPoint({
          businessId,
          companyId,
          contactId,
          type: ContactPointType.PHONE,
          value: `+7222${index}${pointIndex}${randomUUID().slice(0, 4)}`,
          isPrimary: pointIndex === 0,
        })
      }
    }

    const response = await getWorkspace(businessId, companyId)
    expect(response.statusCode).toBe(200)
    const body = response.json() as WorkspaceSuccessBody

    expect(body.data.companyContactPoints).toHaveLength(
      COMPANY_CONTACT_POINTS_LIMIT,
    )
    expect(body.data.limits.companyContactPoints).toEqual({
      total: COMPANY_CONTACT_POINTS_LIMIT,
      returned: COMPANY_CONTACT_POINTS_LIMIT,
      truncated: false,
    })

    expect(body.data.contacts).toHaveLength(CONTACTS_LIMIT)
    expect(body.data.limits.contacts).toEqual({
      total: CONTACTS_LIMIT,
      returned: CONTACTS_LIMIT,
      truncated: false,
    })

    for (const contact of body.data.contacts) {
      expect(contact.contactPoints).toHaveLength(
        PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT,
      )
    }
    const personReturned = body.data.contacts.reduce(
      (sum, contact) => sum + contact.contactPoints.length,
      0,
    )
    expect(personReturned).toBe(PERSON_CONTACT_POINTS_GLOBAL_LIMIT)
    expect(body.data.limits.personContactPoints).toEqual({
      total: PERSON_CONTACT_POINTS_GLOBAL_LIMIT,
      returned: PERSON_CONTACT_POINTS_GLOBAL_LIMIT,
      truncated: false,
    })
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
