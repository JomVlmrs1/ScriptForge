"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { generate } = require("../engine");

test("generates a player join handler", () => {
  const result = generate("When a player joins, welcome them.", "2.12.0");
  assert.match(result.code, /playerSpawn/);
  assert.ok(result.features.includes("player-join"));
});
test("extracts repeating timer interval in ticks", () => {
  const result = generate("Every 15 seconds send a message.", "2.12.0");
  assert.match(result.code, /300/);
  assert.ok(result.features.includes("repeating-timer"));
});
test("extracts weather choice", () => {
  const result = generate("Set the weather to rain.", "2.12.0");
  assert.match(result.code, /weather rain/);
});
test("generates player leave and death handlers", () => {
  assert.match(generate("When a player leaves, announce it.", "2.12.0").code, /playerLeave/);
  assert.match(generate("When a player dies, announce it.", "2.12.0").code, /entityDie/);
});
test("generates chat listener", () => {
  const result = generate("When a player sends a chat message, broadcast it.", "2.12.0");
  assert.match(result.code, /chatSend/);
  assert.ok(result.features.includes("chat-message"));
});
test("generates block and item handlers", () => {
  assert.match(generate("When a player breaks a block.", "2.12.0").code, /playerBreakBlock/);
  assert.match(generate("When a player uses a stick, give them 5 diamonds.", "2.12.0").code, /REWARD_AMOUNT = 5/);
});
test("combines multiple recognized behaviors and deduplicates imports", () => {
  const result = generate("When a player joins the world, welcome them. Every 15 seconds send a message.", "2.12.0");
  assert.match(result.code, /playerSpawn/);
  assert.match(result.code, /runInterval/);
  assert.equal((result.code.match(/import \{/g) || []).length, 1);
  assert.ok(result.features.includes("player-join"));
  assert.ok(result.features.includes("repeating-timer"));
});
test("returns an explicit message for unsupported behavior", () => {
  const result = generate("Build a custom dragon boss with complex AI.", "2.12.0");
  assert.ok(result.error);
});
test("does not interpolate user-provided strings as executable source", () => {
  const result = generate('When a player joins, say "Hello \\ world".', "2.12.0");
  assert.match(result.code, /sendMessage\(/);
  assert.match(result.code, /Hello/);
});
test("rejects an empty description", () => {
  assert.ok(generate("", "2.12.0").error);
});

test("generates a respawn handler separately from first join", () => {
  const result = generate("When a player respawns, welcome them back.", "2.12.0");
  assert.match(result.code, /if \(event.initialSpawn\) return/);
  assert.ok(result.features.includes("player-respawn"));
});
test("generates a supported player status effect", () => {
  const result = generate("Give all players speed for 30 seconds.", "2.12.0");
  assert.match(result.code, /addEffect\("speed", 600/);
  assert.ok(result.features.includes("player-effect"));
});
test("reports unsupported parts without hiding supported output", () => {
  const result = generate("When a player joins, welcome them. Build a custom dragon boss with advanced AI.", "2.12.0");
  assert.match(result.code, /playerSpawn/);
  assert.equal(result.unsupported.length, 1);
  assert.ok(result.notes.length);
});
test("splits multiple instructions without splitting punctuation inside quoted text", () => {
  const { splitInstructions } = require("../engine");
  const parts = splitInstructions('When a player joins, say "Hello. Welcome!". Every 15 seconds send a message.');
  assert.equal(parts.length, 2);
  assert.match(parts[0], /Hello\. Welcome!/);
});

test("includes stable Microsoft Learn compatibility metadata", () => {
  const result = generate("When a player joins, welcome them.", "2.12.0");
  assert.equal(result.compatibility.module, "@minecraft/server");
  assert.equal(result.compatibility.documentationChannel, "stable");
  assert.equal(result.compatibility.documentedLatestStable, "2.12.0");
  assert.equal(result.compatibility.previewApisAllowed, false);
  assert.match(result.apiReference, /learn\.microsoft\.com/);
});
