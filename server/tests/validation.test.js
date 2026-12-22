import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validate } from '../src/middleware/validate.js';
import {
  projectCreate, projectList, projectUpdate,
  releaseUpdate, environmentUpdate, deploymentTransition,
  healthCheckCreate, incidentUpdate, deploymentList
} from '../src/validators/schemas.js';
import { escapeRegex } from '../src/utils/http.js';

const request = (body = {}, query = {}, params = {}) => ({ body, query, params });
const id = '507f1f77bcf86cd799439011';

describe('request validation', () => {
  it('uses the parsed Zod body instead of the original request body', () => {
    const req = request({ name: '  API  ' });
    const next = vi.fn();

    validate(projectCreate)(req, {}, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.validated.body).toEqual({ name: 'API' });
    expect(req.body).toEqual(req.validated.body);
  });

  it('rejects unknown create and update fields', () => {
    expect(projectCreate.safeParse(request({ name: 'API', archived: true })).success).toBe(false);
    expect(projectUpdate.safeParse(request({ archived: true }, {}, { id })).success).toBe(false);
  });

  it('prevents reassignment of release and environment project references', () => {
    expect(releaseUpdate.safeParse(request({ projectId: id }, {}, { id })).success).toBe(false);
    expect(environmentUpdate.safeParse(request({ projectId: id }, {}, { id })).success).toBe(false);
  });

  it('accepts only valid deployment transitions and health-check values', () => {
    expect(deploymentTransition.safeParse(request({ status: 'running' }, {}, { id })).success).toBe(true);
    expect(deploymentTransition.safeParse(request({ status: 'rolled_back' }, {}, { id })).success).toBe(false);
    expect(healthCheckCreate.safeParse(request({
      statusCode: 600, responseTimeMs: 20, result: 'healthy'
    }, {}, { id })).success).toBe(false);
  });

  it('validates incident update fields and bounded list filters', () => {
    expect(incidentUpdate.safeParse(request({ deploymentId: id }, {}, { id })).success).toBe(false);
    expect(incidentUpdate.safeParse(request({}, {}, { id })).success).toBe(false);
    expect(projectList.safeParse(request({}, { page: '0' })).success).toBe(false);
    expect(projectList.safeParse(request({}, { limit: '101' })).success).toBe(false);
    expect(deploymentList.safeParse(request({}, { search: 'x'.repeat(101) })).success).toBe(false);
    expect(deploymentList.safeParse(request({}, { status: { $ne: 'failed' } })).success).toBe(false);
  });

  it('allows only HTTP and HTTPS repository URLs', () => {
    const parsed = value => projectCreate.safeParse(request({
      name: 'API',
      repositoryUrl: value
    })).success;
    expect(parsed('https://github.com/acme/api')).toBe(true);
    expect(parsed('http://github.com/acme/api')).toBe(true);
    expect(parsed('javascript:alert(1)')).toBe(false);
    expect(parsed('')).toBe(true);
  });

  it('escapes search metacharacters so matching is literal', () => {
    const regex = new RegExp(escapeRegex('v1.*(rc)'), 'i');
    expect(regex.test('V1.*(RC)')).toBe(true);
    expect(regex.test('v1-anything-rc')).toBe(false);
  });
});
