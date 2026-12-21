import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const projectSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  description: { type: String, default: '', maxlength: 500 },
  repositoryUrl: { type: String, default: '', trim: true },
  team: { type: String, default: 'Engineering' },
  archived: { type: Boolean, default: false }
}, { timestamps: true });
projectSchema.index({ name: 1 });

const readinessSchema = new Schema({
  automatedTests: { type: Boolean, default: false },
  codeReview: { type: Boolean, default: false },
  environmentVerified: { type: Boolean, default: false },
  buildValidated: { type: Boolean, default: false },
  migrationsReviewed: { type: Boolean, default: false }
}, { _id: false });

const releaseSchema = new Schema({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  version: { type: String, required: true, trim: true, maxlength: 40 },
  notes: { type: String, default: '', maxlength: 3000 },
  readiness: { type: readinessSchema, default: () => ({}) },
  createdBy: { type: String, default: 'Project team' }
}, { timestamps: true });
releaseSchema.index({ projectId: 1, version: 1 }, { unique: true });

const environmentSchema = new Schema({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  name: { type: String, enum: ['Development', 'Staging', 'Production'], required: true },
  region: { type: String, default: 'Not specified' },
  status: { type: String, enum: ['healthy', 'degraded', 'offline'], default: 'healthy' }
}, { timestamps: true });
environmentSchema.index({ projectId: 1, name: 1 }, { unique: true });

const deploymentSchema = new Schema({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  releaseId: { type: Schema.Types.ObjectId, ref: 'Release', required: true, index: true },
  environmentId: { type: Schema.Types.ObjectId, ref: 'Environment', required: true, index: true },
  status: { type: String, enum: ['pending', 'running', 'successful', 'failed', 'rolled_back'], default: 'pending', index: true },
  triggeredBy: { type: String, default: 'Engineering team' },
  commit: { type: String, default: '' },
  startedAt: Date,
  completedAt: Date,
  durationSeconds: { type: Number, default: null },
  errorMessage: { type: String, default: '' },
  healthChecks: [{ statusCode: Number, responseTimeMs: Number, result: { type: String, enum: ['healthy', 'degraded', 'failed'] }, note: String, checkedAt: { type: Date, default: Date.now } }],
  rollbackOf: { type: Schema.Types.ObjectId, ref: 'Deployment', default: null }
}, { timestamps: true });
deploymentSchema.index({ projectId: 1, environmentId: 1, createdAt: -1 });

const incidentSchema = new Schema({
  deploymentId: { type: Schema.Types.ObjectId, ref: 'Deployment', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, default: '', maxlength: 3000 },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  status: { type: String, enum: ['open', 'investigating', 'resolved'], default: 'open' },
  rootCause: { type: String, default: '' },
  resolution: { type: String, default: '' },
  assignee: { type: String, default: 'Unassigned' },
  resolvedAt: Date
}, { timestamps: true });

const auditSchema = new Schema({
  entityType: { type: String, required: true },
  entityId: { type: String, default: '' },
  action: { type: String, required: true },
  details: { type: String, default: '' },
  actor: { type: String, default: 'System' },
  metadata: { type: Schema.Types.Mixed, default: {} }
}, { timestamps: true });
auditSchema.index({ createdAt: -1 });

export const Project = mongoose.models.Project || model('Project', projectSchema);
export const Release = mongoose.models.Release || model('Release', releaseSchema);
export const Environment = mongoose.models.Environment || model('Environment', environmentSchema);
export const Deployment = mongoose.models.Deployment || model('Deployment', deploymentSchema);
export const Incident = mongoose.models.Incident || model('Incident', incidentSchema);
export const AuditLog = mongoose.models.AuditLog || model('AuditLog', auditSchema);
