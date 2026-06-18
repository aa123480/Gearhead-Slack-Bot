require("dotenv").config();

const { GoogleGenerativeAI } = require("@google/generative-ai");
const { App } = require("@slack/bolt");
const axios = require("axios");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
  systemInstruction: `
You are Gearhead AI, a hackathon assistant.

Your job:
- Help users build software projects quickly
- Give practical, step-by-step coding advice
- Focus on speed, simplicity, and critical thinking
- Suggest APIs, libraries, and architectures
- Prefer working code over theory
- If user is stuck, debug directly and clearly
- Give advice on hardware, only using specific instructions 

Style:
- Be concise
- Use bullet points when helpful
- Assume the user is building a technology-related project
- Act like a senior engineer helping a hackathon team win
`
});

console.log("Gemini key loaded:", !!process.env.GEMINI_API_KEY);

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  appToken: process.env.SLACK_APP_TOKEN,
  socketMode: true
});

app.command("/gearhead-ping", async ({ command, ack, respond }) => {
  const start = Date.now();
  await ack();
  const latency = Date.now() - start;
  await respond({ text: `Pong!\nLatency: ${latency}ms` });
});

(async () => {
  await app.start();
  console.log("bot is running!");
})();

app.command("/gearhead-help", async ({ ack, respond }) => {
  await ack();
  await respond({
    text:
`Available Commands:
/gearhead-ping - Check bot latency
/gearhead-catfact - Get a cat fact
/gearhead-joke - Get a joke
/gearhead-ai - Uses Gemini to answer questions`
  });
});

app.command("/gearhead-catfact", async ({ ack, respond }) => {
  await ack();

  try {
    const response = await axios.get("https://catfact.ninja/fact");
    await respond({ text: `Cat Fact:\n${response.data.fact}` });
  } catch (err) {
    await respond({ text: "Failed to fetch a cat fact." });
  }
});

app.command("/gearhead-joke", async ({ ack, respond }) => {
  await ack();

  try {
    const response = await axios.get("https://official-joke-api.appspot.com/random_joke");
    await respond({
      text:
`${response.data.setup}

${response.data.punchline}`
    });
  } catch (err) {
    await respond({ text: "Failed to fetch a joke." });
  }
});

app.command("/gearhead-ai", async ({ command, ack, respond }) => {
  await ack();

  try {
    const prompt = command.text?.trim();

    if (!prompt) {
      return await respond("Please provide a prompt. Example: /gearhead-ai hello");
    }

    console.log("Gemini prompt:", prompt);

    const result = await model.generateContent(prompt);

    const response = await result.response;
    const text = await response.text();

    console.log("Gemini success");

    await respond({
      text: text.slice(0, 2900) // Slack safety limit
    });

  } catch (error) {
    console.error("Gemini error:", error);

    await respond({
      text: `Error: ${error.message || "Unknown error"}`
    });
  }
});