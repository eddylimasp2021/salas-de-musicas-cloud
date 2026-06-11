const https = require("https");
const fs = require("fs");
const path = require("path");

const fetchURL = (url) =>
  new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve(data));
      res.on("error", reject);
    });
  });

async function run() {
  const html = await fetchURL("https://www.musicca.com/pt/guitarra");
  const jsMatch = html.match(
    /<script src="(\/files\/scripts\/guitar\/static\/js\/main\.[^"]+\.js)"/,
  );
  if (jsMatch) {
    const jsUrl = `https://www.musicca.com${jsMatch[1]}`;
    console.log("Guitar JS:", jsUrl);
    const js = await fetchURL(jsUrl);

    const mediaRegex = /static\/media\/[^"'\s\\]+/gi;
    const media = [...new Set(js.match(mediaRegex) || [])];
    console.log(
      "Guitar Media:",
      media.filter((m) => m.endsWith(".mp3") || m.endsWith(".ogg")).slice(0, 5),
      "...",
    );
  }
}
run();
