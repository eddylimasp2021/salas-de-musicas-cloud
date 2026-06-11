const https = require("https");
const fs = require("fs");

https.get("https://www.musicca.com/files/scripts/virtual-guitar/static/js/app.js", (res) => {
  let data = "";
  res.on("data", (chunk) => (data += chunk));
  res.on("end", () => {
    fs.writeFileSync("guitar-app.js", data);
    console.log("Saved guitar-app.js");
    const mediaRegex = /static\/media\/[^"'\s\\]+/gi;
    const media = [...new Set(data.match(mediaRegex) || [])];
    console.log(
      "Media files:",
      media.filter((m) => m.endsWith(".mp3")),
    );
  });
});
