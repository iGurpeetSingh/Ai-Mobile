import { parseCommand } from "./commandParser";
import { executeDeviceAction } from "./deviceActions";
import { askRemoteAssistant } from "./remoteAssistant";

export async function runAssistantCommand(text) {
  const intent = parseCommand(text);

  if (intent.type === "UNKNOWN") {
    try {
      const remote = await askRemoteAssistant(text);
      return {
        ok: true,
        intent: "AI_RESPONSE",
        message: remote.answer,
        model: remote.model
      };
    } catch (error) {
      return {
        ok: false,
        intent: "AI_UNAVAILABLE",
        message: error?.message || "AI अभी उपलब्ध नहीं है। तुम्हारे local phone commands फिर भी काम करते रहेंगे।"
      };
    }
  }

  if (intent.type === "NEED_TIMER_DURATION") {
    return {
      ok: false,
      intent: intent.type,
      message: "कितने समय का timer लगाना है? उदाहरण: 10 मिनट का timer लगाओ।"
    };
  }

  if (intent.type === "NEED_TIME") {
    return {
      ok: false,
      intent: intent.type,
      message: "कितने बजे का alarm लगाना है? उदाहरण: सुबह 7 बजे alarm लगाओ।"
    };
  }

  try {
    const result = await executeDeviceAction(intent);
    return { ok: true, intent: intent.type, message: result.message };
  } catch (error) {
    return {
      ok: false,
      intent: intent.type,
      message: error?.message || "Action पूरा नहीं हो पाया। Phone permissions और app availability जाँचो।"
    };
  }
}
