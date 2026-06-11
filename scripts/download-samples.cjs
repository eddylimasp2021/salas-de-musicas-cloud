const https = require("https");
const fs = require("fs");
const path = require("path");

const guitarNotes = [
  "f0",
  "f1",
  "f2",
  "f3",
  "f5",
  "f6",
  "f7",
  "f8",
  "f9",
  "f10",
  "f11",
  "f12",
  "f13",
  "f14",
  "h0",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h9",
  "g0",
  "g1",
  "g2",
  "g3",
  "g4",
  "d0",
  "d1",
  "d2",
  "d3",
  "d4",
  "d5",
  "a0",
  "a1",
  "a2",
  "a3",
  "a4",
  "a5",
  "e0",
  "e1",
  "e2",
  "e3",
  "e4",
  "e5",
];

const bassNotes = [
  "g0",
  "g1",
  "g2",
  "g3",
  "g4",
  "g5",
  "g6",
  "g7",
  "g8",
  "g9",
  "g10",
  "g11",
  "g12",
  "g13",
  "g14",
  "d0",
  "d1",
  "d2",
  "d3",
  "d4",
  "d5",
  "a0",
  "a1",
  "a2",
  "a3",
  "a4",
  "a5",
  "e0",
  "e1",
  "e2",
  "e3",
  "e4",
  "e5",
];

// For ukelele, I'll fetch the same nylon guitar samples or musicca's uke
// Actually, musicca ukulele is likely `ukulele`
const ukeNotes = [
  "a0",
  "a1",
  "a2",
  "a3",
  "a4",
  "a5",
  "a6",
  "a7",
  "e0",
  "e1",
  "e2",
  "e3",
  "e4",
  "e5",
  "e6",
  "e7",
  "c0",
  "c1",
  "c2",
  "c3",
  "c4",
  "c5",
  "c6",
  "c7",
  "g0",
  "g1",
  "g2",
  "g3",
  "g4",
  "g5",
  "g6",
  "g7",
];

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
  console.log("Downloading guitar...");
  for (const n of guitarNotes) {
    try {
      await download(
        `https://www.musicca.com/lydfiler/guitar/steel/${n}.mp3`,
        path.join(__dirname, "../public/samples/guitar", `${n}.mp3`),
      );
    } catch (e) {}
  }
  console.log("Downloading bass...");
  for (const n of bassNotes) {
    try {
      await download(
        `https://www.musicca.com/lydfiler/bass-guitar/${n}.mp3`,
        path.join(__dirname, "../public/samples/bass", `${n}.mp3`),
      );
    } catch (e) {}
  }
  console.log("Downloading ukulele...");
  for (const n of ukeNotes) {
    try {
      await download(
        `https://www.musicca.com/lydfiler/ukulele/${n}.mp3`,
        path.join(__dirname, "../public/samples/ukulele", `${n}.mp3`),
      );
    } catch (e) {}
  }
  console.log("Done!");
}

main();
