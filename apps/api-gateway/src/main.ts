import express from 'express';
import cors from 'cors';
import proxy from 'express-http-proxy';
import morgan from 'morgan';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import initializeSiteConfig from './libs/initializeSiteConfig';

const app = express();

app.use(
  cors({
    origin: [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
    ],
    credentials: true,
  }),
);

app.use(morgan('dev'));
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));
app.use(cookieParser());

app.set('trust proxy', 1);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: (req: any) => (req.user ? 1000 : 100),
  message: {
    error: 'Too many requests, please try again later!',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: any) =>
    req.user?.id ? `user:${req.user.id}` : ipKeyGenerator(req.ip ?? ''),
});

app.use(limiter);

app.get('/gateway-health', (req, res) => {
  res.send({
    message: 'Welcome to api-gateway!',
  });
});

app.use(
  '/api/chatting',
  proxy('http://localhost:6006', {
    proxyReqPathResolver: (req) => `/api${req.url}`,
  }),
);
app.use('/api/seller', proxy('http://localhost:6005'));
app.use('/api/admin', proxy('http://localhost:6004'));
app.use(
  '/api/order',
  proxy('http://localhost:6003', {
    proxyReqPathResolver: (req) => `/api${req.url}`,
  }),
);
app.use(
  '/api/products',
  proxy('http://localhost:6002', {
    proxyReqPathResolver: (req) => `/api/products${req.url}`,
  }),
);

app.use(
  '/api',
  proxy('http://localhost:6001', {
    proxyReqPathResolver: (req) => `/api${req.url}`,
  }),
);

const port = process.env.PORT || 8080;

const server = app.listen(port, async () => {
  console.log(`Listening at http://localhost:${port}/api`);

  try {
    await initializeSiteConfig();
    console.log('Site config initialized successfully!');
  } catch (error) {
    console.error('Failed to initialize site config:', error);
  }
});

server.on('error', (error) => {
  console.error('API Gateway error:', error);
});