// Rebuilds demo.html from the source files: npm i -g typescript, then node build-demo.cjs
const fs=require('fs'),ts=require('typescript');
const D=__dirname+'/';
const js=['shader','color','info-drawer','header','bubbles','items','color-panel','drawer'].map(f=>`// ---- ${f}.ts ----\n{{${f}}}`.replace(`{{${f}}}`,()=>{let o=ts.transpileModule(fs.readFileSync(D+f+'.ts','utf8'),{compilerOptions:{target:'ES2022',module:'ESNext'}}).outputText.replace(/^import .*\n/gm,'').replace(/^export \{\};?\n/gm,'').replace(/^export /gm,'');return f=='color-panel'?o.replace(/\bMODES\b/g,'MODE_OPTIONS'):o})).join('\n');
fs.writeFileSync(D+'demo.html',`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bubble cluster, production</title>
<meta name="claude:search" content="Interactive WebGL demo: a cluster of glossy 3D soap bubbles in random sizes on a near-black page, each with a logo at its centre that pops on hover while a drawer with its title and subtitle drops from the top and pushes the bubbles down, with a color control panel beside them, or in a slide-down drawer on phones. People pick a preset, one color, a custom gradient or a soap rainbow, and tune brightness, bands, swirl and inner glow live. A small white character waits in its own bubble at the top and dives into the cluster on hover. Bubbles can be dragged and thrown. Also called a bubble color playground, packed circles or glass orbs.">
<style>
body{margin:0;background:#0b0b0c}
${fs.readFileSync(D+'playground.css','utf8')}</style></head><body>
<main class="playground" id="playground">
<div class="stage"><div class="bubbles" id="bubbles"></div></div>
<aside class="drawer" id="drawer" aria-label="Color controls">
<button class="handle" id="handle" type="button">Bubble color</button>
<div class="measure" id="measure" role="group" aria-label="Size bubbles by">
<button type="button" aria-pressed="true">Time</button>
<button type="button" aria-pressed="false">Token</button>
</div>
<div class="panel" id="panel"></div>
</aside>
</main>
<script>
{
${js}
// ---- page ----
let saved = {};
try { saved = JSON.parse(localStorage.getItem("bubble-color")) || {}; } catch {}
const scene = createBubbles(document.getElementById("bubbles"), items, { mascot, color: saved });
createColorPanel(document.getElementById("panel"), saved, (color) => {
  scene.setColor(color);
  try { localStorage.setItem("bubble-color", JSON.stringify(color)); } catch {}
});
createDrawer(...["playground", "drawer", "handle", "panel"].map((id) => document.getElementById(id)));
// Placeholder: both roll random sizes until there is real time and token data.
const measures = [...document.querySelectorAll("#measure button")];
for (const button of measures) {
  button.addEventListener("click", () => {
    for (const other of measures) other.setAttribute("aria-pressed", String(other === button));
    scene.shuffle();
  });
}
}
</script></body></html>
`);
