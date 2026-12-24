import express from 'express';
import cors from "cors";
import { errorMiddleware } from "@ecommerce/error-handler";
import cookieParser from "cookie-parser";
import router from './routes/admin.routes';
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

app.use(cookieParser());
app.use(express.json());
app.get('/api', (req, res) => {
  res.send({ message: 'Welcome to admin-service!' });
});

app.use('/api', router);
app.use(errorMiddleware);


const port = process.env.PORT || 6005;
const server = app.listen(port, () => {
  console.log(`Listening at http://localhost:${port}/api`);
});
server.on('error', console.error);
