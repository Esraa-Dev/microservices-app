import express from 'express';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import cors from 'cors';

import { errorMiddleware } from '@ecommerce/error-handler';
import { kafka } from '@ecommerce/utils';
import authRouter from './routes/auth.router';

const app = express();

const swaggerDocument = require('./swagger-output.json');

const kafkaProducer = kafka.producer();
let isProducerConnected = false;
let producerConnectPromise: Promise<void> | null = null;

async function ensureProducerConnected() {
  if (isProducerConnected) return;

  if (!producerConnectPromise) {
    producerConnectPromise = kafkaProducer
      .connect()
      .then(() => {
        isProducerConnected = true;
      })
      .finally(() => {
        producerConnectPromise = null;
      });
  }

  await producerConnectPromise;
}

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

app.use(express.json());
app.use(cookieParser());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get('/docs-json', (req, res) => {
  res.json(swaggerDocument);
});

app.post('/api/events/track', async (req, res, next) => {
  try {
    const eventData = req.body;

    if (!eventData?.userId || !eventData?.action) {
      return res.status(400).json({
        ok: false,
        message: 'userId and action are required',
      });
    }

    await ensureProducerConnected();

    await kafkaProducer.send({
      topic: 'user-events',
      messages: [
        {
          key: String(eventData.userId),
          value: JSON.stringify(eventData),
        },
      ],
    });

    return res.status(202).json({ ok: true });
  } catch (error) {
    isProducerConnected = false;
    next(error);
  }
});

app.use('/api', authRouter);

app.get('/', (req, res) => {
  res.json({ message: 'Hello, API!' });
});

app.use(errorMiddleware);

const port = process.env.PORT || 6001;

const server = app.listen(port, () => {
  console.log(`Auth service is running at http://localhost:${port}`);
  console.log(`Swagger Docs: http://localhost:${port}/api-docs`);
});

server.on('error', console.error);