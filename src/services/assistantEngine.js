import { parseCommand } from "./commandParser";
import { executeDeviceAction } from "./deviceActions";

export async function runAssistantCommand(text) {
  const intent = parseCommand(text);

  if (intent.type === "UNKNOWN") {
    return {
      ok: false,
      intent: intent.type,
      message: "यह command अभी समझ नहीं आया। छोटे और साफ निर्देश बोलो, या बाद में LLM जोड़कर natural-language understanding बेहतर करेंगे।"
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
