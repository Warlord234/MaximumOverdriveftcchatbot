import "./load-env.js";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { runBytezChat } from "./bytez-api.js";
import { FTC_SYSTEM_PROMPT, extractText } from "./ftc-core.js";

const MODEL_ID = process.env.BYTEZ_MODEL?.trim() || "deepseek-ai/DeepSeek-V3";

function getApiKey() {
  const fromEnv = process.env.BYTEZ_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  const arg = process.argv[2]?.trim();
  if (arg) return arg;
  console.error(
    "Missing API key. Set BYTEZ_API_KEY or run: node chat.js <your-bytez-key>"
  );
  process.exit(1);
}

async function main() {
  const apiKey = getApiKey();

  const messages = [{ role: "system", content: FTC_SYSTEM_PROMPT }];

  const rl = readline.createInterface({ input, output });
  console.log(
    `FTC assistant (${MODEL_ID} via bytez.js). Commands: /quit, /clear\n`
  );

  try {
    while (true) {
      const line = (await rl.question("You: ")).trim();
      if (!line) continue;
      if (line === "/quit" || line === "/exit") break;
      if (line === "/clear") {
        messages.length = 0;
        messages.push({ role: "system", content: FTC_SYSTEM_PROMPT });
        console.log("(Conversation cleared.)\n");
        continue;
      }

      messages.push({ role: "user", content: line });

      process.stdout.write("FTC bot: ");
      const { error, output: out } = await runBytezChat({
        apiKey,
        modelId: MODEL_ID,
        messages,
        params: { temperature: 0.4 },
      });

      if (error) {
        messages.pop();
        console.log(`\n[Error] ${error}\n`);
        continue;
      }

      const reply = extractText(out).trim() || "(empty response)";
      console.log(reply + "\n");
      messages.push({ role: "assistant", content: reply });
    }
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
