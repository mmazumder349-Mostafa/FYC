// Turn the single-file build into a page fragment for the hosted preview.
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync('dist-single/index.html', 'utf8');
const pick = (open, close) => { const a = html.indexOf(open); const b = html.indexOf(close, a); return html.slice(a, b + close.length); };
const js = pick('<script type="module"', '</script>');
const css = pick('<style', '</style>');
const fonts = html.match(/<link href="https:\/\/fonts\.googleapis[^>]+>/)[0];
writeFileSync('dist-single/fyc.html', [
  '<title>Feni Youth Club</title>',
  '<meta name="claude:search" content="Feni Youth Club (FYC) olympiad and exam portal in Bangla and English. Register for exams, get admit cards, take timed mock tests, check results and certificates, and manage them in an admin panel.">',
  '<meta name="claude:viewport-fit-sides" content="cover">',
  fonts, css, '<div id="root"></div>', js,
].join('\n'));
