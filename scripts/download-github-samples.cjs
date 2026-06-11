const https = require("https");
const fs = require("fs");
const path = require("path");

const midiToNoteName = (midi) => {
  const notes = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const octave = Math.floor(midi / 12) - 1;
  const note = notes[midi % 12];
  return `${note}${octave}`;
};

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
  console.log("Downloading Electric Guitar...");
  for (let midi = 40; midi <= 90; midi++) {
    const note = midiToNoteName(midi);
    const dest = path.join(__dirname, "../public/samples/guitar-electric", `${midi}.mp3`);
    try {
      await download(
        `https://gleitz.github.io/midi-js-soundfonts/FatBoy/electric_guitar_clean-mp3/${note}.mp3`,
        dest,
      );
    } catch (e) {
      console.error(e);
    }
  }

  console.log("Downloading Acoustic Guitar...");
  for (let midi = 40; midi <= 90; midi++) {
    const note = midiToNoteName(midi);
    const dest = path.join(__dirname, "../public/samples/guitar-acoustic", `${midi}.mp3`);
    try {
      await download(
        `https://gleitz.github.io/midi-js-soundfonts/FatBoy/acoustic_guitar_steel-mp3/${note}.mp3`,
        dest,
      );
    } catch (e) {
      console.error(e);
    }
  }

  console.log("Downloading Electric Bass...");
  for (let midi = 28; midi <= 60; midi++) {
    const note = midiToNoteName(midi);
    const dest = path.join(__dirname, "../public/samples/bass-electric", `${midi}.mp3`);
    try {
      await download(
        `https://gleitz.github.io/midi-js-soundfonts/FatBoy/electric_bass_finger-mp3/${note}.mp3`,
        dest,
      );
    } catch (e) {
      console.error(e);
    }
  }

  console.log("Downloading Ukulele (using nylon guitar soundfont)...");
  for (let midi = 55; midi <= 85; midi++) {
    const note = midiToNoteName(midi);
    const dest = path.join(__dirname, "../public/samples/ukulele", `${midi}.mp3`);
    try {
      await download(
        `https://gleitz.github.io/midi-js-soundfonts/FatBoy/acoustic_guitar_nylon-mp3/${note}.mp3`,
        dest,
      );
    } catch (e) {
      console.error(e);
    }
  }

  console.log("Downloading Xylophone...");
  for (let midi = 40; midi <= 76; midi++) {
    const note = midiToNoteName(midi);
    const dest = path.join(__dirname, "../public/samples/xylophone", `${midi}.mp3`);
    try {
      await download(
        `https://gleitz.github.io/midi-js-soundfonts/FatBoy/xylophone-mp3/${note}.mp3`,
        dest,
      );
    } catch (e) {
      console.error(e);
    }
  }

  console.log("Downloading Glockenspiel...");
  for (let midi = 72; midi <= 108; midi++) {
    const note = midiToNoteName(midi);
    const dest = path.join(__dirname, "../public/samples/glockenspiel", `${midi}.mp3`);
    try {
      await download(
        `https://gleitz.github.io/midi-js-soundfonts/FatBoy/glockenspiel-mp3/${note}.mp3`,
        dest,
      );
    } catch (e) {
      console.error(e);
    }
  }

  console.log("Done!");
}

main();
