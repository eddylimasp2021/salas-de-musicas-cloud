const https = require("https");
https.get("https://www.musicca.com/files/scripts/drums/static/js/main.js", (res) => {
  let d = "";
  res.on("data", (c) => (d += c));
  res.on("end", () => {
    const areaTags = d.match(/["']area["']/g);
    console.log("Area tags:", areaTags);
    const coords = d.match(/coords\s*:\s*["'][0-9, \.]+["']/g);
    console.log("Coords:", coords);
  });
});
