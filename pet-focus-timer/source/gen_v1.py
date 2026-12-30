import json
OUT='/tmp/w/root/project/'
FONT='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gabarito:wght@500;600;700;800&display=swap">'
INK='#261A3B'
def page(name,title,w,h,body,logic,props=None):
    p=dict(props or {}); p['$preview']={'width':w,'height':h}
    pj=json.dumps(p).replace('&','&amp;').replace("'",'&#39;')
    open(OUT+name+'.dc.html','w').write(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONT}
<style>
body{{margin:0}}
</style>
</helmet>
{body.strip()}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{pj}'>
class Component extends DCLogic {{
{logic.strip()}
}}
</script>
</body>
</html>
''')
PETS="const PETS = { dragon: { bg: '#FFC83D', kind: 'dragon' }, fox: { bg: '#8AD2F2', kind: 'fox' }, cat: { bg: '#FFA9BC', kind: 'cat' }, bunny: { bg: '#FF8A6B', kind: 'bunny' } };"
STG="const STAGES = [['Baby', 0], ['Little', 300], ['Kid', 900], ['Big', 2400], ['Grown', 6000]];"
FMT="const hm = (m) => { const h = Math.floor(m / 60), r = m % 60; return h ? (r ? h + 'h ' + r + 'm' : h + 'h') : r + 'm'; };"
petprop={"pet":{"editor":"enum","options":["dragon","fox","cat","bunny"],"default":"dragon"}}
ROOT=lambda bg,extra='':f'<div style="width: 390px; height: 844px; box-sizing: border-box; position: relative; overflow: hidden; background: {bg}; color: {INK}; font-family: Gabarito, \'Trebuchet MS\', sans-serif; {extra}">'
BTN=f"border: 0; border-radius: 30px; height: 60px; font: 700 20px Gabarito, 'Trebuchet MS', sans-serif; cursor: pointer;"
def pet(w,attrs): 
    h=round(w*290/280)
    return f'<dc-import name="Pet" {attrs} width="{w}px" hint-size="{w}px,{h}px"></dc-import>'

# ---------- Pet
page('Pet','Pet',280,290,'''
<div style="width: {{ width }}; aspect-ratio: 280 / 290; font-family: Gabarito, sans-serif">
<svg viewBox="-20 -50 280 290" width="100%" height="100%" role="img" aria-label="{{ label }}" style="display: block; overflow: visible">
<ellipse cx="120" cy="230" rx="{{ shW }}" ry="8" fill="#261A3B" opacity="{{ shO }}"></ellipse>
<g transform="{{ whole }}">
<g transform="{{ bodyT }}">
<g display="{{ dragon }}">
<g transform="{{ wingT }}">
<path d="M88 160 C62 128 34 118 14 122 C24 134 24 144 20 156 C32 154 40 160 42 172 C54 166 70 170 84 184 Z" fill="{{ wing }}"></path>
<path d="M152 160 C178 128 206 118 226 122 C216 134 216 144 220 156 C208 154 200 160 198 172 C186 166 170 170 156 184 Z" fill="{{ wingD }}"></path>
</g>
<path d="M150 214 C186 226 214 214 212 188 L200 192 L214 164 L232 188 L222 188 C224 226 186 240 150 226 Z" fill="{{ dark }}"></path>
</g>
<g display="{{ fox }}" transform="{{ tailT }}">
<path d="M146 220 C196 232 232 196 214 142 C208 160 190 160 176 174 C162 188 152 202 146 220 Z" fill="{{ dark }}"></path>
<path d="M214 142 C222 164 220 182 212 196 C206 184 196 178 186 166 C198 160 210 156 214 142 Z" fill="{{ belly }}"></path>
</g>
<g display="{{ cat }}" transform="{{ tailT }}">
<path d="M152 216 C196 226 208 198 198 176 C192 162 204 150 214 158" fill="none" stroke="{{ dark }}" stroke-width="16" stroke-linecap="round"></path>
</g>
<circle display="{{ bunny }}" cx="168" cy="204" r="18" fill="{{ dark }}"></circle>
<path d="M120 128 C158 128 172 172 169 204 C167 222 148 228 120 228 C92 228 73 222 71 204 C68 172 82 128 120 128 Z" fill="{{ body }}"></path>
<path d="M146 137 C166 156 171 184 169 204 C167 220 152 226 134 227.500 C156 212 160 170 146 137 Z" fill="{{ dark }}"></path>
<ellipse cx="118" cy="192" rx="30" ry="33" fill="{{ belly }}"></ellipse>
<g display="{{ dragon }}" fill="none" stroke="{{ bellyD }}" stroke-width="4" stroke-linecap="round"><path d="M97 180 Q118 187 139 180"></path><path d="M94 196 Q118 204 142 196"></path></g>
<path d="M88 160 C76 172 76 188 88 192 C97 194 100 180 98 168 Z" fill="{{ body }}" stroke="{{ dark }}" stroke-width="2.500"></path>
<path d="M152 160 C164 172 164 188 152 192 C143 194 140 180 142 168 Z" fill="{{ body }}" stroke="{{ dark }}" stroke-width="2.500"></path>
<ellipse cx="95" cy="224" rx="20" ry="10" fill="{{ body }}" stroke="{{ dark }}" stroke-width="2.500"></ellipse>
<ellipse cx="145" cy="224" rx="20" ry="10" fill="{{ body }}" stroke="{{ dark }}" stroke-width="2.500"></ellipse>
</g>
<g transform="{{ headT }}">
<g display="{{ dragon }}">
<g transform="{{ hornT }}"><path d="M86 62 C74 48 72 32 78 18 C88 30 100 40 106 54 Z" fill="#FFF1C9"></path><path d="M154 62 C166 48 168 32 162 18 C152 30 140 40 134 54 Z" fill="#E9D49A"></path></g>
<path d="M110 50 L120 28 L130 50 Z" fill="{{ wing }}" stroke="{{ wing }}" stroke-width="5" stroke-linejoin="round"></path>
<path d="M62 92 L38 80 L46 98 L38 114 L64 110 Z" fill="{{ wing }}" stroke="{{ wing }}" stroke-width="5" stroke-linejoin="round"></path>
<path d="M178 92 L202 80 L194 98 L202 114 L176 110 Z" fill="{{ wingD }}" stroke="{{ wingD }}" stroke-width="5" stroke-linejoin="round"></path>
</g>
<g display="{{ fox }}" stroke-linejoin="round" stroke-width="8">
<path d="M66 82 L62 20 L108 52 Z" fill="{{ body }}" stroke="{{ body }}"></path><path d="M174 82 L178 20 L132 52 Z" fill="{{ dark }}" stroke="{{ dark }}"></path>
<path d="M74 66 L72 36 L94 52 Z" fill="#4A2418"></path><path d="M166 66 L168 36 L146 52 Z" fill="#4A2418"></path>
</g>
<g display="{{ cat }}" stroke-linejoin="round" stroke-width="10">
<path d="M66 80 L68 32 L106 54 Z" fill="{{ body }}" stroke="{{ body }}"></path><path d="M174 80 L172 32 L134 54 Z" fill="{{ dark }}" stroke="{{ dark }}"></path>
<path d="M76 62 L77 44 L92 54 Z" fill="#FFA9BC"></path><path d="M164 62 L163 44 L148 54 Z" fill="#FFA9BC"></path>
</g>
<g display="{{ bunny }}" transform="{{ earT }}">
<path d="M88 64 C66 24 66 -24 84 -30 C104 -32 112 14 110 56 Z" fill="{{ body }}"></path><path d="M152 64 C174 24 174 -24 156 -30 C136 -32 128 14 130 56 Z" fill="{{ dark }}"></path>
<path d="M92 50 C80 18 80 -12 87 -16 C96 -16 102 18 102 48 Z" fill="#FFB3C1"></path><path d="M148 50 C160 18 160 -12 153 -16 C144 -16 138 18 138 48 Z" fill="#F298AA"></path>
</g>
<ellipse cx="120" cy="98" rx="62" ry="52" fill="{{ body }}"></ellipse>
<path d="M150 52.500 A62 52 0 0 1 140 147.200 A96 80 0 0 0 150 52.500 Z" fill="{{ dark }}"></path>
<g display="{{ fox }}" fill="{{ belly }}"><path d="M60 106 C74 98 96 102 108 112 C116 118 124 118 132 112 C144 102 166 98 180 106 C172 134 148 150 120 150 C92 150 68 134 60 106 Z"></path></g>
<g display="{{ cat }}"><path d="M120 48 V66 M104 50 L107 64 M136 50 L133 64" stroke="{{ dark }}" stroke-width="6" stroke-linecap="round" fill="none"></path><ellipse cx="120" cy="122" rx="26" ry="18" fill="{{ belly }}"></ellipse></g>
<ellipse display="{{ dragon }}" cx="120" cy="124" rx="38" ry="20" fill="{{ snout }}"></ellipse>
<g fill="{{ blush }}" opacity="{{ blushO }}"><ellipse cx="74" cy="118" rx="10" ry="6.500"></ellipse><ellipse cx="166" cy="118" rx="10" ry="6.500"></ellipse></g>
<g display="{{ open }}"><ellipse cx="92" cy="98" rx="9" ry="11.500" fill="{{ eye }}"></ellipse><ellipse cx="148" cy="98" rx="9" ry="11.500" fill="{{ eye }}"></ellipse><circle cx="89" cy="93.500" r="3.600" fill="#fff"></circle><circle cx="145" cy="93.500" r="3.600" fill="#fff"></circle></g>
<g display="{{ happy }}" fill="none" stroke="{{ eye }}" stroke-width="5.500" stroke-linecap="round"><path d="M82 101 Q92 88 102 101"></path><path d="M138 101 Q148 88 158 101"></path></g>
<g display="{{ blink }}" fill="none" stroke="{{ eye }}" stroke-width="5" stroke-linecap="round"><path d="M83 99 H101"></path><path d="M139 99 H157"></path></g>
<g display="{{ sad }}" fill="none" stroke="{{ eye }}" stroke-width="5" stroke-linecap="round"><path d="M80 82 L98 76"></path><path d="M160 82 L142 76"></path></g>
<g display="{{ nose }}"><path d="M113 113 H127 L120 121 Z" fill="{{ noseC }}" stroke="{{ noseC }}" stroke-width="3" stroke-linejoin="round"></path></g>
<g display="{{ dragon }}" fill="{{ dark }}"><circle cx="110" cy="116" r="3"></circle><circle cx="130" cy="116" r="3"></circle></g>
<path display="{{ smile }}" d="M108 126 Q114 134 120 126 Q126 134 132 126" fill="none" stroke="#261A3B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
<path display="{{ frown }}" d="M110 134 Q120 126 130 134" fill="none" stroke="#261A3B" stroke-width="4" stroke-linecap="round"></path>
<path display="{{ happy }}" d="M106 125 H134 Q132 142 120 142 Q108 142 106 125 Z" fill="#8E2140" stroke="#261A3B" stroke-width="3" stroke-linejoin="round"></path>
</g>
<g display="{{ scarf }}" transform="{{ scarfT }}"><path d="M150 146 L166 188 L148 192 L138 152 Z" fill="#B92C45"></path><path d="M78 136 Q120 164 162 136 L164 152 Q120 180 76 152 Z" fill="#E2415B"></path></g>
</g>
</svg>
</div>''','''
state = { shut: false };
componentDidMount() {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  this.timer = setInterval(() => {
    if (mq.matches) return;
    this.setState({ shut: true });
    this.reopen = setTimeout(() => this.setState({ shut: false }), 140);
  }, 3600);
}
componentWillUnmount() { clearInterval(this.timer); clearTimeout(this.reopen); }
renderVals() {
  const C = {
    dragon: { body: '#1FA593', dark: '#147E73', belly: '#FFF1C9', bellyD: '#E6CF90', snout: '#4CC0AE', wing: '#F2603F', wingD: '#CC4528', eye: '#261A3B' },
    fox: { body: '#EE6A2C', dark: '#C64D1A', belly: '#FFF7EC', eye: '#261A3B', noseC: '#261A3B' },
    cat: { body: '#66548A', dark: '#4A3A6B', belly: '#EFE6FA', eye: '#1B1130', noseC: '#FF8FA6' },
    bunny: { body: '#FFFFFF', dark: '#DCD3EA', belly: '#FFE6EA', eye: '#261A3B', noseC: '#F2738C' },
  };
  const kind = C[this.props.pet] ? this.props.pet : 'dragon';
  const flat = this.props.silhouette;
  const c = flat ? null : C[kind];
  const col = (k) => (flat ? flat : c[k] || c.body);
  const i = Math.min(5, Math.max(1, Number(this.props.stage ?? 2))) - 1;
  const fit = this.props.fit ?? true;
  const b = [0.55, 0.7, 0.85, 1, 1.12][i], h = [1, 1, 1, 0.95, 0.9][i];
  const t = (fit ? [0.88, 0.95, 1, 1.05, 1.1] : [0.5, 0.66, 0.82, 0.97, 1.15])[i];
  const g = [0.45, 0.7, 0.9, 1.05, 1.15][i];
  const mood = this.props.mood ?? 'calm';
  const on = (x) => (x ? 'inline' : 'none');
  const about = (x, y, s) => `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`;
  const drop = `translate(0 ${98 * (1 - b)})`;
  const shut = this.state.shut && mood !== 'happy';
  return {
    width: this.props.width ?? '280px',
    label: `${kind}, growth stage ${i + 1} of 5`,
    dragon: on(kind === 'dragon'), fox: on(kind === 'fox'), cat: on(kind === 'cat'), bunny: on(kind === 'bunny'),
    body: col('body'), dark: col('dark'), belly: col('belly'), bellyD: col('bellyD'), snout: col('snout'), wing: col('wing'), wingD: col('wingD'), eye: col('eye'), noseC: col('noseC'),
    whole: about(120, 228, t), bodyT: about(120, 228, b), headT: `${drop} ${about(120, 150, h)}`,
    wingT: about(120, 172, g), tailT: about(150, 216, Math.max(0.75, g)), hornT: about(120, 58, 0.55 + g * 0.45), earT: about(120, 60, 0.7 + g * 0.28),
    scarfT: `${drop}`, scarf: on(i >= 3 && !flat),
    shW: 66 * t * Math.max(0.8, b), shO: flat ? 0 : 0.16,
    open: on(!flat && !shut && mood !== 'happy'), blink: on(!flat && shut), happy: on(!flat && mood === 'happy'), sad: on(!flat && mood === 'sad'),
    blush: flat ? flat : '#FF7D8C', blushO: flat ? 0 : kind === 'dragon' ? 0.95 : 0.6,
    nose: on(!flat && kind !== 'dragon'), smile: on(!flat && mood === 'calm'), frown: on(!flat && mood === 'sad'),
  };
}''',{**petprop,"stage":{"editor":"range","min":1,"max":5,"step":1,"default":2},"mood":{"editor":"enum","options":["calm","happy","sad"],"default":"calm"},"fit":{"editor":"boolean","default":True},"width":{"editor":None},"silhouette":{"editor":None}})

# ---------- Food
page('Food','Food',96,96,'''
<div style="width: {{ size }}; height: {{ size }}">
<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true" style="display: block">
<g display="{{ berries }}"><path d="M24 16 C22 8 28 4 34 5 C34 12 30 16 24 16 Z" fill="#2E9E62"></path><circle cx="16" cy="28" r="11" fill="#5061E0"></circle><circle cx="33" cy="26" r="10" fill="#3D4CC4"></circle><circle cx="25" cy="36" r="10" fill="#6C7BF0"></circle><circle cx="13" cy="24" r="3" fill="#C3CBFF"></circle><circle cx="22" cy="33" r="2.500" fill="#DDE1FF"></circle></g>
<g display="{{ rice }}"><path d="M24 5 C30 5 44 30 44 37 C44 43 38 44 24 44 C10 44 4 43 4 37 C4 30 18 5 24 5 Z" fill="#fff" stroke="#CFC4E0" stroke-width="1.500"></path><path d="M29 8 C35 14 44 31 44 37 C44 43 38 44 27 44 C38 38 36 20 29 8 Z" fill="#E4DDF0"></path><path d="M16 29 H32 V44 H16 Z" fill="#2B2147"></path></g>
<g display="{{ fish }}"><path d="M34 24 L46 13 V35 Z" fill="#C43F50"></path><path d="M3 25 C8 12 26 9 38 24 C26 40 8 38 3 25 Z" fill="#F26D6D"></path><path d="M5 29 C14 34 28 32 38 24 C28 39 10 38 5 29 Z" fill="#D44F58"></path><path d="M18 18 L22 30 M25 18 L29 29" stroke="#FFD0C8" stroke-width="2.500" stroke-linecap="round"></path><circle cx="11" cy="22" r="2.500" fill="#261A3B"></circle></g>
<g display="{{ cake }}"><path d="M4 24 L38 10 C44 14 45 20 45 24 Z" fill="#FF9DB2"></path><path d="M4 24 H45 V41 H4 Z" fill="#FFE7A8"></path><path d="M4 31 H45 V35 H4 Z" fill="#FF7D98"></path><circle cx="33" cy="10" r="6" fill="#D92F4B"></circle><circle cx="31" cy="8" r="1.700" fill="#FFC4CE"></circle></g>
</svg>
</div>''','''
renderVals() {
  const k = this.props.kind ?? 'rice';
  const on = (x) => (k === x ? 'inline' : 'none');
  return { size: this.props.size ?? '96px', berries: on('berries'), rice: on('rice'), fish: on('fish'), cake: on('cake') };
}''',{"kind":{"editor":"enum","options":["berries","rice","fish","cake"],"default":"rice"},"size":{"editor":None}})

# ---------- Bowl
page('Bowl','Bowl',190,130,'''
<div style="width: 190px; height: 130px; position: relative">
<svg viewBox="0 0 190 130" width="190" height="130" aria-hidden="true" style="position: absolute; inset: 0"><ellipse cx="95" cy="80" rx="87" ry="14" fill="#8E2140"></ellipse></svg>
<sc-for list="{{ pieces }}" as="p" hint-placeholder-count="5"><div style="position: absolute; left: {{ p.x }}; top: {{ p.y }}"><dc-import name="Food" kind="{{ p.kind }}" size="44px" hint-size="44px,44px"></dc-import></div></sc-for>
<svg viewBox="0 0 190 130" width="190" height="130" aria-hidden="true" style="position: absolute; inset: 0"><path d="M8 80 A87 14 0 0 0 182 80 C180 108 158 126 132 128 H58 C32 126 10 108 8 80 Z" fill="#F2603F"></path><path d="M182 80 C180 108 158 126 132 128 H100 C140 124 158 108 162 89 C174 87 181 84 182 80 Z" fill="#CC4528"></path><path d="M24 100 C30 112 40 118 52 121" stroke="#FFA58C" stroke-width="5" stroke-linecap="round" fill="none"></path></svg>
</div>''','''
renderVals() {
  const at = [[52, 48], [86, 48], [20, 48], [120, 48], [68, 26], [36, 26], [102, 26], [52, 4], [86, 4]];
  const n = Math.max(0, Math.min(9, Number(this.props.count ?? 5)));
  return { pieces: at.slice(0, n).map(([x, y]) => ({ x: x + 'px', y: y + 'px', kind: this.props.kind ?? 'rice' })) };
}''',{"count":{"editor":"range","min":0,"max":9,"step":1,"default":5},"kind":{"editor":"enum","options":["berries","rice","fish","cake"],"default":"rice"}})

# ---------- Nav
def tab(k,label,ic): return f'''<button type="button" onClick="{{{{ {k} }}}}" aria-current="{{{{ {k}Cur }}}}" style="flex: 1; height: 64px; border: 0; background: none; color: {INK}; opacity: {{{{ {k}O }}}}; font: 700 14px Gabarito, 'Trebuchet MS', sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; cursor: pointer"><svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ic}</svg>{label}</button>'''
page('Nav','Tab bar',390,88,f'''
<div style="width: 390px; height: 88px; box-sizing: border-box; padding: 6px 28px 18px; background: #fff; display: flex; gap: 8px; font-family: Gabarito, 'Trebuchet MS', sans-serif">
{tab('focus','Focus','<circle cx="13" cy="14" r="9"></circle><path d="M13 9 V14 L16 16 M10 2 H16"></path>')}
{tab('grow','Growth','<path d="M5 23 V3 M5 6 H11 M5 12 H9 M5 18 H11 M18 23 V8 M14 12 L18 7 L22 12"></path>')}
{tab('stats','Stats','<path d="M5 22 V14 M13 22 V5 M21 22 V10"></path>')}
</div>''','''
renderVals() {
  const a = this.props.active ?? 'focus', go = this.props.onTab ?? (() => {}), out = {};
  for (const k of ['focus', 'grow', 'stats']) { out[k] = () => go(k); out[k + 'O'] = a === k ? 1 : 0.62; out[k + 'Cur'] = a === k ? 'page' : 'false'; }
  return out;
}''',{"active":{"editor":"enum","options":["focus","grow","stats"],"default":"focus"},"onTab":{"editor":None}})
NAV=lambda a:f'<div style="position: absolute; left: 0; bottom: 0"><dc-import name="Nav" active="{a}" on-tab="{{{{ onTab }}}}" hint-size="390px,88px"></dc-import></div>'

# ---------- Choose
page('Choose','Choose your pet',390,844,ROOT('{{ bg }}')+f'''
<h1 style="margin: 0; position: absolute; left: 24px; top: 64px; width: 330px; font-size: 44px; line-height: 1; font-weight: 800; letter-spacing: -.02em">Who are you raising?</h1>
<svg width="390" height="300" viewBox="0 0 390 300" aria-hidden="true" style="position: absolute; left: 0; top: 330px"><ellipse cx="195" cy="170" rx="270" ry="130" fill="#fff" opacity=".38"></ellipse></svg>
<div style="position: absolute; left: -25px; top: 92px">{pet(440,'pet="{{ pet }}" stage="{{ 1 }}" mood="calm"')}</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; box-sizing: border-box; height: 312px; padding: 24px 24px 32px; background: #fff; border-radius: 32px 32px 0 0; display: flex; flex-direction: column; gap: 18px">
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px">
<sc-for list="{{{{ options }}}}" as="o" hint-placeholder-count="4"><button type="button" onClick="{{{{ o.pick }}}}" aria-label="{{{{ o.label }}}}" aria-pressed="{{{{ o.on }}}}" style="height: 84px; padding: 0 0 12px; overflow: hidden; border: 0; border-radius: 22px; background: {{{{ o.bg }}}}; box-shadow: {{{{ o.ring }}}}; display: flex; align-items: center; justify-content: center; cursor: pointer"><dc-import name="Pet" pet="{{{{ o.id }}}}" stage="{{{{ 1 }}}}" width="96px" hint-size="96px,99px"></dc-import></button></sc-for>
</div>
<div style="display: flex; flex-direction: column; gap: 6px"><label for="petname" style="font-size: 15px; font-weight: 600">Give it a name</label>
<input id="petname" type="text" maxlength="12" value="{{{{ petName }}}}" onChange="{{{{ rename }}}}" style="height: 52px; box-sizing: border-box; border: 2px solid {INK}; border-radius: 18px; padding: 0 18px; font: 700 20px Gabarito, 'Trebuchet MS', sans-serif; color: {INK}; background: #fff"></div>
<button type="button" onClick="{{{{ onAdopt }}}}" style="{BTN} background: {INK}; color: #fff; flex: none">Take {{{{ petName }}}} home</button>
</div>
</div>''',PETS.join(['','']) and f'''
state = {{ pet: null, name: null }};
renderVals() {{
  {PETS}
  const NAMES = {{ dragon: 'Ember', fox: 'Maple', cat: 'Miso', bunny: 'Mochi' }};
  const pet = this.state.pet ?? this.props.pet ?? 'dragon';
  const petName = this.state.name ?? NAMES[pet];
  return {{
    pet, petName, bg: PETS[pet].bg,
    rename: (e) => this.setState({{ name: e.target.value }}),
    onAdopt: () => (this.props.onAdopt ?? (() => {{}}))(pet, petName.trim() || NAMES[pet]),
    options: Object.keys(PETS).map((id) => ({{ id, bg: PETS[id].bg, on: id === pet, label: 'Choose the ' + id, ring: id === pet ? '0 0 0 3px #fff, 0 0 0 6px {INK}' : 'none', pick: () => this.setState({{ pet: id }}) }})),
  }};
}}''',{**petprop,"onAdopt":{"editor":None}})

FOODS="const FOODS = [[85, 'cake', 'a slice of cake'], [50, 'fish', 'grilled fish'], [25, 'rice', 'rice balls'], [0, 'berries', 'a bowl of berries']]; const foodFor = (m) => FOODS.find((f) => m >= f[0]);"
FLAME=f'<svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><path d="M9 0 C10 5 17 7 17 13 C17 17 13 20 9 20 C5 20 1 17 1 13 C1 10 3 9 4 6 C6 8 9 6 9 0 Z" fill="#E03E22"></path></svg>'
# ---------- Home
page('Home','Set the timer',390,844,ROOT('{{ bg }}')+f'''
<div style="position: absolute; left: 24px; right: 24px; top: 56px; display: flex; justify-content: space-between; align-items: center">
<div><h1 style="margin: 0; font-size: 30px; line-height: 1.050; font-weight: 800">{{{{ petName }}}}</h1><div style="font-size: 16px; font-weight: 600">{{{{ stageLine }}}}</div></div>
<div aria-label="6 day streak" style="height: 44px; padding: 0 16px; border-radius: 22px; background: #fff; display: flex; align-items: center; gap: 8px; font-size: 18px; font-weight: 700">{FLAME}6 days</div>
</div>
<div style="position: absolute; left: 35px; top: 126px; width: 320px; height: 320px">
<svg ref="{{{{ dial }}}}" viewBox="0 0 320 320" width="320" height="320" onPointerDown="{{{{ grab }}}}" onPointerMove="{{{{ drag }}}}" onPointerUp="{{{{ drop }}}}" role="img" aria-label="Timer dial" style="display: block; touch-action: none; cursor: grab">
<circle cx="160" cy="160" r="122" fill="#fff" opacity=".45"></circle>
<circle cx="160" cy="160" r="142" fill="none" stroke="{INK}" stroke-opacity=".14" stroke-width="16"></circle>
<circle cx="160" cy="160" r="142" fill="none" stroke="{INK}" stroke-width="16" stroke-linecap="round" stroke-dasharray="{{{{ dash }}}}" transform="rotate(-90 160 160)"></circle>
<circle cx="{{{{ kx }}}}" cy="{{{{ ky }}}}" r="17" fill="#fff" stroke="{INK}" stroke-width="6"></circle>
</svg>
<div style="position: absolute; left: 20px; top: -14px; pointer-events: none">{pet(280,'pet="{{ pet }}" stage="{{ stage }}" mood="calm"')}</div>
</div>
<div style="position: absolute; left: 24px; right: 24px; top: 456px; display: flex; align-items: center; justify-content: space-between">
<button type="button" aria-label="5 minutes less" onClick="{{{{ less }}}}" style="width: 52px; height: 52px; border: 0; border-radius: 26px; background: #fff; color: {INK}; font: 700 28px Gabarito, sans-serif; cursor: pointer">−</button>
<div style="font-size: 78px; line-height: 1; font-weight: 800; letter-spacing: -.02em">{{{{ clock }}}}</div>
<button type="button" aria-label="5 minutes more" onClick="{{{{ more }}}}" style="width: 52px; height: 52px; border: 0; border-radius: 26px; background: #fff; color: {INK}; font: 700 28px Gabarito, sans-serif; cursor: pointer">+</button>
</div>
<div style="position: absolute; left: 0; right: 0; top: 544px; display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 18px; font-weight: 600"><dc-import name="Food" kind="{{{{ food }}}}" size="36px" hint-size="36px,36px"></dc-import><span>Cooks {{{{ foodName }}}} for {{{{ petName }}}}</span></div>
<div style="position: absolute; left: 24px; right: 24px; top: 600px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">
<sc-for list="{{{{ tags }}}}" as="t" hint-placeholder-count="3"><button type="button" onClick="{{{{ t.pick }}}}" aria-pressed="{{{{ t.on }}}}" style="height: 48px; border: 2px solid {INK}; border-radius: 24px; background: {{{{ t.fill }}}}; color: {{{{ t.ink }}}}; font: 700 17px Gabarito, 'Trebuchet MS', sans-serif; cursor: pointer">{{{{ t.name }}}}</button></sc-for>
</div>
<button type="button" onClick="{{{{ start }}}}" style="{BTN} position: absolute; left: 24px; right: 24px; top: 668px; width: 342px; background: {INK}; color: #fff">Start focusing</button>
{NAV('focus')}
</div>''',f'''
state = {{ min: Number(this.props.minutes ?? 25), tag: 'Maths' }};
dial = (el) => {{ this.el = el; }};
setMin(m) {{ this.setState({{ min: Math.max(10, Math.min(120, Math.round(m / 5) * 5)) }}); }}
turn(e) {{
  const r = this.el.getBoundingClientRect();
  let a = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) / (2 * Math.PI);
  if (a < 0) a += 1;
  const m = a * 120;
  if (Math.abs(m - this.state.min) < 70) this.setMin(m);
}}
renderVals() {{
  {PETS}
  {STG}
  {FOODS}
  const pet = this.props.pet ?? 'dragon', total = this.props.total ?? 880, m = this.state.min;
  let s = 0; STAGES.forEach((x, i) => {{ if (total >= x[1]) s = i; }});
  const len = 2 * Math.PI * 142, a = (m / 120) * 2 * Math.PI, f = foodFor(m);
  return {{
    pet, petName: this.props.petName ?? 'Ember', bg: PETS[pet].bg, stage: s + 1, stageLine: STAGES[s][0] + ' ' + pet,
    clock: m + ':00', dash: `${{(len * m) / 120}} ${{len}}`, kx: 160 + 142 * Math.sin(a), ky: 160 - 142 * Math.cos(a),
    food: f[1], foodName: f[2], dial: this.dial,
    grab: (e) => {{ this.on = true; try {{ e.currentTarget.setPointerCapture(e.pointerId); }} catch (x) {{}} this.turn(e); }},
    drag: (e) => {{ if (this.on) this.turn(e); }}, drop: () => {{ this.on = false; }},
    less: () => this.setMin(m - 5), more: () => this.setMin(m + 5),
    tags: ['Maths', 'Physics', 'Essay'].map((name) => ({{ name, on: name === this.state.tag, fill: name === this.state.tag ? '{INK}' : 'transparent', ink: name === this.state.tag ? '#fff' : '{INK}', pick: () => this.setState({{ tag: name }}) }})),
    start: () => (this.props.onStart ?? (() => {{}}))(m, this.state.tag), onTab: this.props.onTab ?? (() => {{}}),
  }};
}}''',{**petprop,"minutes":{"editor":"range","min":10,"max":120,"step":5,"default":25},"total":{"editor":None},"petName":{"editor":None},"onStart":{"editor":None},"onTab":{"editor":None}})

# ---------- Focus
page('Focus','Focusing',390,844,ROOT('#1D1640','color: #fff;')+f'''
<svg width="390" height="844" viewBox="0 0 390 844" aria-hidden="true" style="position: absolute; inset: 0"><path d="M195 0 L470 560 H-80 Z" fill="#2C2358"></path><path d="M0 560 H390 V844 H0 Z" fill="#150F31"></path><path d="M195 0 V46" stroke="#5A4E94" stroke-width="4"></path><path d="M150 82 C152 58 170 46 195 46 C220 46 238 58 240 82 Z" fill="{{{{ bg }}}}"></path><ellipse cx="195" cy="83" rx="22" ry="8" fill="#FFF6D6"></ellipse></svg>
<div style="position: absolute; left: 35px; top: 158px; width: 320px; height: 320px">
<svg viewBox="0 0 320 320" width="320" height="320" aria-hidden="true" style="display: block"><circle cx="160" cy="160" r="122" fill="#3A2F70"></circle><circle cx="160" cy="160" r="142" fill="none" stroke="#46397F" stroke-width="16"></circle><circle cx="160" cy="160" r="142" fill="none" stroke="{{{{ bg }}}}" stroke-width="16" stroke-linecap="round" stroke-dasharray="{{{{ dash }}}}" transform="rotate(-90 160 160)"></circle></svg>
<div style="position: absolute; left: 15px; top: -44px">{pet(290,'pet="{{ pet }}" stage="{{ stage }}" mood="calm"')}</div>
<div style="position: absolute; left: 65px; top: 176px"><dc-import name="Bowl" count="{{{{ count }}}}" kind="{{{{ food }}}}" hint-size="190px,130px"></dc-import></div>
</div>
<div style="position: absolute; left: 0; right: 0; top: 504px; text-align: center; font-size: 92px; line-height: 1; font-weight: 800; letter-spacing: -.02em">{{{{ clock }}}}</div>
<div style="position: absolute; left: 40px; right: 40px; top: 612px; text-align: center; font-size: 20px; line-height: 1.300; font-weight: 600; text-wrap: balance">{{{{ line }}}}</div>
<button type="button" onClick="{{{{ quit }}}}" style="{BTN} position: absolute; left: 115px; width: 160px; top: 740px; height: 52px; background: transparent; color: #fff; box-shadow: inset 0 0 0 2px #7A6CB8; font-size: 18px">Give up</button>
</div>''',f'''
renderVals() {{
  {PETS}
  {FOODS}
  const pet = this.props.pet ?? 'dragon', petName = this.props.petName ?? 'Ember', min = this.props.minutes ?? 25;
  const left = Math.max(0, Math.ceil(this.props.left ?? 582)), p = 1 - left / (min * 60), len = 2 * Math.PI * 142;
  const line = p < 0.34 ? `Phone down. ${{petName}} is waiting for dinner.` : p < 0.75 ? `The bowl is filling up. ${{petName}} can smell it.` : `Almost ready. Don't leave ${{petName}} now.`;
  return {{
    pet, bg: PETS[pet].bg, stage: this.props.stage ?? 2, food: foodFor(min)[1], count: Math.min(9, Math.floor(p * 9.001)),
    clock: Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), dash: `${{len * p}} ${{len}}`, line, quit: this.props.onQuit ?? (() => {{}}),
  }};
}}''',{**petprop,"stage":{"editor":None},"petName":{"editor":None},"minutes":{"editor":None},"left":{"editor":None},"onQuit":{"editor":None}})

# ---------- Fed
page('Fed','Pet is fed',390,844,ROOT('{{ bg }}')+f'''
<svg width="390" height="560" viewBox="0 0 390 560" aria-hidden="true" style="position: absolute; left: 0; top: 0"><g fill="#fff" opacity=".34"><path d="M195 330 L-60 180 V60 Z"></path><path d="M195 330 L20 -40 H140 Z"></path><path d="M195 330 L250 -40 H370 Z"></path><path d="M195 330 L450 60 V180 Z"></path><path d="M195 330 L450 330 V460 Z"></path><path d="M195 330 L-60 330 V460 Z"></path></g></svg>
<h1 style="margin: 0; position: absolute; left: 24px; right: 24px; top: 64px; text-align: center; font-size: 44px; line-height: 1; font-weight: 800; letter-spacing: -.02em; text-wrap: balance">{{{{ title }}}}</h1>
<div style="position: absolute; left: 25px; top: 122px">{pet(340,'pet="{{ pet }}" stage="{{ stage }}" mood="happy"')}</div>
<div style="position: absolute; left: 100px; top: 392px"><dc-import name="Bowl" count="{{{{ 2 }}}}" kind="{{{{ food }}}}" hint-size="190px,130px"></dc-import></div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; box-sizing: border-box; height: 304px; padding: 26px 24px 24px; background: #fff; border-radius: 32px 32px 0 0; display: flex; flex-direction: column; justify-content: space-between">
<div style="display: flex; flex-direction: column; gap: 10px">
<div style="font-size: 22px; line-height: 1.200; font-weight: 700">{{{{ ate }}}}</div>
<div style="height: 16px; border-radius: 8px; background: #E6E0EF; overflow: hidden"><div style="height: 16px; width: {{{{ pct }}}}; border-radius: 8px; background: {INK}"></div></div>
<div style="font-size: 16px; font-weight: 600; color: #5B4F70">{{{{ next }}}}</div>
</div>
<div style="display: flex; flex-direction: column; gap: 6px"><button type="button" onClick="{{{{ again }}}}" style="{BTN} background: {INK}; color: #fff">Cook another meal</button><button type="button" onClick="{{{{ grow }}}}" style="{BTN} height: 44px; background: none; color: {INK}; font-size: 17px">See how {{{{ petName }}}} has grown</button></div>
</div>
</div>''',f'''
renderVals() {{
  {PETS}
  {STG}
  {FOODS}
  {FMT}
  const pet = this.props.pet ?? 'dragon', petName = this.props.petName ?? 'Ember', min = this.props.minutes ?? 25, total = this.props.total ?? 905;
  const at = (t) => {{ let s = 0; STAGES.forEach((x, i) => {{ if (t >= x[1]) s = i; }}); return s; }};
  const s = at(total), grew = s > at(total - min), nx = STAGES[s + 1];
  const f = foodFor(min);
  return {{
    pet, petName, bg: PETS[pet].bg, stage: s + 1, food: f[1],
    title: grew ? `${{petName}} grew up!` : `${{petName}} is full`,
    ate: `${{min}} minutes cooked ${{f[2]}}`,
    pct: (nx ? Math.max(4, ((total - STAGES[s][1]) / (nx[1] - STAGES[s][1])) * 100) : 100) + '%',
    next: nx ? `${{STAGES[s][0]}} now. ${{hm(nx[1] - total)}} more until ${{nx[0]}}.` : 'Fully grown.',
    again: this.props.onAgain ?? (() => {{}}), grow: this.props.onGrow ?? (() => {{}}),
  }};
}}''',{**petprop,"petName":{"editor":None},"minutes":{"editor":None},"total":{"editor":None},"onAgain":{"editor":None},"onGrow":{"editor":None}})

# ---------- GaveUp
page('GaveUp','Gave up',390,844,ROOT('#C9C2D6')+f'''
<h1 style="margin: 0; position: absolute; left: 24px; right: 24px; top: 64px; font-size: 44px; line-height: 1; font-weight: 800; letter-spacing: -.02em">Dinner got spilled</h1>
<svg width="390" height="320" viewBox="0 0 390 320" aria-hidden="true" style="position: absolute; left: 0; top: 260px"><ellipse cx="195" cy="190" rx="280" ry="120" fill="#fff" opacity=".35"></ellipse></svg>
<div style="position: absolute; left: -36px; top: 122px">{pet(350,'pet="{{ pet }}" stage="{{ stage }}" mood="sad"')}</div>
<div style="position: absolute; left: 188px; top: 412px; transform: scaleY(-1)"><dc-import name="Bowl" count="{{{{ 0 }}}}" kind="{{{{ food }}}}" hint-size="190px,130px"></dc-import></div>
<div style="position: absolute; left: 150px; top: 500px; transform: rotate(-24deg)"><dc-import name="Food" kind="{{{{ food }}}}" size="44px" hint-size="44px,44px"></dc-import></div>
<div style="position: absolute; left: 228px; top: 512px; transform: rotate(78deg)"><dc-import name="Food" kind="{{{{ food }}}}" size="44px" hint-size="44px,44px"></dc-import></div>
<div style="position: absolute; left: 312px; top: 494px; transform: rotate(16deg)"><dc-import name="Food" kind="{{{{ food }}}}" size="44px" hint-size="44px,44px"></dc-import></div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; box-sizing: border-box; height: 268px; padding: 28px 24px 32px; background: #fff; border-radius: 32px 32px 0 0; display: flex; flex-direction: column; justify-content: space-between">
<div style="font-size: 20px; line-height: 1.350; font-weight: 600">{{{{ petName }}}} goes hungry this time, but keeps everything it has grown so far. Try a shorter meal?</div>
<div style="display: flex; flex-direction: column; gap: 6px"><button type="button" onClick="{{{{ retry }}}}" style="{BTN} background: {INK}; color: #fff">Cook berries in 10 minutes</button><button type="button" onClick="{{{{ home }}}}" style="{BTN} height: 44px; background: none; color: {INK}; font-size: 17px">Not now</button></div>
</div>
</div>''',f'''
renderVals() {{
  {FOODS}
  return {{ pet: this.props.pet ?? 'dragon', petName: this.props.petName ?? 'Ember', stage: this.props.stage ?? 2, food: foodFor(this.props.minutes ?? 25)[1], retry: this.props.onRetry ?? (() => {{}}), home: this.props.onHome ?? (() => {{}}) }};
}}''',{**petprop,"petName":{"editor":None},"stage":{"editor":None},"minutes":{"editor":None},"onRetry":{"editor":None},"onHome":{"editor":None}})

# ---------- Growth : floor at y=600, unit scale 400/280
page('Growth','Growth',390,844,ROOT('{{ bg }}')+f'''
<h1 style="margin: 0; position: absolute; left: 24px; top: 60px; font-size: 40px; line-height: 1; font-weight: 800; letter-spacing: -.02em">{{{{ headline }}}}</h1>
<div style="position: absolute; left: 24px; top: 108px; font-size: 18px; font-weight: 600">{{{{ sub }}}}</div>
<sc-for list="{{{{ marks }}}}" as="m" hint-placeholder-count="5"><div style="position: absolute; left: 24px; right: 0; top: {{{{ m.top }}}}; height: 24px; display: flex; align-items: flex-end; gap: 6px; padding-left: 12px; box-sizing: border-box; border-bottom: 3px solid {INK}; opacity: {{{{ m.o }}}}; font-size: 16px; line-height: 20px; font-weight: 700"><span style="width: 56px">{{{{ m.name }}}}</span><span style="font-weight: 600">{{{{ m.hours }}}}</span></div></sc-for>
<div style="position: absolute; left: 24px; top: 170px; width: 3px; height: 426px; background: {INK}"></div>
<div style="position: absolute; left: 0; right: 0; top: 596px; bottom: 0; background: #fff"></div>
<div style="position: absolute; left: 60px; top: 199px; opacity: .3">{pet(400,'pet="{{ pet }}" stage="{{ ghost }}" fit="{{ false }}" silhouette="#FFFFFF"')}</div>
<div style="position: absolute; left: 60px; top: 199px">{pet(400,'pet="{{ pet }}" stage="{{ stage }}" fit="{{ false }}" mood="happy"')}</div>
<div style="position: absolute; left: 24px; right: 24px; top: 638px; display: flex; flex-direction: column; gap: 8px">
<div style="font-size: 16px; font-weight: 600; color: #5B4F70">Meals so far</div>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px"><sc-for list="{{{{ meals }}}}" as="f" hint-placeholder-count="4"><div style="display: flex; align-items: center; gap: 6px; font-size: 20px; font-weight: 700"><dc-import name="Food" kind="{{{{ f.kind }}}}" size="40px" hint-size="40px,40px"></dc-import>{{{{ f.n }}}}</div></sc-for></div>
</div>
{NAV('grow')}
</div>''',f'''
renderVals() {{
  {PETS}
  {STG}
  {FMT}
  const pet = this.props.pet ?? 'dragon', petName = this.props.petName ?? 'Ember', total = this.props.total ?? 880;
  let s = 0; STAGES.forEach((x, i) => {{ if (total >= x[1]) s = i; }});
  const tall = [99, 144, 196, 245, 302], nx = STAGES[s + 1], meals = this.props.meals ?? {{ berries: 7, rice: 18, fish: 5, cake: 1 }};
  return {{
    pet, bg: PETS[pet].bg, stage: s + 1, ghost: Math.min(5, s + 2),
    headline: `${{STAGES[s][0]}} ${{petName}}`,
    sub: nx ? `${{hm(nx[1] - total)}} of focus until ${{nx[0]}}` : 'Fully grown',
    marks: STAGES.map((x, i) => ({{ name: x[0], hours: x[1] ? x[1] / 60 + 'h' : 'Start', top: 596 - tall[i] * 1.18 - 24 + 'px', o: i <= s ? 1 : 0.62 }})),
    meals: ['berries', 'rice', 'fish', 'cake'].map((kind) => ({{ kind, n: meals[kind] }})), onTab: this.props.onTab ?? (() => {{}}),
  }};
}}''',{**petprop,"petName":{"editor":None},"total":{"editor":None},"meals":{"editor":None},"onTab":{"editor":None}})

# ---------- Stats
page('Stats','Stats',390,844,ROOT('#fff')+f'''
<div style="position: absolute; left: 0; right: 0; top: 0; height: 520px; background: {{{{ bg }}}}"></div>
<div style="position: absolute; left: 24px; right: 24px; top: 60px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 26px; background: rgba(255,255,255,.5)">
<sc-for list="{{{{ ranges }}}}" as="r" hint-placeholder-count="3"><button type="button" onClick="{{{{ r.pick }}}}" aria-pressed="{{{{ r.on }}}}" style="height: 44px; border: 0; border-radius: 22px; background: {{{{ r.fill }}}}; color: {{{{ r.ink }}}}; font: 700 17px Gabarito, 'Trebuchet MS', sans-serif; cursor: pointer">{{{{ r.name }}}}</button></sc-for>
</div>
<div style="position: absolute; left: 24px; right: 24px; top: 134px"><h1 style="margin: 0; font-size: 56px; line-height: 1; font-weight: 800; letter-spacing: -.02em">{{{{ sum }}}}</h1><div style="margin-top: 6px; font-size: 18px; font-weight: 600">{{{{ caption }}}}</div></div>
<div style="position: absolute; left: 24px; right: 24px; top: 250px; height: 246px; display: flex; align-items: flex-end; gap: 10px">
<sc-for list="{{{{ bars }}}}" as="b" hint-placeholder-count="7"><div style="flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 15px; font-weight: 700"><span>{{{{ b.v }}}}</span><div style="width: 100%; height: {{{{ b.h }}}}; border-radius: 12px; background: {{{{ b.fill }}}}"></div><span>{{{{ b.k }}}}</span></div></sc-for>
</div>
<div style="position: absolute; left: 24px; right: 24px; top: 544px; display: flex; flex-direction: column; gap: 14px">
<sc-for list="{{{{ subjects }}}}" as="s" hint-placeholder-count="3"><div style="display: flex; flex-direction: column; gap: 6px"><div style="display: flex; justify-content: space-between; font-size: 18px; font-weight: 700"><span>{{{{ s.name }}}}</span><span>{{{{ s.t }}}}</span></div><div style="height: 14px; border-radius: 7px; background: #ECE7F3"><div style="height: 14px; width: {{{{ s.w }}}}; border-radius: 7px; background: {INK}"></div></div></div></sc-for>
</div>
{NAV('stats')}
</div>''',f'''
state = {{ range: 'Week' }};
renderVals() {{
  {PETS}
  {FMT}
  const extra = this.props.extra ?? {{}}, add = Object.values(extra).reduce((a, b) => a + b, 0);
  const D = {{
    Day: {{ cap: 'focused today', bars: [['Morning', 25], ['Noon', 0], ['Evening', 25 + add]], subj: {{ Maths: 0, Physics: 50, Essay: 0 }} }},
    Week: {{ cap: 'focused this week', bars: [['Mon', 75], ['Tue', 50], ['Wed', 100], ['Thu', 25], ['Fri', 90], ['Sat', 0], ['Sun', 50 + add]], subj: {{ Maths: 175, Physics: 125, Essay: 90 }} }},
    Month: {{ cap: 'focused this month', bars: [['Week 1', 60], ['Week 2', 130], ['Week 3', 300], ['Week 4', 390 + add]], subj: {{ Maths: 380, Physics: 290, Essay: 210 }} }},
  }};
  const r = this.state.range, d = D[r], max = Math.max(...d.bars.map((b) => b[1])), sum = d.bars.reduce((a, b) => a + b[1], 0);
  const subj = Object.keys(d.subj).map((name) => [name, d.subj[name] + (extra[name] ?? 0)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  return {{
    bg: PETS[this.props.pet ?? 'dragon'].bg, sum: hm(sum), caption: d.cap,
    ranges: Object.keys(D).map((name) => ({{ name, on: name === r, fill: name === r ? '{INK}' : 'transparent', ink: name === r ? '#fff' : '{INK}', pick: () => this.setState({{ range: name }}) }})),
    bars: d.bars.map(([k, v], i) => ({{ k, v: v ? (r === 'Month' ? hm(v) : v + 'm') : '', h: Math.max(6, (v / max) * 186) + 'px', fill: i === d.bars.length - 1 ? '{INK}' : 'rgba(255,255,255,.8)' }})),
    subjects: subj.map(([name, v]) => ({{ name, t: hm(v), w: (v / subj[0][1]) * 100 + '%' }})), onTab: this.props.onTab ?? (() => {{}}),
  }};
}}''',{**petprop,"extra":{"editor":None},"onTab":{"editor":None}})

# ---------- Main
def scr(flag,name,attrs): return f'<sc-if value="{{{{ {flag} }}}}" hint-placeholder-val="{{{{ {"true" if flag=="isChoose" else "false"} }}}}"><dc-import name="{name}" {attrs} hint-size="390px,844px"></dc-import></sc-if>'
c='pet="{{ pet }}" pet-name="{{ petName }}" stage="{{ stage }}" minutes="{{ minutes }}" total="{{ total }}"'
page('Main','Playable prototype',390,844,f'''
<div style="width: 390px; height: 844px; overflow: hidden; background: #fff">
{scr('isChoose','Choose','on-adopt="{{ adopt }}"')}
{scr('isHome','Home',c+' on-start="{{ start }}" on-tab="{{ tab }}"')}
{scr('isFocus','Focus',c+' left="{{ left }}" on-quit="{{ quit }}"')}
{scr('isFed','Fed',c+' on-again="{{ home }}" on-grow="{{ goGrow }}"')}
{scr('isGaveUp','GaveUp',c+' on-retry="{{ retry }}" on-home="{{ home }}"')}
{scr('isGrow','Growth',c+' meals="{{ meals }}" on-tab="{{ tab }}"')}
{scr('isStats','Stats','pet="{{ pet }}" extra="{{ extra }}" on-tab="{{ tab }}"')}
</div>''','''
state = { screen: 'choose', pet: 'dragon', petName: 'Ember', minutes: 25, left: 1500, total: 880, tag: 'Maths', extra: {}, meals: { berries: 7, rice: 18, fish: 5, cake: 1 } };
componentWillUnmount() { clearInterval(this.clock); }
begin(minutes, tag) {
  clearInterval(this.clock);
  const t0 = Date.now(), speed = Number(this.props.speed ?? 100);
  this.setState({ screen: 'focus', minutes, tag, left: minutes * 60 });
  this.clock = setInterval(() => {
    const left = minutes * 60 - ((Date.now() - t0) / 1000) * speed;
    if (left > 0) { this.setState({ left }); return; }
    clearInterval(this.clock);
    const kind = minutes >= 85 ? 'cake' : minutes >= 50 ? 'fish' : minutes >= 25 ? 'rice' : 'berries';
    this.setState((s) => ({ screen: 'fed', left: 0, total: s.total + minutes, extra: { ...s.extra, [tag]: (s.extra[tag] ?? 0) + minutes }, meals: { ...s.meals, [kind]: s.meals[kind] + 1 } }));
  }, 100);
}
renderVals() {
  const s = this.state, go = (screen) => { clearInterval(this.clock); this.setState({ screen }); };
  const is = (k) => s.screen === k;
  return {
    ...s, stage: [0, 300, 900, 2400, 6000].filter((m) => s.total >= m).length,
    isChoose: is('choose'), isHome: is('home'), isFocus: is('focus'), isFed: is('fed'), isGaveUp: is('gaveup'), isGrow: is('grow'), isStats: is('stats'),
    adopt: (pet, petName) => this.setState({ pet, petName, screen: 'home' }),
    start: (m, tag) => this.begin(m, tag), retry: () => this.begin(10, s.tag),
    quit: () => go('gaveup'), home: () => go('home'), goGrow: () => go('grow'), tab: (k) => go(k === 'focus' ? 'home' : k),
  };
}''',{"speed":{"editor":"enum","options":["1","20","100"],"default":"100"}})

# ---------- Lineup
rows=''
for k,bg,l in [('dragon','#FFC83D','Dragon'),('fox','#8AD2F2','Fox'),('cat','#FFA9BC','Cat'),('bunny','#FF8A6B','Bunny')]:
    cells=''.join(f'<div style="flex: none; width: {w}px; height: 260px; display: flex; align-items: flex-end; justify-content: center"><div style="flex: none">{pet(250,f"pet=%s{k}%s stage=%s{{{{ {i} }}}}%s fit=%s{{{{ false }}}}%s"%(chr(34),)*1 if False else f"pet={chr(34)}{k}{chr(34)} stage={chr(34)}{{{{ {i} }}}}{chr(34)} fit={chr(34)}{{{{ false }}}}{chr(34)}")}</div></div>' for i,w in zip(range(1,6),[130,160,190,220,260]))
    rows+=f'<div style="background: {bg}; height: 290px; display: flex; align-items: flex-end; padding: 0 40px 14px; box-sizing: border-box"><h2 style="margin: 0; width: 180px; flex: none; align-self: center; font-size: 40px; font-weight: 800">{l}</h2>{cells}</div>\n'
heads=''.join(f'<div style="flex: none; width: {w}px; text-align: center"><b style="font-weight: 800">{n}</b> {h}</div>' for n,h,w in [('Baby','0h',130),('Little','5h',160),('Kid','15h',190),('Big','40h',220),('Grown','100h',260)])
page('Lineup','All pets and stages',1240,1230,f'''
<div style="width: 1240px; height: 1230px; box-sizing: border-box; background: #fff; color: {INK}; font-family: Gabarito, 'Trebuchet MS', sans-serif; overflow: hidden">
<div style="height: 70px; display: flex; align-items: center; padding: 0 40px 0 220px; font-size: 20px; font-weight: 600">{heads}</div>
{rows}</div>''','renderVals() { return {}; }')

scr=['Choose','Home','Focus','Fed','GaveUp','Growth','Stats']
T={'Main':'Try it: playable prototype','Choose':'1 Choose your pet','Home':'2 Set the timer','Focus':'3 Focus cooks the meal','Fed':'4 Pet is fed and grows','GaveUp':'5 If you give up','Growth':'6 Growth','Stats':'7 Stats','Lineup':'Every pet, every stage','Pet':'Pet','Food':'Food','Bowl':'Bowl','Nav':'Tab bar'}
B={'Main.dc.html':dict(x=0,y=0,w=390,h=844,is_interactive=True,page='screens',radius=40)}
for i,s in enumerate(scr): B[s+'.dc.html']=dict(x=550+i*470,y=0,w=390,h=844,page='screens',radius=40,**({'is_interactive':True} if s in('Choose','Home','Stats') else {}))
B['Lineup.dc.html']=dict(x=550,y=964,w=1240,h=1230,page='screens')
x=0
for n,w,h in [('Pet',280,290),('Food',96,96),('Bowl',190,130),('Nav',390,88)]:
    B[n+'.dc.html']=dict(x=x,y=0,w=w,h=h,page='parts'); x+=w+120
for k in B: B[k]['title']=T[k[:-8]]
json.dump({"v":3,"createdOnFiles":{"v":1,"at":"2026-12-30T07:10:00Z"},"title":"Pet focus timer app","launch":{"view":"canvas","page":"screens"},"pages":[{"id":"screens","name":"Screens"},{"id":"parts","name":"Parts"}],"boards":B,"order":list(B),"notes":{},"designSystems":[]},open(OUT+'canvas.json','w'),indent=1)
