const https = require("https");
const fs = require("fs");
const path = require("path");

const url =
  "https://www.musicca.com/files/scripts/drums/static/media/drum-kit-standard.eb6cdcf0e2d2b6c360fb.png";
const dest = path.join(__dirname, "../public/images/drum-kit-standard.png");

if (!fs.existsSync(path.dirname(dest))) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
}

const file = fs.createWriteStream(dest);
https
  .get(url, { headers: { "User-Agent": "Mozilla/5.0" } }, function (response) {
    response.pipe(file);
    file.on("finish", () => {
      file.close();
      console.log("Download completed");
    });
  })
  .on("error", (err) => console.log("Error:", err.message));
