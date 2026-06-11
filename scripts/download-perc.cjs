const https = require("https");
const fs = require("fs");
const path = require("path");

const drums = [
  "bass",
  "snare-drum",
  "snare-stick",
  "tom1",
  "tom2",
  "floor-tom",
  "crash",
  "ride",
  "hihat",
  "hihat-foot",
  "hihat-open",
];

// Xylophone usually ranges from F4 (53) to C7 (84) or similar.
// Musicca xylophone notes found: 40, 42, 44, 45, 47, 49, 51, 52, 54, 56. Let's just download 40 to 80 and ignore 404s.
const xylo = [];
for (let i = 40; i <= 88; i++) xylo.push(i.toString());

const download = (url, dest) => {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(dest)) return resolve();
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const file = fs.createWriteStream(dest);
    https
      .get(url, (response) => {
        if (response.statusCode === 200) {
          response.pipe(file);
          file.on("finish", () => {
            file.close();
            resolve();
          });
        } else {
          file.close();
          fs.unlinkSync(dest);
          reject(`Server responded with ${response.statusCode}: ${url}`);
        }
      })
      .on("error", (err) => {
        fs.unlinkSync(dest);
        reject(err.message);
      });
  });
};

async function main() {
  console.log("Downloading drums...");
  for (const n of drums) {
    try {
      await download(
        `https://www.musicca.com/files/audio/tools/drums/standard/${n}.mp3`,
        path.join(__dirname, "../public/samples/drums", `${n}.mp3`),
      );
    } catch (e) {}
  }

  console.log("Downloading xylophone...");
  for (const n of xylo) {
    try {
      await download(
        `https://www.musicca.com/files/audio/tools/xylophone/${n}.mp3`,
        path.join(__dirname, "../public/samples/xylophone", `${n}.mp3`),
      );
    } catch (e) {}
  }

  console.log("Done!");
}

main();
