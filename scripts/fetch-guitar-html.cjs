const https = require("https");
const fs = require("fs");

https.get("https://www.musicca.com/pt/guitarra", (res) => {
  let data = "";
  res.on("data", (chunk) => (data += chunk));
  res.on("end", () => {
    fs.writeFileSync("scratch/guitarra.html", data);
    console.log("Saved to scratch/guitarra.html");
  });
});
