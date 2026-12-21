import express from 'express'; import cors from 'cors'; import helmet from 'helmet'; import morgan from 'morgan'; import rateLimit from 'express-rate-limit';
import routes from './routes/index.js'; import { notFound,errorHandler } from './middleware/errors.js';
const app=express();
app.use(helmet());app.use(cors({origin:process.env.CLIENT_URL?.split(',')||'http://localhost:5173'}));app.use(express.json({limit:'1mb'}));app.use(morgan(process.env.NODE_ENV==='production'?'combined':'dev'));
app.use('/api',rateLimit({windowMs:15*60*1000,limit:300,standardHeaders:true,legacyHeaders:false}));app.use('/api',routes);app.use(notFound);app.use(errorHandler);
export default app;
