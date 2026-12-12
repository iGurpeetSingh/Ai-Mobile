import test from "node:test";
import assert from "node:assert/strict";
import { isCloseWakeCommand, parseWakePhrase } from "../src/services/wakeWord.js";

test("English wake phrase extracts a command", () => {
  assert.deepEqual(parseWakePhrase("Hey Mitra, open YouTube"), {
    matched: true,
    command: "open youtube"
  });
});

test("Hindi wake phrase extracts a command", () => {
  assert.deepEqual(parseWakePhrase("हे मित्रा, यूट्यूब खोलो"), {
    matched: true,
    command: "यूट्यूब खोलो"
  });
});

test("wake phrase alone opens assistant without a command", () => {
  assert.deepEqual(parseWakePhrase("Mitra"), { matched: true, command: "" });
});

test("ordinary speech does not trigger wake mode", () => {
  assert.equal(parseWakePhrase("कल सुबह सात बजे alarm लगाना").matched, false);
});

test("orb close phrases are recognized without stopping wake mode", () => {
  assert.equal(isCloseWakeCommand("बंद कर दो"), true);
  assert.equal(isCloseWakeCommand("close the orb"), true);
  assert.equal(isCloseWakeCommand("off kar do"), true);
  assert.equal(isCloseWakeCommand("band ho jao"), true);
  assert.equal(isCloseWakeCommand("Bluetooth off करो"), false);
});
