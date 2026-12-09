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
