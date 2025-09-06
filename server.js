// server.js
const express = require('express');
const bodyParser = require('body-parser');
const { QueueServiceClient } = require("@azure/storage-queue");

require('dotenv').config();
const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;


const app = express();
app.use(bodyParser.json());

// Substitua pela sua connection string
const queueName = "minha-fila";

const queueServiceClient = QueueServiceClient.fromConnectionString(connectionString);
const queueClient = queueServiceClient.getQueueClient(queueName);

// Permite que o front-end local acesse (CORS local)
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  next();
});

// Enviar mensagem
app.post("/send", async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).send("Mensagem vazia");
  await queueClient.sendMessage(Buffer.from(message).toString('base64'));
  res.send("Mensagem enviada");
});

// Receber mensagens (máx 5)
app.get("/receive", async (req, res) => {
  const response = await queueClient.receiveMessages({ numberOfMessages: 10 });
  const messages = response.receivedMessageItems.map(m => ({
    id: m.messageId,
    popReceipt: m.popReceipt,
    content: Buffer.from(m.messageText, 'base64').toString('utf8')
  }));
  res.json(messages);
});

// Deletar mensagem
app.post("/delete", async (req, res) => {
  const { id, popReceipt } = req.body;
  if (!id || !popReceipt) return res.status(400).send("Faltando id ou popReceipt");
  await queueClient.deleteMessage(id, popReceipt);
  res.send("Mensagem deletada");
});

// Inicia servidor
app.listen(3000, () => console.log("Servidor rodando na porta 3000"));
