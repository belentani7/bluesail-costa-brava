const fs = require('fs');
const path = require('path');

// 1x1 transparent PNG
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const iconsDir = path.join(__dirname, '..', 'public', 'icons');

for (const size of sizes) {
  fs.writeFileSync(path.join(iconsDir, `icon-${size}x${size}.png`), png);
}

fs.writeFileSync(path.join(iconsDir, 'shortcut-book-96x96.png'), png);
fs.writeFileSync(path.join(iconsDir, 'shortcut-vip-96x96.png'), png);

console.log('✅ Icon placeholders created');