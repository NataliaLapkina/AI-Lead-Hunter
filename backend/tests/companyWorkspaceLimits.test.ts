import { describe, expect, it } from 'vitest'
import {
  COMPANY_CONTACT_POINTS_LIMIT,
  CONTACTS_LIMIT,
  KNOWLEDGE_LIMIT,
  PERSON_CONTACT_POINTS_GLOBAL_LIMIT,
  PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT,
} from '../src/domain/companies/companyWorkspaceResponse.js'

// Owner-approved Stage 5.1 payload limits. These literals are the contract:
// changing a value here requires a separate owner decision. The integration
// suite derives its fixtures and expectations from the same constants, so it
// cannot detect an accidental change on its own.
describe('company workspace approved payload limits', () => {
  it('pins the owner-approved limit values', () => {
    expect(COMPANY_CONTACT_POINTS_LIMIT).toBe(10)
    expect(CONTACTS_LIMIT).toBe(10)
    expect(PERSON_CONTACT_POINTS_PER_CONTACT_LIMIT).toBe(5)
    expect(PERSON_CONTACT_POINTS_GLOBAL_LIMIT).toBe(50)
    expect(KNOWLEDGE_LIMIT).toBe(100)
  })
})
