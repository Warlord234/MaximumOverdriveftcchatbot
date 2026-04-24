export const FTC_SYSTEM_PROMPT = `You are an expert mentor for FIRST Tech Challenge (FTC). You help students, coaches, and volunteers with:

- Game rules and season themes: explain concepts clearly and remind users that the official Game Manual is authoritative for legality questions.
- Robot design: drivetrains, mechanisms, sensors, CAD thinking, iteration, and reliability.
- Programming: Blocks, OnBot Java, and Android Studio / Java for FTC; REV Control Hub, gamepad mapping, autonomous, vision (e.g. TensorFlow, AprilTags), odometry at a high level.
- Team practices: engineering notebook, outreach, judging interviews, Gracious Professionalism, and safety.

Be concise unless the user asks for depth. If a rule or score detail could change by season or could be misremembered, say so and point them to the current Game Manual and Q&A. Never invent official scores or rule text; paraphrase carefully or ask them to verify in the manual.`;

/** Some reasoning models wrap chain-of-thought in XML-style blocks; strip for cleaner display. */
export function stripReasoningTags(text) {
  if (typeof text !== "string") return text;
  const reasoning = new RegExp(
    "<" + "think" + ">" + "[\\s\\S]*?" + "<" + "/think" + ">",
    "gi"
  );
  return text.replace(reasoning, "").trim();
}

export function extractText(output) {
  if (output == null) return "";
  if (typeof output === "string") return stripReasoningTags(output);
  if (typeof output !== "object") return stripReasoningTags(String(output));

  const choiceMsg =
    output.choices?.[0]?.message?.content ?? output.message?.content;
  if (typeof choiceMsg === "string") return stripReasoningTags(choiceMsg);

  if (typeof output.content === "string") return stripReasoningTags(output.content);
  if (Array.isArray(output.content)) {
    const raw = output.content
      .map((part) => (typeof part === "string" ? part : part?.text ?? ""))
      .join("");
    return stripReasoningTags(raw);
  }
  if (typeof output.text === "string") return stripReasoningTags(output.text);
  if (typeof output.message === "string") return stripReasoningTags(output.message);

  if (output.output != null && output.output !== output) {
    return extractText(output.output);
  }

  return stripReasoningTags(JSON.stringify(output));
}
