const fs = require('fs');

const svg = `
<svg width="1000" height="700" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <image href="../public/images/drum-kit-standard.png" x="0" y="0" width="100" height="100" preserveAspectRatio="none" />
  
  <!-- Crash -->
  <ellipse cx="22.5" cy="25.5" rx="12.5" ry="7.5" fill="red" fill-opacity="0.5" transform="rotate(-10 22.5 25.5)" />
  
  <!-- Hi-hat -->
  <ellipse cx="14" cy="41" rx="9" ry="6" fill="blue" fill-opacity="0.5" transform="rotate(-5 14 41)" />
  
  <!-- Snare -->
  <ellipse cx="31" cy="57" rx="9" ry="9" fill="green" fill-opacity="0.5" transform="rotate(-5 31 57)" />
  
  <!-- Tom 1 -->
  <ellipse cx="41" cy="43" rx="7" ry="8" fill="yellow" fill-opacity="0.5" />
  
  <!-- Tom 2 -->
  <ellipse cx="59" cy="43" rx="7" ry="8" fill="purple" fill-opacity="0.5" />
  
  <!-- Floor Tom -->
  <ellipse cx="72" cy="62.5" rx="10" ry="12.5" fill="orange" fill-opacity="0.5" transform="rotate(5 72 62.5)" />
  
  <!-- Ride -->
  <ellipse cx="79.5" cy="27.5" rx="12.5" ry="7.5" fill="cyan" fill-opacity="0.5" transform="rotate(10 79.5 27.5)" />
  
  <!-- Bass -->
  <ellipse cx="50" cy="70" rx="15" ry="20" fill="pink" fill-opacity="0.5" />
</svg>
`;

fs.writeFileSync('scratch/drums-overlay.svg', svg);
console.log('Saved SVG overlay to scratch/drums-overlay.svg');
