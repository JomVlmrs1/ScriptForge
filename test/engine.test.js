"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { generate } = require("../engine");

test("generates a player join handler", () => {
  const result = generate("When a player joins, welcome them.", "2.12.0");
  assert.match(result.code, /playerSpawn/);
  assert.equal(result.engine, "scriptforge-native");
});
test("extracts timer interval", () => {
  const result = generate("Every 15 seconds send a message.", "2.12.0");
  assert.match(result.code, /300/);
});
test("extracts weather choice", () => {
  const result = generate("Set the weather to rain.", "2.12.0");
  assert.match(result.code, /weather rain/);
});
test("rejects unsupported requests explicitly", () => {
  const result = generate("Build a custom dragon boss with complex AI.", "2.12.0");
  assert.ok(result.error);
});
test("does not interpolate arbitrary user text as source", () => {
  const result = generate('When a player joins, say "Hello \\n world".', "2.12.0");
  assert.match(result.code, /sendMessage\(/);
});

test("combines multiple recognized behaviors in one request", () => {
  const result = generate("When a player joins the world, welcome them. Every 15 seconds send a message.", "2.12.0");
  assert.match(result.code, /playerSpawn/);
  assert.match(result.code, /runInterval/);
  assert.ok(result.features.includes("player-join"));
  assert.ok(result.features.includes("repeating-timer"));
});
