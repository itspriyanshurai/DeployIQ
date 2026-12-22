import { Project, Release, Environment, Deployment, Incident, AuditLog } from '../models/index.js';
import { AppError, escapeRegex, sendList } from '../utils/http.js';
import { audit, calculateReadiness, createDeployment, transitionDeployment, rollbackDeployment, requireActiveProject } from '../services/core.js';

const exists = async (Model, id, label) => {
  const doc = await Model.findById(id);
  if (!doc) throw new AppError(`${label} not found`, 404);
  return doc;
};

const paging = req => ({
  page: req.validated.query.page || 1,
  limit: req.validated.query.limit || 20
});

async function list(Model, req, res, filter = {}, populate = '') {
  const { page, limit } = paging(req);
  let query = Model.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  if (populate) query = query.populate(populate);
  const [data, total] = await Promise.all([
    query,
    Model.countDocuments(filter)
  ]);
  sendList(res, data, total, page, limit);
}

export const projectController = {
  list: (req, res) => list(Project, req, res, { archived: false }),
  create: async (req, res) => {
    const data = await Project.create(req.validated.body);
    await audit('project.created', 'project', data._id, `Created project ${data.name}`);
    res.status(201).json({ success: true, data });
  },
  get: async (req, res) => res.json({
    success: true,
    data: await exists(Project, req.validated.params.id, 'Project')
  }),
  update: async (req, res) => {
    const project = await exists(Project, req.validated.params.id, 'Project');
    if (project.archived) throw new AppError('Archived projects cannot be updated', 409);
    const data = await Project.findByIdAndUpdate(
      req.validated.params.id,
      { $set: req.validated.body },
      { new: true, runValidators: true }
    );
    if (!data) throw new AppError('Project not found', 404);
    await audit('project.updated', 'project', data._id, `Updated project ${data.name}`);
    res.json({ success: true, data });
  },
  remove: async (req, res) => {
    const data = await exists(Project, req.validated.params.id, 'Project');
    data.archived = true;
    await data.save();
    await audit('project.archived', 'project', data._id, `Archived project ${data.name}`);
    res.json({ success: true, message: 'Project archived' });
  }
};

export const releaseController = {
  list: (req, res) => {
    const { projectId } = req.validated.query;
    return list(Release, req, res, projectId ? { projectId } : {}, 'projectId');
  },
  create: async (req, res) => {
    await requireActiveProject(req.validated.body.projectId);
    const data = await Release.create(req.validated.body);
    await audit('release.created', 'release', data._id, `Created release ${data.version}`);
    res.status(201).json({ success: true, data });
  },
  get: async (req, res) => res.json({
    success: true,
    data: await exists(Release, req.validated.params.id, 'Release')
  }),
  update: async (req, res) => {
    const data = await Release.findByIdAndUpdate(
      req.validated.params.id,
      { $set: req.validated.body },
      { new: true, runValidators: true }
    );
    if (!data) throw new AppError('Release not found', 404);
    await audit('release.updated', 'release', data._id, `Updated release ${data.version}`);
    res.json({ success: true, data });
  },
  remove: async (req, res) => {
    const data = await exists(Release, req.validated.params.id, 'Release');
    if (await Deployment.exists({ releaseId: data._id })) {
      throw new AppError('Release has deployment history and cannot be deleted', 409);
    }
    await data.deleteOne();
    res.json({ success: true, message: 'Release deleted' });
  },
  readiness: async (req, res) => {
    const data = await exists(Release, req.validated.params.id, 'Release');
    res.json({ success: true, data: calculateReadiness(data.readiness) });
  }
};

export const environmentController = {
  list: (req, res) => {
    const { projectId } = req.validated.query;
    return list(Environment, req, res, projectId ? { projectId } : {}, 'projectId');
  },
  create: async (req, res) => {
    await requireActiveProject(req.validated.body.projectId);
    const data = await Environment.create(req.validated.body);
    await audit('environment.created', 'environment', data._id, `Created ${data.name} environment`);
    res.status(201).json({ success: true, data });
  },
  update: async (req, res) => {
    const data = await Environment.findByIdAndUpdate(
      req.validated.params.id,
      { $set: req.validated.body },
      { new: true, runValidators: true }
    );
    if (!data) throw new AppError('Environment not found', 404);
    await audit('environment.updated', 'environment', data._id, `Updated ${data.name} environment`);
    res.json({ success: true, data });
  }
};

