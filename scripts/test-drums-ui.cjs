const { chromium } = require("playwright");
const fs = require("fs");

const html = `
<!DOCTYPE html>
<html>
<head>
<script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-200 p-10">
  <div class="relative w-full max-w-4xl mx-auto border border-black">
    <img src="file:///H:/Dev/salasdeaulasonline-main/public/images/drum-kit-standard.png" class="w-full h-auto" />
    <div class="absolute inset-0">
      <div class="absolute top-[12%] left-[10%] w-[26%] h-[22%] rounded-[50%] bg-red-500/50 flex items-center justify-center">CRASH</div>
      <div class="absolute top-[38%] left-[4%] w-[22%] h-[18%] rounded-[50%] bg-blue-500/50 flex items-center justify-center">HIHAT</div>
      <div class="absolute top-[48%] left-[23%] w-[20%] h-[22%] rounded-[50%] bg-green-500/50 flex items-center justify-center text-xs">SNARE</div>
      <div class="absolute top-[28%] left-[32%] w-[16%] h-[20%] rounded-[50%] bg-yellow-500/50 flex items-center justify-center">TOM1</div>
      <div class="absolute top-[28%] right-[32%] w-[16%] h-[20%] rounded-[50%] bg-purple-500/50 flex items-center justify-center">TOM2</div>
      <div class="absolute top-[50%] right-[17%] w-[22%] h-[32%] rounded-[50%] bg-orange-500/50 flex items-center justify-center text-xs">FLOOR</div>
      <div class="absolute top-[16%] right-[6%] w-[28%] h-[22%] rounded-[50%] bg-cyan-500/50 flex items-center justify-center">RIDE</div>
      <div class="absolute bottom-[10%] left-[36%] w-[28%] h-[42%] rounded-[50%] bg-pink-500/50 flex items-center justify-center">BASS</div>
    </div>
  </div>
</body>
</html>
`;
fs.writeFileSync("scratch/drums-test.html", html);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.goto("file:///" + __dirname.replace(/\\/g, "/") + "/../scratch/drums-test.html");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "scratch/drums-overlay.png" });
  await browser.close();
  console.log("Screenshot saved to scratch/drums-overlay.png");
})();
