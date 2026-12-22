// Applique le thème avant le premier affichage, pour éviter un flash clair
try {
  var s = JSON.parse(localStorage.getItem("trainup.v1") || "{}");
  var dark = s.theme === "dark" || (s.theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#0d1c21" : "#f3f7f7";
} catch (e) {}
