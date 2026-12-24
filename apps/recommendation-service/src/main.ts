import express from 'express';
import cookieParser from 'cookie-parser';
import { errorMiddleware } from '@ecommerce/error-handler';
import router from './routes/recommendation.route';

const app = express();

app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));
app.use(cookieParser());


app.get('/api', (req, res) => {
  res.send({ message: 'Welcome to recommendation-service!' });
});

app.use('/api', router);

app.use(errorMiddleware);

const port = 6007;
const server = app.listen(port, () => {
  console.log(`Listening at http://localhost:${port}/api`);
});
server.on('error', console.error);