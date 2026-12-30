// Policy and deletion instructions remain readable without JavaScript.
(() => {
  const sections = Array.from(document.querySelectorAll("main section[lang]"));
  function display() {
    let saved;
    try { saved = localStorage.getItem("torahpod-language"); } catch {}
    const selected = sections.find(node => node.id === location.hash.slice(1))
      || sections.find(node => node.lang === saved) || sections[0];
    document.documentElement.lang = selected.lang;
    document.documentElement.dir = selected.dir;
    document.title = selected.querySelector("h1").textContent;
    for (const section of sections) section.hidden = section !== selected;
    for (const link of document.querySelectorAll("nav a")) {
      if (link.hash === "#" + selected.id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  }
  window.addEventListener("hashchange", display);
  display();
})();
