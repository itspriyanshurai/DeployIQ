import { describe,it,expect } from 'vitest';
import { calculateReadiness } from '../src/services/core.js';

describe('release readiness',()=>{
 it('returns zero when no checks passed',()=>expect(calculateReadiness({}).score).toBe(0));
 it('calculates partial readiness',()=>expect(calculateReadiness({automatedTests:true,codeReview:true}).score).toBe(40));
 it('marks a release ready only when every check passes',()=>{const r=calculateReadiness({automatedTests:true,codeReview:true,environmentVerified:true,buildValidated:true,migrationsReviewed:true});expect(r.ready).toBe(true);expect(r.score).toBe(100);});
});
