import test from "node:test";
import assert from "node:assert/strict";
import "../podcast_feeds/web/discovery-core.js";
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
