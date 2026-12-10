// Native details provides click, touch, Enter and Space even without this script.
for (const menu of document.querySelectorAll(".teacher-menu")) {
  const summary = menu.querySelector("summary");
  menu.addEventListener("toggle", () =>
    summary.setAttribute("aria-expanded", String(menu.open)),
  );
  menu.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") menu.open = true;
  });
  menu.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" && !menu.contains(document.activeElement))
      menu.open = false;
  });
  menu.addEventListener("focusout", (event) => {
    if (!menu.contains(event.relatedTarget)) menu.open = false;
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      menu.open = false;
      summary.focus();
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
}
