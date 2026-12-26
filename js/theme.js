(function () {
  var mode = "appareil";
  try {
    mode = localStorage.getItem("joko-theme") || "appareil";
  } catch (erreur) {}
  if (mode !== "jour" && mode !== "nuit" && mode !== "appareil") {
    mode = "appareil";
  }
  var jour = mode === "jour" || (mode === "appareil" && window.matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.setAttribute("data-mode", mode);
  document.documentElement.setAttribute("data-theme", jour ? "jour" : "nuit");
  var scene = "on";
  try {
    scene = localStorage.getItem("joko-scene") || "on";
  } catch (erreur) {}
  document.documentElement.classList.toggle("scene-off", scene === "off");
})();
