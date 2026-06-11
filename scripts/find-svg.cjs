const https = require('https');
https.get('https://www.musicca.com/files/scripts/drums/static/js/main.js', res => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => {
    // Look for SVG elements like <g> <path> <circle> <ellipse> <polygon>
    const svgElements = d.match(/["'](?:circle|ellipse|path|polygon|rect)["']/g);
    console.log("SVG elements found:", svgElements ? [...new Set(svgElements)] : 'None');
    
    // Let's look for attributes like cx, cy, rx, ry, d, points
    const attributes = d.match(/["'](?:cx|cy|rx|ry|points)["']\s*:\s*["'][^"']*["']/g);
    if (attributes) {
      console.log("SVG attributes:", [...new Set(attributes)]);
    } else {
       console.log("No exact attributes. Maybe just points string?");
       const points = d.match(/[0-9]+,[0-9]+(\s+[0-9]+,[0-9]+)+/g);
       if (points) console.log("Points:", [...new Set(points)]);
    }
  });
});
