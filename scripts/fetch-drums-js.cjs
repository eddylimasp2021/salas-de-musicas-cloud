const https = require("https");
const fs = require("fs");

const extractSvg = (jsContent) => {
  const imgRegex = /static\/media\/[^"'\s\\]+/gi;
  const matches = [...new Set(jsContent.match(imgRegex) || [])];
  console.log("Media files:", matches);

  if (matches.length > 0) {
    for (const match of matches) {
      const url = `https://www.musicca.com/files/scripts/drums/${match}`;
      console.log("Found:", url);
    }
  }
};

const fetchUrl = (url) => {
  return new Promise((resolve) => {
    https.get(url, { headers: { "User-Agent": "Mozilla/5.0" } }, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve(data));
    });
  });
};

async function run() {
  console.log("Fetching main.js...");
  const data = await fetchUrl("https://www.musicca.com/files/scripts/drums/static/js/main.js");
  console.log("Fetched main.js", data.length, "bytes");
  extractSvg(data);
}

run();
