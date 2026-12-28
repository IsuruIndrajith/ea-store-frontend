export const THEME_KEY = "top10ea-theme";

/** Runs in <head> before the first paint: saved choice first, else the device setting. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t?t==="light":matchMedia("(prefers-color-scheme: light)").matches)document.documentElement.classList.add("light")})()`;
