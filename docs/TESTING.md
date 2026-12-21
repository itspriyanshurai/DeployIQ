# Testing and Verification Checklist

- [ ] API health returns HTTP 200 and database state.
- [ ] Create project and verify persisted MongoDB document.
- [ ] Create release and confirm project reference.
- [ ] Readiness score is correct for 0, partial and all checks passed.
- [ ] Deployment is rejected when readiness is below 100%.
- [ ] Pending deployment can start; running deployment can succeed or fail.
- [ ] Invalid deployment status transition is rejected.
- [ ] Failed deployment can be rolled back only when a previous successful deployment exists in the same environment.
- [ ] Incident can be created and updated.
- [ ] Incident cannot be closed without resolution details.
- [ ] Invalid ObjectId and missing resources return clear errors.
- [ ] Search, filters and pagination work.
- [ ] Dashboard figures reflect database records.
- [ ] No credentials are present in tracked files.

Run automated tests using `npm test`. For manual API checks, import the Postman collection.
