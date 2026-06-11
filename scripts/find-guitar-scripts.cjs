const fs = require("fs");

const html = fs.readFileSync("guitarra.html", "utf8");
const scriptMatches = html.match(/<script[^>]+src="([^"]+)"/g) || [];
scriptMatches.forEach((match) => {
  const url = match.match(/src="([^"]+)"/)[1];
  console.log(url);
});
