const https = require("https");

https
  .get("https://www.musicca.com/pt/bateria", (res) => {
    let data = "";
    res.on("data", (chunk) => (data += chunk));
    res.on("end", () => {
      const regex = /(https:\/\/www\.musicca\.com\/[^\s"'>]+\.(png|jpg|svg|js))/gi;
      const matches = [...new Set(data.match(regex) || [])];
      console.log("Matches:", matches.join("\n"));

      // also print relative paths like /files/images/...
      const regex2 = /(\/files\/[^\s"'>]+\.(png|jpg|svg|js))/gi;
      const matches2 = [...new Set(data.match(regex2) || [])];
      console.log("Matches (relative):", matches2.join("\n"));
    });
  })
  .on("error", (err) => console.log(err.message));
