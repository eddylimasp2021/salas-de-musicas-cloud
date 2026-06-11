const https = require("https");
https.get("https://www.musicca.com/files/scripts/drums/static/js/main.js", (res) => {
  let d = "";
  res.on("data", (c) => (d += c));
  res.on("end", () => {
    // Let's find objects that look like CSS styles with top, left, width, height percentages
    const regex = /\{top:['"]\d+\.?\d*%['"],left:['"]\d+\.?\d*%['"].*?\}/g;
    const matches = d.match(regex);
    console.log("Style objects with top/left %:");
    console.log(matches);

    // Sometimes it's right instead of left, or bottom instead of top
    const regex2 = /\{(top|bottom):['"]\d+\.?\d*%['"],(left|right):['"]\d+\.?\d*%['"].*?\}/g;
    console.log("\nStyle objects with any pos %:");
    console.log(d.match(regex2));
  });
});
