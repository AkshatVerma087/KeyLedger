// True once theme.css works, not just when a file has arrived.
const isStyled = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--bg") !== "";

/*
  Runs start when the stylesheet is ready, so the app never shows without its
  styles. If the stylesheet fails to load, the app does not start: the loader
  in index.html stays and offers a reload.
*/
export function whenStyled(start) {
  if (isStyled()) return start();
  document
    .querySelector('link[rel="stylesheet"]')
    ?.addEventListener("load", () => isStyled() && start());
}

export const removeLoader = () => document.getElementById("loader")?.remove();
