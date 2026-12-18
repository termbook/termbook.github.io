// Applies the saved theme before the app paints. Light is the default; dark is opt-in.
try { if (localStorage.getItem("termbook-theme") === "dark") document.documentElement.dataset.theme = "dark"; } catch { /* storage blocked */ }