export const deploymentController = {
  list: async (req, res) => {
    const { projectId, environmentId, status, search } = req.validated.query;
    const filter = {};
    if (projectId) filter.projectId = projectId;
    if (environmentId) filter.environmentId = environmentId;
    if (status) filter.status = status;
    if (search) {
      const releaseIds = await Release.find({
        version: new RegExp(escapeRegex(search), 'i')
      }).distinct('_id');
      filter.releaseId = { $in: releaseIds };
    }
    return list(Deployment, req, res, filter, [
      { path: 'projectId', select: 'name' },
      { path: 'releaseId', select: 'version' },
      { path: 'environmentId', select: 'name' }
    ]);
  },
  create: async (req, res) => {
    const data = await createDeployment(req.validated.body);
    res.status(201).json({ success: true, data });
  },
  get: async (req, res) => {
    const data = await Deployment.findById(req.validated.params.id)
      .populate('projectId releaseId environmentId');
    if (!data) throw new AppError('Deployment not found', 404);
    res.json({ success: true, data });
  },
  transition: async (req, res) => {
    const { status, errorMessage = '' } = req.validated.body;
    const data = await transitionDeployment(req.validated.params.id, status, errorMessage);
    res.json({ success: true, data });
  },
  health: async (req, res) => {
    const data = await exists(Deployment, req.validated.params.id, 'Deployment');
    if (data.status !== 'successful') {
      throw new AppError('Health checks can only be recorded for successful deployments', 409);
    }
    await requireActiveProject(data.projectId);
    const { statusCode, responseTimeMs, result, note = '' } = req.validated.body;
    const healthCheck = { statusCode, responseTimeMs, result, note, checkedAt: new Date() };
    data.healthChecks.push(healthCheck);
    await data.save();
    await audit(
      'deployment.health_check',
      'deployment',
      data._id,
      `Health check: ${healthCheck.result}`,
      healthCheck
    );
    res.status(201).json({ success: true, data: healthCheck });
  },
  rollback: async (req, res) => {
    const { reason = '' } = req.validated.body;
    const data = await rollbackDeployment(req.validated.params.id, reason);
    res.json({ success: true, data });
  }
};

export const incidentController = {
  list: (req, res) => {
    const { status } = req.validated.query;
    return list(Incident, req, res, status ? { status } : {}, 'deploymentId');
  },
  create: async (req, res) => {
    const body = req.validated.body;
    const deployment = await exists(Deployment, body.deploymentId, 'Deployment');
    if (deployment.status !== 'failed') {
      throw new AppError('Incidents can only be opened against failed deployments', 409);
    }
    await requireActiveProject(deployment.projectId);
    const incident = await Incident.create(body);
    await audit('incident.created', 'incident', incident._id, `Opened incident: ${incident.title}`);
    res.status(201).json({ success: true, data: incident });
  },
  update: async (req, res) => {
    const incident = await Incident.findById(req.validated.params.id);
    if (!incident) throw new AppError('Incident not found', 404);
    const changes = req.validated.body;
    if (changes.status === 'resolved' && !String(changes.resolution ?? incident.resolution).trim()) {
      throw new AppError('Resolution details are required before closing an incident', 400);
    }
    Object.assign(incident, changes);
    if (changes.status === 'resolved') incident.resolvedAt = new Date();
    await incident.save();
    await audit('incident.updated', 'incident', incident._id, `Incident status: ${incident.status}`);
    res.json({ success: true, data: incident });
  }
};

export const analyticsController = {
  overview: async (req, res) => {
    const [projects, releases, deployments, successful, failed, openIncidents, latest] = await Promise.all([
      Project.countDocuments({ archived: false }),
      Release.countDocuments(),
      Deployment.countDocuments(),
      Deployment.countDocuments({ status: 'successful' }),
      Deployment.countDocuments({ status: 'failed' }),
      Incident.countDocuments({ status: { $ne: 'resolved' } }),
      Deployment.find().sort({ createdAt: -1 }).limit(7).populate('projectId releaseId environmentId')
    ]);
    const completed = successful + failed;
    res.json({
      success: true,
      data: {
        projects,
        releases,
        deployments,
        successful,
        failed,
        openIncidents,
        successRate: completed ? Math.round(successful / completed * 100) : 0,
        latest
      }
    });
  }
};

export const auditController = {
  list: (req, res) => {
    const { entityType } = req.validated.query;
    return list(AuditLog, req, res, entityType ? { entityType } : {});
  }
};
