import express from "express";
import cookieParser from "cookie-parser";
import { createWebSocketServer } from "./websocket";
import { startConsumer } from "./chat-message.consumer";
import chatRouter from "./routes/chat.routes";

const app = express();
app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.send({ message: "Welcome to chatting-service!" });
});

app.use("/api", chatRouter);
const port = process.env.PORT || 6006;

// connect websocket server
const server = app.listen(port, () => {
  console.log(`Listening at http://localhost:${port}/`);
});
server.on("error", console.error);

createWebSocketServer(server);
startConsumer().catch((error) => {
  console.error(error);
});