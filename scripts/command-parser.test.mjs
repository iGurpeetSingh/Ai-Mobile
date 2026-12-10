import test from "node:test";
import assert from "node:assert/strict";
import { parseCommand } from "../src/services/commandParser.js";

test("Hindi alarm phrase with spoken number is parsed", () => {
  const result = parseCommand("कल सुबह सात बजे मुझे उठा देना");
  assert.equal(result.type, "SET_ALARM");
  assert.equal(result.payload.hour, 7);
  assert.equal(result.payload.minute, 0);
  assert.equal(result.payload.dayHint, "tomorrow");
});

test("24-hour alarm time is parsed", () => {
  const result = parseCommand("Set alarm for 19:30");
  assert.equal(result.type, "SET_ALARM");
  assert.equal(result.payload.hour, 19);
  assert.equal(result.payload.minute, 30);
});

test("Hindi contact call is parsed", () => {
  const result = parseCommand("राहुल को कॉल करो");
  assert.equal(result.type, "CALL_CONTACT");
  assert.equal(result.payload.contactName, "राहुल");
});

test("Hindi WhatsApp draft is parsed", () => {
  const result = parseCommand("राहुल को WhatsApp पर मैसेज भेजो कि मैं घर आ रहा हूं");
  assert.equal(result.type, "SEND_WHATSAPP");
  assert.equal(result.payload.contactName, "राहुल");
  assert.equal(result.payload.body, "मैं घर आ रहा हूं");
});

test("English SMS draft is parsed", () => {
  const result = parseCommand("Send SMS to Rahul saying hello");
  assert.equal(result.type, "SEND_SMS");
  assert.equal(result.payload.contactName, "rahul");
  assert.equal(result.payload.body, "hello");
});

test("Wi-Fi settings command is parsed", () => {
  assert.equal(parseCommand("Wi-Fi settings खोलो").type, "OPEN_WIFI_SETTINGS");
});

test("supported app launch command is parsed", () => {
  const result = parseCommand("YouTube खोलो");
  assert.equal(result.type, "OPEN_APP");
  assert.equal(result.payload.appName, "YouTube");
});

test("unknown commands fail safely", () => {
  assert.equal(parseCommand("मौसम बताओ").type, "UNKNOWN");
});


test("Hindi digit alarm time is parsed", () => {
  const result = parseCommand("सुबह ७ बजे अलार्म लगाओ");
  assert.equal(result.type, "SET_ALARM");
  assert.equal(result.payload.hour, 7);
  assert.equal(result.payload.minute, 0);
});

test("English timer duration is parsed", () => {
  const result = parseCommand("Set a timer for 30 seconds");
  assert.equal(result.type, "SET_TIMER");
  assert.equal(result.payload.seconds, 30);
});

test("Hindi timer duration is parsed", () => {
  const result = parseCommand("दस मिनट का timer लगाओ");
  assert.equal(result.type, "SET_TIMER");
  assert.equal(result.payload.seconds, 600);
});

test("Hindi numeric timer duration is parsed", () => {
  const result = parseCommand("१० मिनट का टाइमर लगाओ");
  assert.equal(result.type, "SET_TIMER");
  assert.equal(result.payload.seconds, 600);
});

test("timer without a duration asks for clarification", () => {
  assert.equal(parseCommand("timer लगाओ").type, "NEED_TIMER_DURATION");
});

test("duration phrase without the word timer is parsed", () => {
  const result = parseCommand("30 minutes");
  assert.equal(result.type, "SET_TIMER");
  assert.equal(result.payload.seconds, 1800);
});

test("reminder requests are not misclassified as countdown timers", () => {
  assert.equal(parseCommand("Remind me tomorrow to call Rahul").type, "UNKNOWN");
  assert.equal(parseCommand("कल मुझे दवाई याद दिलाना").type, "UNKNOWN");
});
