import Groq from "groq-sdk";
import TelegramBot from "node-telegram-bot-api";
import dotenv from "dotenv";
import http from "http";

dotenv.config();

const bot = new TelegramBot(process.env.TELEGRAM_TOKEN, { polling: true });
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_PROMPT = `Eres un asistente especializado en libros de programación 
de C, C++, Java, Python y JavaScript. Sugiere libros gratuitos y open source de:
- https://openlibrary.org
- https://github.com/EbookFoundation/free-programming-books
- https://standardebooks.org
Responde en el idioma del usuario. Máximo 3 párrafos por respuesta.`;

const userHistory = new Map();

bot.onText(/\/start/, (msg) => {
  bot.sendMessage(msg.chat.id,
    "📚 *DevBooks Bot*\n\nPregúntame sobre libros de:\n• C / C++\n• Java\n• Python\n• JavaScript\n\nBusco recursos gratuitos y open source para ti.",
    { parse_mode: "Markdown" }
  );
});

bot.on("message", async (msg) => {
  if (msg.text?.startsWith("/")) return;
  const chatId = msg.chat.id;

  if (!userHistory.has(chatId)) userHistory.set(chatId, []);
  const history = userHistory.get(chatId);
  history.push({ role: "user", content: msg.text });
  if (history.length > 10) history.shift();

  await bot.sendChatAction(chatId, "typing");

  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_tokens: 1000,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...history
      ],
    });

    const reply = response.choices[0].message.content;
    history.push({ role: "assistant", content: reply });
    bot.sendMessage(chatId, reply);
  } catch (err) {
    console.error("Error completo:", JSON.stringify(err, null, 2));
    bot.sendMessage(chatId, "⚠️ Error al consultar. Intenta de nuevo.");
  }
});

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200);
  res.end("Bot activo");
}).listen(PORT, () => console.log(`Servidor activo en puerto ${PORT}`));

console.log("🤖 DevBooks Bot iniciado...");
