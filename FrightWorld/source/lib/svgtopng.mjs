import { createRequire } from 'module';
const require = createRequire('/home/user/05/node_modules/');
const { Resvg } = require('@resvg/resvg-js');
import fs from 'fs';

// Sharp via ImageMagick will be applied after PNG conversion.
export function renderPNG(svg, out, width) {
  const r = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: false, fontFiles: [new URL('../fonts/Anton.ttf', import.meta.url).pathname], defaultFontFamily: 'Anton' },
  });
  const png = r.render().asPng();
  fs.writeFileSync(out, png);
  return png.length;
}
