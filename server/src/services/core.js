import { Project, Release, Environment, Deployment, Incident, AuditLog } from '../models/index.js';
import { AppError } from '../utils/http.js';

export const readinessKeys = ['automatedTests','codeReview','environmentVerified','buildValidated','migrationsReviewed'];
export function calculateReadiness(readiness = {}) {
  const checks = readinessKeys.map(key => ({ key, passed: Boolean(readiness[key]) }));
  const passed = checks.filter(c => c.passed).length;
  return { score: Math.round(passed / checks.length * 100), passed, total: checks.length, ready: passed === checks.length, checks };
}
export async function audit(action, entityType, entityId, details, metadata = {}) {
  await AuditLog.create({ action, entityType, entityId: String(entityId || ''), details, metadata });
}
export async function requireActiveProject(id) {
  const project = await Project.findById(id);
  if (!project) throw new AppError('Project not found', 404);
  if (project.archived) throw new AppError('Archived projects cannot receive new records', 409);
  return project;
}
export async function createDeployment(input) {
  const [project, release, environment] = await Promise.all([
    requireActiveProject(input.projectId), Release.findById(input.releaseId), Environment.findById(input.environmentId)
  ]);
  if (!project || !release || !environment) throw new AppError('Project, release or environment was not found', 404);
  if (String(release.projectId) !== String(project._id) || String(environment.projectId) !== String(project._id)) throw new AppError('Release and environment must belong to the selected project', 400);
  const readiness = calculateReadiness(release.readiness);
  if (!readiness.ready) throw new AppError('Deployment blocked: release readiness must be 100%', 409, { readiness });
  const deployment = await Deployment.create({ ...input, status: 'pending' });
  await audit('deployment.created','deployment',deployment._id,`Deployment queued for ${environment.name}`,{status:'pending'});
  return deployment;
}
const transitions = { pending: ['running'], running: ['successful','failed'] };
export async function transitionDeployment(id, status, errorMessage = '') {
  const deployment = await Deployment.findById(id);
  if (!deployment) throw new AppError('Deployment not found',404);
  if (!(transitions[deployment.status] || []).includes(status)) throw new AppError(`Invalid deployment transition: ${deployment.status} → ${status}`,409);
  const now = new Date(); deployment.status = status;
  if (status === 'running') deployment.startedAt = now;
  if (['successful','failed'].includes(status)) {
    deployment.completedAt = now;
    deployment.durationSeconds = deployment.startedAt ? Math.max(0, Math.round((now - deployment.startedAt)/1000)) : 0;
  }
  if (status === 'failed') deployment.errorMessage = errorMessage || 'Deployment failed during simulated execution';
  await deployment.save();
  await audit(`deployment.${status}`,'deployment',deployment._id,`Deployment status changed to ${status}`,{status});
  return deployment;
}
export async function rollbackDeployment(id, reason = '') {
  const failed = await Deployment.findById(id);
  if (!failed) throw new AppError('Deployment not found',404);
  if (failed.status !== 'failed') throw new AppError('Only failed deployments can be rolled back',409);
  await requireActiveProject(failed.projectId);
  const previous = await Deployment.findOne({ projectId: failed.projectId, environmentId: failed.environmentId, status: 'successful', _id: { $ne: failed._id } }).sort({ completedAt: -1, createdAt: -1 });
  if (!previous) throw new AppError('No previous successful deployment exists for this environment',409);
  failed.status = 'rolled_back'; await failed.save();
  const record = await Deployment.create({ projectId: failed.projectId, releaseId: previous.releaseId, environmentId: failed.environmentId, status: 'successful', triggeredBy: 'Rollback operation', rollbackOf: failed._id, startedAt: new Date(), completedAt: new Date(), durationSeconds: 0, errorMessage: reason ? `Rollback reason: ${reason}` : '' });
  await audit('deployment.rollback','deployment',failed._id,`Rolled back to deployment ${previous._id}`,{restoredDeploymentId:String(record._id),reason});
  return { failedDeployment: failed, restoredDeployment: record, previousDeployment: previous };
}
