import 'dotenv/config'; import mongoose from 'mongoose'; import { connectDatabase } from './config/database.js';
import { Project,Release,Environment,Deployment,Incident,AuditLog } from './models/index.js';
await connectDatabase();
await Promise.all([Project,Release,Environment,Deployment,Incident,AuditLog].map(M=>M.deleteMany({})));
const projects=await Project.insertMany([
 {name:'CloudDeploy API',description:'Cloud-native deployment automation service.',repositoryUrl:'https://github.com/example/clouddeploy-api',team:'Platform Engineering'},
 {name:'Commerce Gateway',description:'API gateway and checkout services.',repositoryUrl:'https://github.com/example/commerce-gateway',team:'Core Services'},
 {name:'Developer Portal',description:'Internal tools and developer experience portal.',repositoryUrl:'https://github.com/example/developer-portal',team:'Developer Experience'}
]);
const envs=[];for(const p of projects)for(const [name,region] of [['Development','ap-south-1'],['Staging','ap-south-1'],['Production','ap-south-1']])envs.push({projectId:p._id,name,region,status:'healthy'});const environments=await Environment.insertMany(envs);
const releases=[];for(let n=0;n<projects.length;n++){for(let v=1;v<=2;v++)releases.push({projectId:projects[n]._id,version:`v1.${v}.0`,notes:`Release ${v} includes stability and performance improvements.`,readiness:{automatedTests:true,codeReview:true,environmentVerified:true,buildValidated:true,migrationsReviewed:true}});}
const savedReleases=await Release.insertMany(releases);const deployments=[];
for(let i=0;i<savedReleases.length;i++){const env=environments.find(e=>String(e.projectId)===String(savedReleases[i].projectId)&&e.name==='Staging');deployments.push({projectId:savedReleases[i].projectId,releaseId:savedReleases[i]._id,environmentId:env._id,status:i===3?'failed':'successful',triggeredBy:['Priyanshu Rai','Platform Bot','Engineering Team'][i%3],commit:['a91fc20','c2b7e11','9f83d40'][i%3],startedAt:new Date(Date.now()-(i+2)*3600000),completedAt:new Date(Date.now()-(i+1)*3600000),durationSeconds:75+i*23,errorMessage:i===3?'Simulated health validation failed':''});}
const savedDeployments=await Deployment.insertMany(deployments);
await Incident.create({deploymentId:savedDeployments[3]._id,title:'Health validation failed after release',description:'The simulated deployment health validation returned an unhealthy result.',severity:'high',status:'investigating',assignee:'Platform Engineering'});
await AuditLog.insertMany(savedDeployments.map(d=>({entityType:'deployment',entityId:String(d._id),action:`deployment.${d.status}`,details:`Seeded ${d.status} deployment`,actor:'Demo seed'})));
console.log(`Seeded ${projects.length} projects, ${savedReleases.length} releases and ${savedDeployments.length} deployments.`);await mongoose.disconnect();
