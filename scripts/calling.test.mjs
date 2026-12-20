import test from "node:test";
import assert from "node:assert/strict";
import { parseCommand } from "../src/services/commandParser.js";
import { phoneNumber, callTargets } from "../src/services/callTargets.js";
import { reviewCall, getPendingCall } from "../src/services/callFlow.js";

const contact = (name, ...numbers) => ({ name, phoneNumbers: numbers.map(number => ({ number })) });
const saved = [contact("Sumit", "9000000001"), contact("Sumit 001", "9000000002")];

test("mixed-language calls, assistant prefixes and negative requests", () => {
  for (const text of ["Mitra, Sumit ko call karo", "Sumit को फोन लगा दो", "please call Sumit", "Gori Sumit ko phone lagao"]) {
    assert.equal(parseCommand(text).payload.contactName, "sumit");
  }
  for (const text of ["call", "इसको कॉल करो", "सुमित को कॉल मत करो", "Don't call Sumit", "Call *1234567#"]) {
    assert.notEqual(parseCommand(text).type, "CALL_CONTACT");
  }
});

test("numbers are validated before passing them to a tel intent", () => {
  assert.equal(phoneNumber("+९१ ९००००-०००००"), "+919000000000");
  for (const number of ["112", "*12345678#", "1+2345678", "9999999;9", "1234567890123456", "Sumit 1234567"]) {
    assert.equal(phoneNumber(number), null);
  }
  assert.equal(callTargets("9000000001")[0].exact, true);
});

test("names, suffixes and multiple numbers stay distinguishable", () => {
  assert.equal(callTargets("sumit", saved).length, 2);
  assert.equal(callTargets("sumit ००१", saved)[0].phone, "9000000002");
  assert.equal(callTargets("सुमित", saved)[0].exact, false);
  assert.equal(callTargets("Sumit", [contact("Sumit", "9000000001", "9000000001", "9000000002")]).length, 2);
  assert.deepEqual(callTargets("Unknown", saved), []);
});

test("auto call requires one exact target and permission, cancellation wins over a stale timer", async () => {
  for (const [targets, allowed, auto] of [
    [callTargets("sumit", saved), true, false],
    [callTargets("सुमित", saved.slice(0, 1)), true, false],
    [callTargets("sumit 001", saved), false, false],
    [callTargets("sumit 001", saved), true, true]
  ]) {
    const result = reviewCall(targets, allowed);
    const call = getPendingCall();
    assert.equal(call.auto, auto);
    assert.throws(() => reviewCall(targets, allowed));
    call.finish(null);
    call.finish(targets[0]);
    assert.equal(await result, null);
  }
  const targets = callTargets("sumit", saved);
  const result = reviewCall(targets, true);
  getPendingCall().finish(targets[1]);
  assert.equal(await result, targets[1]);
  assert.equal(getPendingCall(), null);
});

test("Guri wake phrase, optional honorific and safe confirmation", () => {
  for (const phrase of ["गुरी आप सुमित भाई को कॉल करो","Guri, Sumit bhai ko voice call karo","गुरी सुमित को वॉइस कॉल करो"]) {
    const query = parseCommand(phrase).payload.contactName;
    const hits = callTargets(query,[saved[0]]);
    assert.equal(hits.length,1);
    assert.equal(hits[0].exact,false);
  }
  assert.equal(parseCommand("गुरी आप इसको कॉल करो").type,"NEED_CONTACT");
  assert.notEqual(parseCommand("गुरी सुमित को कॉल मत करो").type,"CALL_CONTACT");
});
