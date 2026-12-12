import test from "node:test";
import assert from "node:assert/strict";
import { normalizeContactName, scoreContactName } from "../src/services/contactMatcher.js";

test("Hindi spoken name matches an English saved contact with emoji and honorific", () => {
  assert.equal(normalizeContactName("सुमित भाई"), "sumit");
  assert.equal(normalizeContactName("Sumit Bhai 🎈🎈"), "sumit");
  assert.equal(scoreContactName("सुमित भाई", "Sumit Bhai 🎈🎈"), 100);
});

test("English name matches a saved Hindi contact", () => {
  assert.equal(scoreContactName("Sumit Bhai", "सुमित भाई 🎈🎈"), 100);
});

test("honorifics and punctuation do not affect matching", () => {
  assert.equal(scoreContactName("राहुल जी", "Rahul जी"), 100);
});

test("unrelated contacts do not match", () => {
  assert.equal(scoreContactName("सुमित भाई", "राहुल शर्मा"), 0);
});
