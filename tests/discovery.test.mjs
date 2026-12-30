import test from "node:test";
import assert from "node:assert/strict";
import "../podcast_feeds/web/discovery-core.js";
import { readFileSync } from "node:fs";

test("all locales cover the same interface messages and placeholders", () => {
  const messages = JSON.parse(readFileSync("podcast_feeds/web/messages.v1.json", "utf8"));
  const placeholders = value => (value.match(/\{\w+\}/g) || []).sort();
  for (const code of ["he","en","ru","fr","es"]) {
    const locale = messages[code];
    assert.equal(locale.lang, code);
    assert.equal(locale.dir, code === "he" ? "rtl" : "ltr");
    assert.deepEqual(Object.keys(locale).sort(), Object.keys(messages.en).sort());
    for (const [key, value] of Object.entries(locale)) {
      assert.ok(value.trim(), code + "." + key);
      assert.deepEqual(placeholders(value), placeholders(messages.en[key]), code + "." + key);
    }
  }
});
const { createPreferences, languages } = globalThis.TorahPodDiscovery;
function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}
test("each language starts with its own selection", () => {
  for (const language of languages) {
    const preferences = createPreferences(storage({ "torahpod-language": language }));
    assert.deepEqual(preferences.selection, [language]);
    assert.equal(preferences.matches(language), true);
  }
});
test("custom selections persist on reload and reset only for an actual language change", () => {
  const local = storage({ "torahpod-language": "en" });
  const first = createPreferences(local);
  first.select(["en", "he"]);
  const reopened = createPreferences(local);
  assert.equal(reopened.setLanguage("en"), false);
  assert.deepEqual(reopened.selection, ["he", "en"]);
  reopened.setLanguage("fr");
  assert.deepEqual(reopened.selection, ["fr"]);
  reopened.select(languages);
  assert.deepEqual(createPreferences(local).selection, languages);
});
test("clearing every language persists until reselected or the interface changes", () => {
  const local = storage();
  const preferences = createPreferences(local);
  preferences.select(languages);
  preferences.select([]);
  const reopened = createPreferences(local);
  assert.deepEqual(reopened.selection, []);
  assert.ok(languages.every(language => !reopened.matches(language)));
  reopened.setLanguage("fr");
  assert.deepEqual(reopened.selection, ["fr"]);
  reopened.select(["unsupported"]);
  assert.deepEqual(reopened.selection, ["fr"]);
});
test("invalid and unavailable storage preserve a valid in-memory selection", () => {
  assert.deepEqual(createPreferences(storage({ "torahpod-language": "bad", "torahpod-discovery-languages": "{}" })).selection, ["he"]);
  const unavailable = { getItem() { throw Error(); }, setItem() { throw Error(); } };
  const preferences = createPreferences(unavailable);
  preferences.setLanguage("ru");
  preferences.select(["ru", "es"]);
  preferences.setLanguage("ru");
  assert.deepEqual(preferences.selection, ["ru", "es"]);
  preferences.setLanguage("fr");
  assert.deepEqual(preferences.selection, ["fr"]);
});
