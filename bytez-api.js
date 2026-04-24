import Bytez from "bytez.js";

/**
 * Chat via official bytez.js SDK (`model.run(messages, params)`).
 */
export async function runBytezChat({ apiKey, modelId, messages, params = {} }) {
  try {
    const sdk = new Bytez(apiKey);
    const model = sdk.model(modelId);
    const { error, output } = await model.run(messages, params);
    if (error != null && error !== "") {
      return {
        error: typeof error === "string" ? error : JSON.stringify(error),
        output: output ?? null,
      };
    }
    return { error: null, output };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : String(e),
      output: null,
    };
  }
}
