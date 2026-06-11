const https = require("https");

const check = (url) =>
  new Promise((resolve) => {
    https
      .get(url, (res) => {
        console.log(url, res.statusCode);
        resolve();
      })
      .on("error", () => resolve());
  });

async function run() {
  await check("https://www.musicca.com/lydfiler/drum-kit/kick.mp3");
  await check("https://www.musicca.com/lydfiler/drum-kit/snare.mp3");
  await check("https://www.musicca.com/lydfiler/drum-kit/hihat.mp3");
  await check("https://www.musicca.com/lydfiler/drumkit/kick.mp3");
  await check("https://www.musicca.com/lydfiler/drums/kick.mp3");
  await check("https://www.musicca.com/lydfiler/xylophone/c4.mp3");
}

run();
