// Shared device-local language preferences. Library synchronization never uses these keys.
(() => {
  const languages = ["he", "en", "ru", "fr", "es"];
  const validLanguage = (language) => languages.includes(language);
  const normalize = (value, fallback) => {
    // An explicit empty array means the listener cleared all languages.
    if (Array.isArray(value) && value.length === 0) return [];
    const selected = Array.isArray(value) ? languages.filter((language) => value.includes(language)) : [];
    return selected.length ? selected : [validLanguage(fallback) ? fallback : "he"];
  };
  function createPreferences(storage) {
    const read = (key) => { try { return storage.getItem(key); } catch { return null; } };
    const write = (key, value) => { try { storage.setItem(key, value); } catch { /* Memory remains authoritative. */ } };
    let language = read("torahpod-language");
    if (!validLanguage(language)) language = "he";
    let selection;
    try { selection = normalize(JSON.parse(read("torahpod-discovery-languages")), language); }
    catch { selection = [language]; }
    return {
      get language() { return language; },
      get selection() { return [...selection]; },
      setLanguage(next) {
        if (!validLanguage(next) || next === language) return false;
        language = next;
        selection = [next];
        write("torahpod-language", next);
        write("torahpod-discovery-languages", JSON.stringify(selection));
        return true;
      },
      select(next) {
        selection = normalize(next, language);
        write("torahpod-discovery-languages", JSON.stringify(selection));
      },
      matches(showLanguage) { return selection.includes(showLanguage || "he"); },
    };
  }
  function bindLanguageChoices(fieldset, onChange) {
    const choices = [...fieldset.querySelectorAll("[data-discovery-choice]")];
    const all = fieldset.querySelector("[data-discovery-all]");
    fieldset.addEventListener("change", (event) => {
      if (event.target === all) onChange(all.checked ? [...languages] : []);
      else onChange(choices.filter(choice => choice.checked).map(choice => choice.value));
    });
    return (selected) => {
      choices.forEach(choice => { choice.checked = selected.includes(choice.value); });
      all.checked = selected.length === choices.length;
      all.indeterminate = !all.checked && selected.length > 0;
    };
  }
  globalThis.TorahPodDiscovery = { languages, validLanguage, normalize, createPreferences, bindLanguageChoices };
})();
