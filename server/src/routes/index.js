import { Router } from 'express';
import { asyncHandler } from '../utils/http.js';
import { validate } from '../middleware/validate.js';
import {
  projectCreate, projectList, projectUpdate, projectIdParams,
  releaseCreate, releaseUpdate, releaseIdParams, releaseList,
  environmentCreate, environmentUpdate, environmentIdParams, environmentList,
  deploymentCreate, deploymentTransition, healthCheckCreate, deploymentRollback, deploymentIdParams, deploymentList,
  incidentCreate, incidentUpdate, incidentIdParams, incidentList, auditList
} from '../validators/schemas.js';
import {
  projectController as p, releaseController as r, environmentController as e,
  deploymentController as d, incidentController as i, analyticsController as a,
  auditController as l
} from '../controllers/controllers.js';

const router = Router();

router.get('/health', asyncHandler(async (req, res) => {
  const mongoose = (await import('mongoose')).default;
  res.json({
    success: true,
    data: {
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString()
    }
  });
}));

router.get('/projects', validate(projectList), asyncHandler(p.list));
router.post('/projects', validate(projectCreate), asyncHandler(p.create));
router.get('/projects/:id', validate(projectIdParams), asyncHandler(p.get));
router.patch('/projects/:id', validate(projectUpdate), asyncHandler(p.update));
router.delete('/projects/:id', validate(projectIdParams), asyncHandler(p.remove));

router.get('/releases', validate(releaseList), asyncHandler(r.list));
router.post('/releases', validate(releaseCreate), asyncHandler(r.create));
router.get('/releases/:id', validate(releaseIdParams), asyncHandler(r.get));
router.patch('/releases/:id', validate(releaseUpdate), asyncHandler(r.update));
router.delete('/releases/:id', validate(releaseIdParams), asyncHandler(r.remove));
router.get('/releases/:id/readiness', validate(releaseIdParams), asyncHandler(r.readiness));

router.get('/environments', validate(environmentList), asyncHandler(e.list));
router.post('/environments', validate(environmentCreate), asyncHandler(e.create));
router.patch('/environments/:id', validate(environmentUpdate), asyncHandler(e.update));

router.get('/deployments', validate(deploymentList), asyncHandler(d.list));
router.post('/deployments', validate(deploymentCreate), asyncHandler(d.create));
router.get('/deployments/:id', validate(deploymentIdParams), asyncHandler(d.get));
router.patch('/deployments/:id/status', validate(deploymentTransition), asyncHandler(d.transition));
router.post('/deployments/:id/health-checks', validate(healthCheckCreate), asyncHandler(d.health));
router.post('/deployments/:id/rollback', validate(deploymentRollback), asyncHandler(d.rollback));

router.get('/incidents', validate(incidentList), asyncHandler(i.list));
router.post('/incidents', validate(incidentCreate), asyncHandler(i.create));
router.patch('/incidents/:id', validate(incidentUpdate), asyncHandler(i.update));

router.get('/analytics/overview', asyncHandler(a.overview));
router.get('/audit-logs', validate(auditList), asyncHandler(l.list));

export default router;
