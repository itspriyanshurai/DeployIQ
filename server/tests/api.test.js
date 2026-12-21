import { describe,it,expect,beforeAll,afterAll } from 'vitest';
import mongoose from 'mongoose'; import request from 'supertest'; import app from '../src/app.js'; import { connectDatabase } from '../src/config/database.js';
const uri=process.env.TEST_MONGODB_URI;
describe('API integration',()=>{
 if(!uri){it.skip('requires TEST_MONGODB_URI to run database integration tests',()=>{});return;}
 beforeAll(async()=>{process.env.NODE_ENV='test';await connectDatabase(uri);});
 afterAll(async()=>{await mongoose.connection.dropDatabase();await mongoose.disconnect();});
 it('returns API health',async()=>{const res=await request(app).get('/api/health');expect(res.status).toBe(200);expect(res.body.success).toBe(true);});
 it('validates project creation',async()=>{const res=await request(app).post('/api/projects').send({name:'x'});expect(res.status).toBe(400);});
});
