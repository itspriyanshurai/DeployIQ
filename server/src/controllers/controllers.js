import mongoose from 'mongoose';
import { Project, Release, Environment, Deployment, Incident, AuditLog } from '../models/index.js';
import { AppError, sendList } from '../utils/http.js';
import { audit, calculateReadiness, createDeployment, transitionDeployment, rollbackDeployment } from '../services/core.js';
const exists = async (Model,id,label) => { const doc=await Model.findById(id); if(!doc) throw new AppError(`${label} not found`,404); return doc; };
const paging = req => ({ page: Math.max(1,Number(req.query.page)||1), limit: Math.min(100,Math.max(1,Number(req.query.limit)||20)) });
async function list(Model,req,res,filter={},populate='') { const {page,limit}=paging(req); let q=Model.find(filter).sort({createdAt:-1}).skip((page-1)*limit).limit(limit); if(populate) q=q.populate(populate); const [data,total]=await Promise.all([q,Model.countDocuments(filter)]); sendList(res,data,total,page,limit); }
export const projectController={
 list:(req,res)=>list(Project,req,res,{archived:false}),
 create:async(req,res)=>{const d=await Project.create(req.body); await audit('project.created','project',d._id,`Created project ${d.name}`); res.status(201).json({success:true,data:d});},
 get:async(req,res)=>res.json({success:true,data:await exists(Project,req.params.id,'Project')}),
 update:async(req,res)=>{const d=await Project.findByIdAndUpdate(req.params.id,req.body,{new:true,runValidators:true}); if(!d)throw new AppError('Project not found',404); await audit('project.updated','project',d._id,`Updated project ${d.name}`);res.json({success:true,data:d});},
 remove:async(req,res)=>{const d=await exists(Project,req.params.id,'Project'); d.archived=true;await d.save();await audit('project.archived','project',d._id,`Archived project ${d.name}`);res.json({success:true,message:'Project archived'});}
};
export const releaseController={
 list:(req,res)=>list(Release,req,res,req.query.projectId?{projectId:req.query.projectId}: {},'projectId'),
 create:async(req,res)=>{await exists(Project,req.body.projectId,'Project');const d=await Release.create(req.body);await audit('release.created','release',d._id,`Created release ${d.version}`);res.status(201).json({success:true,data:d});},
 get:async(req,res)=>res.json({success:true,data:await exists(Release,req.params.id,'Release')}),
 update:async(req,res)=>{const d=await Release.findByIdAndUpdate(req.params.id,req.body,{new:true,runValidators:true});if(!d)throw new AppError('Release not found',404);await audit('release.updated','release',d._id,`Updated release ${d.version}`);res.json({success:true,data:d});},
 remove:async(req,res)=>{const d=await exists(Release,req.params.id,'Release');if(await Deployment.exists({releaseId:d._id}))throw new AppError('Release has deployment history and cannot be deleted',409);await d.deleteOne();res.json({success:true,message:'Release deleted'});},
 readiness:async(req,res)=>{const d=await exists(Release,req.params.id,'Release');res.json({success:true,data:calculateReadiness(d.readiness)});}
};
export const environmentController={
 list:(req,res)=>list(Environment,req,res,req.query.projectId?{projectId:req.query.projectId}: {},'projectId'),
 create:async(req,res)=>{await exists(Project,req.body.projectId,'Project');const d=await Environment.create(req.body);await audit('environment.created','environment',d._id,`Created ${d.name} environment`);res.status(201).json({success:true,data:d});},
 update:async(req,res)=>{const d=await Environment.findByIdAndUpdate(req.params.id,req.body,{new:true,runValidators:true});if(!d)throw new AppError('Environment not found',404);await audit('environment.updated','environment',d._id,`Updated ${d.name} environment`);res.json({success:true,data:d});}
};
export const deploymentController={
 list:async(req,res)=>{const f={};for(const k of ['projectId','environmentId','status'])if(req.query[k])f[k]=req.query[k];if(req.query.search){const ids=await Release.find({version:new RegExp(req.query.search,'i')}).distinct('_id');f.releaseId={$in:ids};}return list(Deployment,req,res,f,[{path:'projectId',select:'name'},{path:'releaseId',select:'version'},{path:'environmentId',select:'name'}]);},
 create:async(req,res)=>{const d=await createDeployment(req.body);res.status(201).json({success:true,data:d});},
 get:async(req,res)=>{const d=await Deployment.findById(req.params.id).populate('projectId releaseId environmentId');if(!d)throw new AppError('Deployment not found',404);res.json({success:true,data:d});},
 transition:async(req,res)=>res.json({success:true,data:await transitionDeployment(req.params.id,req.body.status,req.body.errorMessage||'')}),
 health:async(req,res)=>{const d=await exists(Deployment,req.params.id,'Deployment');if(d.status!=='successful')throw new AppError('Health checks can only be recorded for successful deployments',409);const h={statusCode:req.body.statusCode,responseTimeMs:req.body.responseTimeMs,result:req.body.result,note:req.body.note||'',checkedAt:new Date()};d.healthChecks.push(h);await d.save();await audit('deployment.health_check','deployment',d._id,`Health check: ${h.result}`,h);res.status(201).json({success:true,data:h});},
 rollback:async(req,res)=>res.json({success:true,data:await rollbackDeployment(req.params.id,req.body.reason||'')})
};
export const incidentController={
 list:(req,res)=>list(Incident,req,res,req.query.status?{status:req.query.status}: {},'deploymentId'),
 create:async(req,res)=>{const d=await exists(Deployment,req.body.deploymentId,'Deployment');if(d.status!=='failed')throw new AppError('Incidents can only be opened against failed deployments',409);const i=await Incident.create(req.body);await audit('incident.created','incident',i._id,`Opened incident: ${i.title}`);res.status(201).json({success:true,data:i});},
 update:async(req,res)=>{const i=await Incident.findById(req.params.id);if(!i)throw new AppError('Incident not found',404);Object.assign(i,req.body);if(req.body.status==='resolved'){if(!String(req.body.resolution||i.resolution).trim())throw new AppError('Resolution details are required before closing an incident',400);i.resolvedAt=new Date();}await i.save();await audit('incident.updated','incident',i._id,`Incident status: ${i.status}`);res.json({success:true,data:i});}
};
export const analyticsController={overview:async(req,res)=>{const [projects,releases,deployments,successful,failed,openIncidents,latest]=await Promise.all([Project.countDocuments({archived:false}),Release.countDocuments(),Deployment.countDocuments(),Deployment.countDocuments({status:'successful'}),Deployment.countDocuments({status:'failed'}),Incident.countDocuments({status:{$ne:'resolved'}}),Deployment.find().sort({createdAt:-1}).limit(7).populate('projectId releaseId environmentId')]);const completed=successful+failed;res.json({success:true,data:{projects,releases,deployments,successful,failed,openIncidents,successRate:completed?Math.round(successful/completed*100):0,latest}});}};
export const auditController={list:(req,res)=>list(AuditLog,req,res,req.query.entityType?{entityType:req.query.entityType}: {})};
