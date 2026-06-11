const fs = require("fs");
const html = fs.readFileSync("bateria.html", "utf8");

const regex = /(https:\/\/www\.musicca\.com\/[^\s"'>]+\.(png|jpg|svg))/gi;
const matches = [...new Set(html.match(regex) || [])];
console.log("Images found:", matches.join("\n"));
