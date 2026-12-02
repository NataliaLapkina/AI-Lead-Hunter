import type { FastifyInstance } from 'fastify'
import { getCompanyWorkspace } from '../../application/companies/getCompanyWorkspace.js'
import { BusinessNotFoundError } from '../../application/companies/listCompanies.js'
import { CompanyNotFoundError } from '../../application/companies/updateCompanyAssessment.js'

type GetCompanyWorkspaceParams = {
  businessId: string
  companyId: string
}

export async function registerGetCompanyWorkspaceRoute(
  app: FastifyInstance,
  apiPrefix: string,
): Promise<void> {
  app.get<{ Params: GetCompanyWorkspaceParams }>(
    `${apiPrefix}/businesses/:businessId/companies/:companyId/workspace`,
    async (request, reply) => {
      try {
        const payload = await getCompanyWorkspace({
          businessId: request.params.businessId,
          companyId: request.params.companyId,
        })

        return reply.status(200).send({
          data: payload,
        })
      } catch (error) {
        if (error instanceof BusinessNotFoundError) {
          return reply.status(404).send({
            error: {
              code: 'BUSINESS_NOT_FOUND',
              message: 'Business not found.',
              details: {},
            },
          })
        }

        if (error instanceof CompanyNotFoundError) {
          return reply.status(404).send({
            error: {
              code: 'COMPANY_NOT_FOUND',
              message: 'Company not found.',
              details: {},
            },
          })
        }

        throw error
      }
    },
  )
}
