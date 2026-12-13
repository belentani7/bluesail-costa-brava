/* ==========================================================================
   Bluesail Costa Brava — Icon Generator
   Generates PNG icons from SVG for PWA manifest
   ========================================================================== */

const fs = require('fs');
const path = require('path');
const { promisify } = require('util');
const exec = promisify(require('child_process').exec);

const SIZES = [72, 96, 128, 144, 152, 192, 384, 512];
const SVG_PATH = path.join(__dirname, '..', 'public', 'icons', 'icon.svg');
const OUTPUT_DIR = path.join(__dirname, '..', 'public', 'icons');

async function generateIcons() {
  console.log('🎨 Generating PWA icons...\n');

  if (!fs.existsSync(SVG_PATH)) {
    console.error('❌ SVG source not found:', SVG_PATH);
    process.exit(1);
  }

  for (const size of SIZES) {
    const outputPath = path.join(OUTPUT_DIR, `icon-${size}x${size}.png`);
    try {
      await exec(`npx sharp-cli -i "${SVG_PATH}" -o "${outputPath}" --width ${size} --height ${size} --format png`);
      console.log(`  ✅ ${size}x${size}.png`);
    } catch (error) {
      console.warn(`  ⚠️  Failed ${size}x${size}:`, error.message);
    }
  }

  // Also generate shortcut icons
  const shortcutSizes = [96];
  for (const size of shortcutSizes) {
    const outputPath = path.join(OUTPUT_DIR, `shortcut-book-${size}x${size}.png`);
    try {
      await exec(`npx sharp-cli -i "${SVG_PATH}" -o "${outputPath}" --width ${size} --height ${size} --format png`);
      console.log(`  ✅ shortcut-book-${size}x${size}.png`);
    } catch (error) {
      console.warn(`  ⚠️  Failed shortcut ${size}:`, error.message);
    }
  }

  console.log('\n✨ Icon generation complete!');
}

generateIcons().catch(console.error);