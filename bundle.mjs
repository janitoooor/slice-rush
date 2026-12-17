// Run "node bundle.mjs" to refresh the portable copy. No external dependencies.
import { readFileSync, writeFileSync } from 'node:fs';
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const page = read('index.html')
  .replace('<link rel="icon" href="assets/logo.png">', '<link rel="icon" href="data:,">')
  .replace('<link rel="preload" href="assets/fruit.png" as="image">', '')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>'+ read('style.css') +'</style>')
  .replace(/<script src="([a-z]+\.js)"><\/script>/g, (_, file) => '<script>\n'+read(file)+'\n</script>')
  .replace(/assets\/[a-z]+\.(png|woff2)/g, (file, ext) => {
    const type = ext === 'png' ? 'image/png' : 'font/woff2';
    return 'data:'+type+';base64,'+readFileSync(new URL(file, import.meta.url)).toString('base64');
  })
  .replace('</head>', () => '<!--\n'+read('assets/Rubik-LICENSE.txt')+'\n-->\n</head>');
writeFileSync(new URL('SliceRush.html', import.meta.url), page);
