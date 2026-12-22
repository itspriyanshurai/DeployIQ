import { beforeEach, describe, expect, it, vi } from 'vitest';

const models = vi.hoisted(() => ({
  Project: { findById: vi.fn() },
  Release: { findById: vi.fn() },
  Environment: { findById: vi.fn() },
  Deployment: { create: vi.fn(), findById: vi.fn(), findOne: vi.fn() },
  Incident: { create: vi.fn(), findById: vi.fn() },
  AuditLog: { create: vi.fn() }
}));

vi.mock('../src/models/index.js', () => models);

import { createDeployment, requireActiveProject, rollbackDeployment } from '../src/services/core.js';
import { deploymentController, incidentController } from '../src/controllers/controllers.js';

const readyRelease = projectId => ({
  projectId,
  readiness: {
    automatedTests: true,
    codeReview: true,
    environmentVerified: true,
    buildValidated: true,
    migrationsReviewed: true
  }
});

describe('project and deployment integrity', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('rejects new records for archived projects', async () => {
    models.Project.findById.mockResolvedValue({ _id: 'p1', archived: true });

    await expect(requireActiveProject('p1')).rejects.toMatchObject({ statusCode: 409 });
  });

  it('rejects deployments whose release belongs to another project', async () => {
    models.Project.findById.mockResolvedValue({ _id: 'p1', archived: false });
    models.Release.findById.mockResolvedValue(readyRelease('p2'));
    models.Environment.findById.mockResolvedValue({ projectId: 'p1' });

    await expect(createDeployment({
      projectId: 'p1',
      releaseId: 'r1',
      environmentId: 'e1'
    })).rejects.toMatchObject({ statusCode: 400 });
    expect(models.Deployment.create).not.toHaveBeenCalled();
  });

  it('rejects deployments for archived projects before creating records', async () => {
    models.Project.findById.mockResolvedValue({ _id: 'p1', archived: true });
    models.Release.findById.mockResolvedValue(readyRelease('p1'));
    models.Environment.findById.mockResolvedValue({ projectId: 'p1' });

    await expect(createDeployment({
      projectId: 'p1',
      releaseId: 'r1',
      environmentId: 'e1'
    })).rejects.toMatchObject({ statusCode: 409 });
    expect(models.Deployment.create).not.toHaveBeenCalled();
  });

  it('requires resolution text before resolving an incident', async () => {
    const incident = { status: 'investigating', resolution: '', save: vi.fn() };
    models.Incident.findById.mockResolvedValue(incident);

    await expect(incidentController.update({
      validated: { params: { id: 'i1' }, body: { status: 'resolved' } }
    }, { json: vi.fn() })).rejects.toMatchObject({ statusCode: 400 });
    expect(incident.save).not.toHaveBeenCalled();
  });

  it('rejects incident creation for an archived deployment project', async () => {
    models.Deployment.findById.mockResolvedValue({ status: 'failed', projectId: 'p1' });
    models.Project.findById.mockResolvedValue({ _id: 'p1', archived: true });

    await expect(incidentController.create({
      validated: { body: { deploymentId: 'd1', title: 'Failed deployment' } }
    }, { status: vi.fn().mockReturnThis(), json: vi.fn() }))
      .rejects.toMatchObject({ statusCode: 409 });
    expect(models.Incident.create).not.toHaveBeenCalled();
  });

  it('rejects rollback for an archived deployment project before mutation', async () => {
    const failed = { _id: 'd1', status: 'failed', projectId: 'p1', save: vi.fn() };
    models.Deployment.findById.mockResolvedValue(failed);
    models.Project.findById.mockResolvedValue({ _id: 'p1', archived: true });

    await expect(rollbackDeployment('d1')).rejects.toMatchObject({ statusCode: 409 });
    expect(models.Deployment.findOne).not.toHaveBeenCalled();
    expect(failed.save).not.toHaveBeenCalled();
    expect(models.Deployment.create).not.toHaveBeenCalled();
  });

  it('rejects health-check creation for an archived deployment project', async () => {
    const deployment = {
      status: 'successful',
      projectId: 'p1',
      healthChecks: [],
      save: vi.fn()
    };
    models.Deployment.findById.mockResolvedValue(deployment);
    models.Project.findById.mockResolvedValue({ _id: 'p1', archived: true });

    await expect(deploymentController.health({
      validated: {
        params: { id: 'd1' },
        body: { statusCode: 200, responseTimeMs: 50, result: 'healthy' }
      }
    }, { status: vi.fn().mockReturnThis(), json: vi.fn() }))
      .rejects.toMatchObject({ statusCode: 409 });
    expect(deployment.healthChecks).toHaveLength(0);
    expect(deployment.save).not.toHaveBeenCalled();
  });

  it('continues to serve existing deployment reads for archived projects', async () => {
    const deployment = { _id: 'd1', projectId: 'p1' };
    models.Deployment.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(deployment)
    });
    const res = { json: vi.fn() };

    await deploymentController.get({ validated: { params: { id: 'd1' } } }, res);

    expect(res.json).toHaveBeenCalledWith({ success: true, data: deployment });
  });
});
