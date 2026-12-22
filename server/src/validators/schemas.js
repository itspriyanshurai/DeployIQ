import { z } from 'zod';

const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid MongoDB id');
const empty = z.object({}).strict();
const request = ({ body = empty, query = empty, params = empty }) =>
  z.object({ body, query, params }).strict();
const objectBody = shape => z.object(shape).strict();
const idParams = request({ params: objectBody({ id }) });
const page = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(10000)).optional();
const limit = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(100)).optional();
const pagination = { page, limit };
const repositoryUrl = z.union([
  z.literal(''),
  z.string().url().refine(value => ['http:', 'https:'].includes(new URL(value).protocol), {
    message: 'Repository URL must use HTTP or HTTPS'
  })
]);
const readiness = z.object({
  automatedTests: z.boolean().optional(),
  codeReview: z.boolean().optional(),
  environmentVerified: z.boolean().optional(),
  buildValidated: z.boolean().optional(),
  migrationsReviewed: z.boolean().optional()
}).strict();

export const projectCreate = request({
  body: objectBody({
    name: z.string().trim().min(2).max(80),
    description: z.string().max(500).optional(),
    repositoryUrl: repositoryUrl.optional(),
    team: z.string().max(80).optional()
  })
});
export const projectList = request({
  query: objectBody(pagination)
});
export const projectUpdate = request({
  body: objectBody({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().max(500).optional(),
    repositoryUrl: repositoryUrl.optional(),
    team: z.string().max(80).optional()
  }).refine(body => Object.keys(body).length > 0, 'At least one project field is required'),
  params: objectBody({ id })
});
export const projectIdParams = idParams;

export const releaseCreate = request({
  body: objectBody({
    projectId: id,
    version: z.string().trim().min(1).max(40),
    notes: z.string().max(3000).optional(),
    readiness: readiness.optional()
  })
});
export const releaseUpdate = request({
  body: objectBody({
    version: z.string().trim().min(1).max(40).optional(),
    notes: z.string().max(3000).optional(),
    readiness: readiness.optional()
  }).refine(body => Object.keys(body).length > 0, 'At least one release field is required'),
  params: objectBody({ id })
});
export const releaseIdParams = idParams;
export const releaseList = request({
  query: objectBody({ ...pagination, projectId: id.optional() })
});

export const environmentCreate = request({
  body: objectBody({
    projectId: id,
    name: z.enum(['Development', 'Staging', 'Production']),
    region: z.string().max(120).optional(),
    status: z.enum(['healthy', 'degraded', 'offline']).optional()
  })
});
export const environmentUpdate = request({
  body: objectBody({
    name: z.enum(['Development', 'Staging', 'Production']).optional(),
    region: z.string().max(120).optional(),
    status: z.enum(['healthy', 'degraded', 'offline']).optional()
  }).refine(body => Object.keys(body).length > 0, 'At least one environment field is required'),
  params: objectBody({ id })
});
export const environmentIdParams = idParams;
export const environmentList = request({
  query: objectBody({ ...pagination, projectId: id.optional() })
});

export const deploymentCreate = request({
  body: objectBody({
    projectId: id,
    releaseId: id,
    environmentId: id,
    triggeredBy: z.string().max(100).optional(),
    commit: z.string().max(80).optional()
  })
});
export const deploymentTransition = request({
  body: objectBody({
    status: z.enum(['running', 'successful', 'failed']),
    errorMessage: z.string().max(1000).optional()
  }),
  params: objectBody({ id })
});
export const healthCheckCreate = request({
  body: objectBody({
    statusCode: z.number().int().min(100).max(599),
    responseTimeMs: z.number().int().min(0).max(600000),
    result: z.enum(['healthy', 'degraded', 'failed']),
    note: z.string().max(500).optional()
  }),
  params: objectBody({ id })
});
export const deploymentRollback = request({
  body: objectBody({ reason: z.string().max(1000).optional() }),
  params: objectBody({ id })
});
export const deploymentIdParams = idParams;
export const deploymentList = request({
  query: objectBody({
    ...pagination,
    projectId: id.optional(),
    environmentId: id.optional(),
    status: z.enum(['pending', 'running', 'successful', 'failed', 'rolled_back']).optional(),
    search: z.string().trim().max(100).optional()
  })
});

export const incidentCreate = request({
  body: objectBody({
    deploymentId: id,
    title: z.string().trim().min(3).max(140),
    description: z.string().max(3000).optional(),
    severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    assignee: z.string().max(100).optional()
  })
});
export const incidentUpdate = request({
  body: objectBody({
    title: z.string().trim().min(3).max(140).optional(),
    description: z.string().max(3000).optional(),
    severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    status: z.enum(['open', 'investigating', 'resolved']).optional(),
    rootCause: z.string().max(3000).optional(),
    resolution: z.string().max(3000).optional(),
    assignee: z.string().max(100).optional()
  }).refine(body => Object.keys(body).length > 0, 'At least one incident field is required'),
  params: objectBody({ id })
});
export const incidentIdParams = idParams;
export const incidentList = request({
  query: objectBody({
    ...pagination,
    status: z.enum(['open', 'investigating', 'resolved']).optional()
  })
});
export const auditList = request({
  query: objectBody({
    ...pagination,
    entityType: z.string().trim().min(1).max(80).optional()
  })
});
