// Gate: spec locks + module states. node tests/gate.cjs — Muse Fringe
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..');
const spec = JSON.parse(fs.readFileSync(path.join(dir, 'menu_spec.json'), 'utf8'));
const css = fs.readFileSync(path.join(dir, 'menu.css'), 'utf8');
const js = fs.readFileSync(path.join(dir, 'menu_module.js'), 'utf8');
let fail = 0;
const chk = (name, ok) => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); if (!ok) fail++; };
chk('boot in-match lock', /in-match/.test(spec.owner_locks.boot));
chk('transparent lock', /transparent/.test(spec.owner_locks.menu_background));
chk('home tiles >=13 (2K26 HOME+ONLINE)', spec.screens.home.sections.flatMap(s => s.tiles).length >= 13);
chk('PLAY first/default', spec.screens.home.sections[0].tiles[0].id === 'play');
chk('5 cursor states', spec.cursor_states.length === 5);
chk('css focus light-up glow', /\.is-focus\{[^}]*box-shadow/.test(css));
chk('css scrim transparent gradient', /linear-gradient\(90deg,rgba\(0,0,0,\.55\)/.test(css));
chk('css no opaque full panel', !/\.tr-menu\{[^}]*background:#/.test(css));
chk('js one focus mouse+keys+pad', /mouseenter/.test(js) && /keydown/.test(js) && /getGamepads/.test(js));
chk('js art slots only, no fake art', /art\[t\.art\]/.test(js) && !/canvas|createElement\('svg'\)/.test(js));
chk('hud layout map 2-8', Object.keys(spec.screens.play.hud_layout_by_fighters).length === 7);
chk('held zeros honest', spec.held_counts.menu_textures_held === 0 && spec.held_counts.hud_layouts_decoded === 0);
chk('pack under 60KB module+css+spec', ['menu_module.js','menu.css','menu_spec.json']
  .reduce((a, f) => a + fs.statSync(path.join(dir, f)).size, 0) < 60000);
console.log(fail ? fail + ' FAIL' : 'ALL PASS');
process.exit(fail ? 1 : 0);
