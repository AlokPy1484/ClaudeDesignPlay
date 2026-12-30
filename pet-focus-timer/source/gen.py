# Writes every artboard of the design into project/. Usage: python3 gen.py <project dir>
import json, sys, re
OUT=sys.argv[1].rstrip('/')+'/'
INK='#261A3B'
FF="Gabarito, 'Trebuchet MS', sans-serif"
FONT='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gabarito:wght@500;600;700;800&display=swap">'
def page(name,title,w,h,body,logic,props=None):
    p=dict(props or {}); p['$preview']={'width':w,'height':h}
    pj=json.dumps(p).replace('&','&amp;').replace("'",'&#39;')
    open(OUT+name+'.dc.html','w').write(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
<script src="./pet3d.js"></script>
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
PETS="const PETS = { dragon: { bg: '#FFC83D' }, fox: { bg: '#8AD2F2' }, cat: { bg: '#FFA9BC' }, bunny: { bg: '#FF8A6B' } };"
STG="const STAGES = [['Baby', 0], ['Little', 300], ['Kid', 900], ['Big', 2400], ['Grown', 6000]];"
FMT="const hm = (m) => { const h = Math.floor(m / 60), r = m % 60; return h ? (r ? h + 'h ' + r + 'm' : h + 'h') : r + 'm'; };"
FOODS="const FOODS = [[85, 'cake', 'a slice of cake'], [50, 'fish', 'grilled fish'], [25, 'rice', 'rice balls'], [0, 'berries', 'a bowl of berries']]; const foodFor = (m) => FOODS.find((f) => m >= f[0]);"
NOOP="(() => {})"
petprop={"pet":{"editor":"enum","options":["dragon","fox","cat","bunny"],"default":"dragon"}}
hid=lambda *k:{x:{"editor":None} for x in k}
DEV={'':dict(w=390,h=844,n='mobile'),'Pad':dict(w=834,h=1194,n='iPad'),'Lap':dict(w=1440,h=900,n='laptop')}
def root(d,bg,extra=''):
    size='width: 100%; min-height: 100vh;' if d=='Lap' else f"width: {DEV[d]['w']}px; height: {DEV[d]['h']}px;"
    return f'<div style="{size} box-sizing: border-box; position: relative; overflow: hidden; background: {bg}; color: {INK}; font-family: {FF}; {extra}">'
def btn(d,h=None):
    h=h or (60 if d=='' else 64)
    return f"border: 0; border-radius: {h//2}px; height: {h}px; flex: none; font: 700 {20 if d=='' else 22}px {FF}; cursor: pointer;"
def pet(w,attrs): return f'<dc-import name="Pet" {attrs} width="{w}px" hint-size="{w}px,{round(w*290/280)}px"></dc-import>'
def food(kind,s): return f'<dc-import name="Food" kind="{kind}" size="{s}px" hint-size="{s}px,{s}px"></dc-import>'
def nav(d,a):
    if d=='Lap': return f'<dc-import name="NavSide" active="{a}" on-tab="{{{{ onTab }}}}" hint-size="104px,900px"></dc-import>'
    return f'<div style="position: absolute; left: 0; right: 0; bottom: 0"><dc-import name="Nav" active="{a}" on-tab="{{{{ onTab }}}}" hint-size="100%,88px"></dc-import></div>'
FLAME='<svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><path d="M9 0 C10 5 17 7 17 13 C17 17 13 20 9 20 C5 20 1 17 1 13 C1 10 3 9 4 6 C6 8 9 6 9 0 Z" fill="#E03E22"></path></svg>'
STREAK=f'<div aria-label="6 day streak" style="height: 44px; padding: 0 16px; border-radius: 22px; background: #fff; color: {INK}; display: flex; align-items: center; gap: 8px; font-size: 18px; font-weight: 700; white-space: nowrap">{FLAME}6 days</div>'

# ---------- parts
v1=open('gen_v1.py').read()
flat=re.search(r"page\('Pet','Pet',280,290,'''(.*?)''','''(.*?)''',\{\*\*petprop",v1,re.S)
page('PetFlat','Flat pet, shown where 3D is unavailable',280,290,flat[1],flat[2],{**petprop,"stage":{"editor":"range","min":1,"max":5,"step":1,"default":2},**hid('mood','fit','width','silhouette')})
MOUNT='''
state = { failed: false };
box = (el) => { this.el = el; };
componentDidMount() { this.sync(); }
componentDidUpdate() { this.sync(); }
componentWillUnmount() { clearTimeout(this.wait); if (this.view) this.view.dispose(); }
sync() {
  if (!this.el || this.state.failed) return;
  if (!window.Pet3D) { clearTimeout(this.wait); this.wait = setTimeout(() => this.sync(), 60); return; }
  const o = this.options(), key = JSON.stringify(o);
  if (key === this.key) return;
  this.key = key;
  o.onFail = () => this.setState({ failed: true });
  if (this.view) this.view.set(o); else this.view = window.Pet3D.mount(this.el, o);
}
'''
page('Pet','3D pet',280,290,'''
<div role="img" aria-label="{{ label }}" style="position: relative; width: {{ width }}; aspect-ratio: 280 / 290">
<canvas ref="{{ box }}" width="784" height="812" style="position: absolute; left: -20%; top: -20%; width: 140%; height: 140%; pointer-events: none"></canvas>
<sc-if value="{{ failed }}" hint-placeholder-val="{{ false }}"><dc-import name="PetFlat" pet="{{ pet }}" stage="{{ stage }}" mood="{{ mood }}" fit="{{ fit }}" silhouette="{{ silhouette }}" width="{{ width }}" hint-size="280px,290px"></dc-import></sc-if>
</div>''',MOUNT+'''options() {
  const p = this.props;
  return { pet: p.pet ?? 'dragon', stage: Number(p.stage ?? 2), mood: p.mood ?? 'calm', fit: p.fit ?? true, animate: p.animate ?? false, set: p.set, bowl: p.bowl, count: p.count ?? 0, silhouette: p.silhouette };
}
renderVals() {
  const o = this.options();
  return { ...o, box: this.box, failed: this.state.failed, width: this.props.width ?? '280px', label: `${o.pet}, growth stage ${o.stage} of 5` };
}''',{**petprop,"stage":{"editor":"range","min":1,"max":5,"step":1,"default":2},"mood":{"editor":"enum","options":["calm","happy","sad"],"default":"calm"},"animate":{"editor":"boolean","default":False},**hid('fit','width','silhouette','set','bowl','count')})
page('Food','Food',96,96,'''
<canvas ref="{{ box }}" width="192" height="192" aria-hidden="true" style="display: block; width: {{ size }}; height: {{ size }}"></canvas>''',MOUNT+'''options() { return { food: this.props.kind ?? 'rice' }; }
renderVals() { return { box: this.box, size: this.props.size ?? '96px' }; }''',{"kind":{"editor":"enum","options":["berries","rice","fish","cake"],"default":"rice"},**hid('size')})
IC={'focus':('Focus','<circle cx="13" cy="14" r="9"></circle><path d="M13 9 V14 L16 16 M10 2 H16"></path>'),'grow':('Growth','<path d="M5 23 V3 M5 6 H11 M5 12 H9 M5 18 H11 M18 23 V8 M14 12 L18 7 L22 12"></path>'),'stats':('Stats','<path d="M5 22 V14 M13 22 V5 M21 22 V10"></path>')}
def tabs(st): return ''.join(f'''<button type="button" onClick="{{{{ {k} }}}}" aria-current="{{{{ {k}Cur }}}}" style="{st} height: 64px; border: 0; border-radius: 20px; background: none; color: {{{{ {k}C }}}}; font: 700 14px {FF}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; cursor: pointer"><svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ic}</svg>{l}</button>\n''' for k,(l,ic) in IC.items())
NAVJS=f'''
renderVals() {{
  const a = this.props.active ?? 'focus', go = this.props.onTab ?? {NOOP}, out = {{}};
  for (const k of ['focus', 'grow', 'stats']) {{ out[k] = () => go(k); out[k + 'C'] = a === k ? '{INK}' : '#6F6680'; out[k + 'Cur'] = a === k ? 'page' : 'false'; }}
  return out;
}}'''
np={"active":{"editor":"enum","options":["focus","grow","stats"],"default":"focus"},**hid('onTab')}
page('Nav','Tab bar',390,88,f'''<div style="width: 100%; height: 88px; box-sizing: border-box; padding: 6px 28px 18px; background: #fff; display: flex; justify-content: center; font-family: {FF}">
<div style="flex: 1; max-width: 480px; display: flex; gap: 8px">
{tabs('flex: 1;')}</div>
</div>''',NAVJS,np)
page('NavSide','Side bar',104,900,f'''<div style="width: 104px; min-height: 100vh; box-sizing: border-box; padding: 32px 12px; background: #fff; display: flex; flex-direction: column; justify-content: center; gap: 20px; font-family: {FF}">
{tabs('width: 80px;')}</div>''',NAVJS,np)

# ---------- Timer
def dial(D):
    k=D/320
    return f'''<div style="position: relative; width: {D}px; height: {D}px; flex: none">
<svg ref="{{{{ dial }}}}" viewBox="0 0 320 320" width="{D}" height="{D}" onPointerDown="{{{{ grab }}}}" onPointerMove="{{{{ drag }}}}" onPointerUp="{{{{ drop }}}}" onPointerCancel="{{{{ drop }}}}" role="img" aria-label="{{{{ dialLabel }}}}" style="display: block; touch-action: none; cursor: {{{{ cursor }}}}">
<circle cx="160" cy="160" r="124" fill="{{{{ disc }}}}"></circle>
<path d="M39 188 A124 124 0 0 0 281 188 A190 60 0 0 0 39 188 Z" fill="{{{{ floor }}}}"></path>
<circle cx="160" cy="160" r="142" fill="none" stroke="{{{{ track }}}}" stroke-width="16"></circle>
<circle cx="160" cy="160" r="142" fill="none" stroke="{{{{ ring }}}}" stroke-width="16" stroke-linecap="round" stroke-dasharray="{{{{ dash }}}}" transform="rotate(-90 160 160)"></circle>
<circle display="{{{{ knob }}}}" cx="{{{{ kx }}}}" cy="{{{{ ky }}}}" r="17" fill="#fff" stroke="{INK}" stroke-width="6"></circle>
</svg>
<div style="position: absolute; left: {round(14*k)}px; top: {round(-32*k)}px; pointer-events: none">{pet(round(292*k),'pet="{{ pet }}" stage="{{ stage }}" animate="{{ true }}" set="{{ set }}" bowl="{{ food }}" count="{{ count }}"')}</div>
</div>'''
def lamp(D,H,drop):  # lamp above the dial and its cone of light
    w=round(D*1.5); s=D/320
    return f'''<sc-if value="{{{{ run }}}}" hint-placeholder-val="{{{{ false }}}}"><svg width="{w}" height="{H}" viewBox="0 0 {w} {H}" aria-hidden="true" style="position: absolute; left: 50%; top: 0; margin-left: {-w//2}px; pointer-events: none; overflow: visible"><path d="M{w/2-40*s:.0f} {drop} L{-w*.12:.0f} {H} H{w*1.12:.0f} L{w/2+40*s:.0f} {drop} Z" fill="#2C2358"></path><path d="M{w/2} 0 V{drop-34*s:.0f}" stroke="#5A4E94" stroke-width="4"></path><g transform="translate({w/2-195*s:.1f} {drop-82*s:.1f}) scale({s:.3f})"><path d="M150 82 C152 58 170 46 195 46 C220 46 238 58 240 82 Z" fill="{{{{ petBg }}}}"></path><ellipse cx="195" cy="83" rx="22" ry="8" fill="#FFF6D6"></ellipse></g></svg></sc-if>'''
def pm(lab,sym,fn,s): return f'<button type="button" aria-label="{lab}" onClick="{{{{ {fn} }}}}" style="width: {s}px; height: {s}px; flex: none; border: 0; border-radius: {s//2}px; background: #fff; color: {INK}; font: 700 28px {FF}; cursor: pointer; visibility: {{{{ setVis }}}}">{sym}</button>'
CLOCK=lambda s:f'<div style="font-size: {s}px; line-height: 1; font-weight: 800; letter-spacing: -.02em; white-space: nowrap">{{{{ clock }}}}</div>'
def tagsrow(h): return f'''<div style="width: 100%; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">
<sc-for list="{{{{ tags }}}}" as="t" hint-placeholder-count="3"><button type="button" onClick="{{{{ t.pick }}}}" aria-pressed="{{{{ t.on }}}}" style="height: {h}px; border: 2px solid {INK}; border-radius: {h//2}px; background: {{{{ t.fill }}}}; color: {{{{ t.ink }}}}; font: 700 {17 if h<50 else 19}px {FF}; cursor: pointer">{{{{ t.name }}}}</button></sc-for>
</div>'''
def controls(d,fs):
    b=48 if d=='' else 56
    return f'''<sc-if value="{{{{ run }}}}" hint-placeholder-val="{{{{ false }}}}"><div style="font-size: {fs+2}px; line-height: 1.300; font-weight: 600; text-align: center; text-wrap: balance; max-width: {300 if d=='' else 380}px; min-height: {round((fs+2)*2.6)}px">{{{{ line }}}}</div><button type="button" onClick="{{{{ quit }}}}" style="{btn(d,52)} margin-top: {28 if d=='' else 40}px; width: 168px; background: transparent; color: #fff; box-shadow: inset 0 0 0 2px #8A7CC8; font-size: 18px">Give up</button></sc-if>
<sc-if value="{{{{ ready }}}}" hint-placeholder-val="{{{{ true }}}}"><div style="display: flex; align-items: center; justify-content: center; gap: 10px; font-size: {fs}px; font-weight: 600">{food('{{ food }}',40 if d=='' else 48)}<span>Cooks {{{{ foodName }}}} for {{{{ petName }}}}</span></div>
{tagsrow(b)}
<button type="button" onClick="{{{{ start }}}}" style="{btn(d)} width: 100%; background: {INK}; color: #fff">Start focusing</button></sc-if>'''
def name(fs): return f'<div style="visibility: {{{{ setVis }}}}"><h1 style="margin: 0; font-size: {fs}px; line-height: 1.050; font-weight: 800">{{{{ petName }}}}</h1><div style="font-size: {16 if fs<40 else 19}px; font-weight: 600">{{{{ stageLine }}}}</div></div>'
def timer(d):
    if d=='Lap':
        return f'''<div style="width: 100%; min-height: 100vh; box-sizing: border-box; position: relative; overflow: hidden; display: flex; background: {{{{ bg }}}}; color: {{{{ ink }}}}; font-family: {FF}">
<div style="visibility: {{{{ setVis }}}}">{nav(d,'focus')}</div>
<div style="flex: 1; min-width: 0; min-height: 700px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0 88px; padding: 0 56px; box-sizing: border-box">
<div style="position: relative; align-self: stretch; min-height: 700px; display: flex; align-items: center">{lamp(620,900,112)}{dial(620)}</div>
<div style="width: 400px; position: relative; display: flex; flex-direction: column; align-items: center; gap: 26px">
<div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px">{name(44)}<div style="visibility: {{{{ setVis }}}}">{STREAK}</div></div>
<div style="width: 100%; display: flex; align-items: center; justify-content: space-between">{pm('5 minutes less','−','less',56)}{CLOCK(104)}{pm('5 minutes more','+','more',56)}</div>
<div style="width: 100%; min-height: 216px; display: flex; flex-direction: column; align-items: center; gap: 22px">{controls(d,20)}</div>
</div>
</div>
</div>'''
    D,top,pad,cs,ct,bt,mw=(330,122,24,78,464,556,342) if d=='' else (580,128,48,136,722,872,540)
    W=DEV[d]['w']
    return f'''<div style="width: {W}px; height: {DEV[d]['h']}px; box-sizing: border-box; position: relative; overflow: hidden; background: {{{{ bg }}}}; color: {{{{ ink }}}}; font-family: {FF}">
{lamp(D,DEV[d]['h'],86 if d=='' else 96)}
<div style="position: absolute; left: {pad}px; right: {pad}px; top: {56 if d=='' else 48}px; display: flex; justify-content: space-between; align-items: center; visibility: {{{{ setVis }}}}">{name(30 if d=='' else 44)}{STREAK}</div>
<div style="position: absolute; left: {(W-D)//2}px; top: {top}px">{dial(D)}</div>
<div style="position: absolute; left: {(W-mw)//2}px; width: {mw}px; top: {ct}px; display: flex; align-items: center; justify-content: space-between">{pm('5 minutes less','−','less',52 if d=='' else 64)}{CLOCK(cs)}{pm('5 minutes more','+','more',52 if d=='' else 64)}</div>
<div style="position: absolute; left: {(W-mw)//2}px; width: {mw}px; top: {bt}px; display: flex; flex-direction: column; align-items: center; gap: {14 if d=='' else 18}px">{controls(d,18 if d=='' else 22)}</div>
<sc-if value="{{{{ ready }}}}" hint-placeholder-val="{{{{ true }}}}">{nav(d,'focus')}</sc-if>
</div>'''
TIMERJS=f'''
state = {{ min: Number(this.props.minutes ?? 25), tag: this.props.tag ?? 'Maths', run: this.props.mode === 'run', left: this.props.left ?? Number(this.props.minutes ?? 25) * 60 }};
dial = (el) => {{ this.el = el; }};
componentDidMount() {{ if (this.state.run && !this.props.hold) this.begin(); }}
componentWillUnmount() {{ clearInterval(this.clock); }}
setMin(m) {{ this.setState({{ min: Math.max(10, Math.min(120, Math.round(m / 5) * 5)) }}); }}
begin() {{
  clearInterval(this.clock);
  const {{ min, tag }} = this.state, t0 = Date.now(), speed = Number(this.props.speed ?? 100);
  this.setState({{ run: true, left: min * 60 }});
  this.clock = setInterval(() => {{
    const left = min * 60 - ((Date.now() - t0) / 1000) * speed;
    if (left > 0) {{ this.setState({{ left }}); return; }}
    clearInterval(this.clock);
    if (this.props.onDone) this.props.onDone(min, tag); else this.setState({{ run: false }});
  }}, 100);
}}
turn(e) {{
  const r = this.el.getBoundingClientRect();
  let a = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) / (2 * Math.PI);
  if (a < 0) a += 1;
  if (Math.abs(a * 120 - this.state.min) < 70) this.setMin(a * 120);
}}
renderVals() {{
  {PETS}
  {STG}
  {FOODS}
  const pet = this.props.pet ?? 'dragon', petName = this.props.petName ?? 'Ember', total = this.props.total ?? 880, {{ min, run, tag }} = this.state;
  const left = Math.max(0, Math.ceil(this.state.left)), done = run ? 1 - left / (min * 60) : 0, part = run ? done : min / 120;
  let s = 0; STAGES.forEach((x, i) => {{ if (total >= x[1]) s = i; }});
  const len = 2 * Math.PI * 142, a = part * 2 * Math.PI, f = foodFor(min), petBg = PETS[pet].bg;
  return {{
    pet, petName, petBg, run, ready: !run, set: run ? 'bowl' : '', stage: s + 1, stageLine: STAGES[s][0] + ' ' + pet,
    bg: run ? '#1D1640' : petBg, ink: run ? '#FFFFFF' : '{INK}', setVis: run ? 'hidden' : 'visible',
    disc: run ? '#3A2F70' : 'rgba(255,255,255,.42)', floor: run ? '#483B86' : 'rgba(255,255,255,.34)', track: run ? '#46397F' : 'rgba(38,26,59,.14)', ring: run ? petBg : '{INK}', knob: run ? 'none' : 'inline', cursor: run ? 'default' : 'grab',
    clock: run ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : min + ':00', dialLabel: run ? 'Time left' : 'Timer dial, drag to set the time',
    dash: `${{len * part}} ${{len}}`, kx: 160 + 142 * Math.sin(a), ky: 160 - 142 * Math.cos(a),
    food: f[1], foodName: f[2], count: Math.min(9, Math.floor(done * 9.001)),
    line: done < 0.34 ? `Phone down. ${{petName}} is waiting for dinner.` : done < 0.75 ? `The bowl is filling up. ${{petName}} can smell it.` : `Almost ready. Don't leave ${{petName}} now.`,
    dial: this.dial, grab: (e) => {{ if (run) return; this.on = true; try {{ e.currentTarget.setPointerCapture(e.pointerId); }} catch (x) {{}} this.turn(e); }},
    drag: (e) => {{ if (this.on) this.turn(e); }}, drop: () => {{ this.on = false; }},
    less: () => this.setMin(min - 5), more: () => this.setMin(min + 5), start: () => this.begin(),
    quit: () => {{ clearInterval(this.clock); if (this.props.onQuit) this.props.onQuit(min, tag); else this.setState({{ run: false }}); }},
    tags: ['Maths', 'Physics', 'Essay'].map((name) => ({{ name, on: name === tag, fill: name === tag ? '{INK}' : 'transparent', ink: name === tag ? '#fff' : '{INK}', pick: () => this.setState({{ tag: name }}) }})),
    onTab: this.props.onTab ?? {NOOP},
  }};
}}'''
tp={**petprop,"minutes":{"editor":"range","min":10,"max":120,"step":5,"default":25},"speed":{"editor":"enum","options":["1","20","100"],"default":"100"},**hid('total','petName','mode','left','hold','tag','onDone','onQuit','onTab')}

# ---------- screens with a picture and a panel
def split(d,bg,h1,decor,petw,petattrs,shift,feet,panel,ph,gap=18):
    W,H=DEV[d]['w'],DEV[d]['h']
    hs={'':44,'Pad':64,'Lap':72}[d]
    pic=f'''{decor}
<h1 style="margin: 0; position: absolute; left: {24 if d=='' else 56}px; right: 24px; top: {64 if d=='' else 60}px; max-width: {342 if d=='' else 620}px; font-size: {hs}px; line-height: 1; font-weight: 800; letter-spacing: -.02em; text-wrap: balance">{h1}</h1>
<div style="position: absolute; left: 50%; margin-left: {round(-petw*shift)}px; bottom: {feet}px">{pet(petw,petattrs)}</div>'''
    if d=='Lap':
        return root(d,bg,'display: flex; flex-wrap: wrap;')+f'''
<div style="flex: 1 1 560px; min-height: 700px; position: relative; overflow: hidden">
{pic}
</div>
<div style="flex: 0 1 500px; min-width: 320px; box-sizing: border-box; padding: 56px; background: #fff; display: flex; flex-direction: column; justify-content: center; gap: {gap+8}px">
{panel}
</div>
</div>'''
    return root(d,bg)+f'''
<div style="position: absolute; left: 0; right: 0; top: 0; height: {H-ph+30}px; overflow: hidden">
{pic}
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; box-sizing: border-box; height: {ph}px; padding: {24 if d=='' else 40}px 24px 28px; background: #fff; border-radius: 32px 32px 0 0; display: flex; justify-content: center">
<div style="width: 100%; max-width: 560px; display: flex; flex-direction: column; gap: {gap}px">
{panel}
</div>
</div>
</div>'''
HILL='<div style="position: absolute; left: -20%; width: 140%; height: 56%; bottom: -14%; border-radius: 50%; background: rgba(255,255,255,.38)"></div>'
RAYS='<div style="position: absolute; inset: 0; background: repeating-conic-gradient(from 4deg at 50% 62%, rgba(255,255,255,.32) 0deg 11deg, rgba(255,255,255,0) 11deg 24deg)"></div>'
def choose(d):
    th={'':84,'Pad':128,'Lap':156}[d]; tw={'':100,'Pad':140,'Lap':176}[d]
    panel=f'''<div style="display: grid; grid-template-columns: repeat({2 if d=='Lap' else 4}, minmax(0, 1fr)); gap: {10 if d=='' else 16}px">
<sc-for list="{{{{ options }}}}" as="o" hint-placeholder-count="4"><button type="button" onClick="{{{{ o.pick }}}}" aria-label="{{{{ o.label }}}}" aria-pressed="{{{{ o.on }}}}" style="height: {th}px; padding: 0; overflow: hidden; border: 0; border-radius: 22px; background: {{{{ o.bg }}}}; box-shadow: {{{{ o.ring }}}}; display: flex; align-items: flex-end; justify-content: center; cursor: pointer"><span style="display: block; flex: none">{pet(tw,'pet="{{ o.id }}" stage="{{ 1 }}"')}</span></button></sc-for>
</div>
<div style="display: flex; flex-direction: column; gap: 6px"><label for="petname" style="font-size: {15 if d=='' else 18}px; font-weight: 600">Give it a name</label>
<input id="petname" type="text" maxlength="12" value="{{{{ petName }}}}" onChange="{{{{ rename }}}}" style="height: {52 if d=='' else 60}px; box-sizing: border-box; width: 100%; border: 2px solid {INK}; border-radius: 18px; padding: 0 18px; font: 700 20px {FF}; color: {INK}; background: #fff"></div>
<button type="button" onClick="{{{{ onAdopt }}}}" style="{btn(d)} background: {INK}; color: #fff">Take {{{{ petName }}}} home</button>'''
    return split(d,'{{ bg }}','Who are you raising?',HILL,{'':430,'Pad':800,'Lap':860}[d],'pet="{{ pet }}" stage="{{ 1 }}" animate="{{ true }}"',.5,{'':34,'Pad':50,'Lap':70}[d],panel,{'':314,'Pad':410,'Lap':0}[d],18 if d=='' else 24)
CHOOSEJS=f'''
state = {{ pet: null, name: null }};
renderVals() {{
  {PETS}
  const NAMES = {{ dragon: 'Ember', fox: 'Maple', cat: 'Miso', bunny: 'Mochi' }};
  const pet = this.state.pet ?? this.props.pet ?? 'dragon', petName = this.state.name ?? NAMES[pet];
  return {{
    pet, petName, bg: PETS[pet].bg, rename: (e) => this.setState({{ name: e.target.value }}),
    onAdopt: () => (this.props.onAdopt ?? {NOOP})(pet, petName.trim() || NAMES[pet]),
    options: Object.keys(PETS).map((id) => ({{ id, bg: PETS[id].bg, on: id === pet, label: 'Choose the ' + id, ring: id === pet ? '0 0 0 3px #fff, 0 0 0 6px {INK}' : 'none', pick: () => this.setState({{ pet: id }}) }})),
  }};
}}'''
def two(d,a,fa,b,fb): return f'<div style="margin-top: {"12px" if d=="Lap" else "auto"}; display: flex; flex-direction: column; gap: 6px"><button type="button" onClick="{{{{ {fa} }}}}" style="{btn(d)} background: {INK}; color: #fff">{a}</button><button type="button" onClick="{{{{ {fb} }}}}" style="{btn(d,44)} background: none; color: {INK}; font-size: 17px">{b}</button></div>'
def fed(d):
    panel=f'''<div style="display: flex; flex-direction: column; gap: {10 if d=='' else 16}px">
<div style="font-size: {22 if d=='' else 28}px; line-height: 1.200; font-weight: 700">{{{{ ate }}}}</div>
<div style="height: 16px; border-radius: 8px; background: #E6E0EF; overflow: hidden"><div style="height: 16px; width: {{{{ pct }}}}; border-radius: 8px; background: {INK}"></div></div>
<div style="font-size: {16 if d=='' else 19}px; font-weight: 600; color: #5B4F70">{{{{ next }}}}</div>
</div>
{two(d,'Cook another meal','again','See how {{ petName }} has grown','grow')}'''
    return split(d,'{{ bg }}','{{ title }}',RAYS,{'':390,'Pad':740,'Lap':800}[d],'pet="{{ pet }}" stage="{{ stage }}" mood="happy" set="bowl" bowl="{{ food }}" count="{{ 3 }}"',.5,{'':78,'Pad':110,'Lap':110}[d],panel,{'':276,'Pad':340,'Lap':0}[d])
def gaveup(d):
    panel=f'''<div style="font-size: {20 if d=='' else 24}px; line-height: 1.350; font-weight: 600">{{{{ petName }}}} goes hungry this time, but keeps everything it has grown so far. Try a shorter meal?</div>
{two(d,'Cook berries in 10 minutes','retry','Not now','home')}'''
    return split(d,'#C9C2D6','Dinner got spilled',HILL,{'':350,'Pad':660,'Lap':720}[d],'pet="{{ pet }}" stage="{{ stage }}" mood="sad" set="spill" bowl="{{ food }}"',.64,{'':78,'Pad':110,'Lap':130}[d],panel,{'':268,'Pad':320,'Lap':0}[d])
def oldjs(n):
    t=re.search(r"page\('"+n+r"',.*?\n</div>''',f'''\n(.*?)''',\{",v1,re.S)[1]
    for k,v in (('{PETS}',PETS),('{STG}',STG),('{FMT}',FMT),('{FOODS}',FOODS),('{INK}',INK)): t=t.replace(k,v.replace('{','{{').replace('}','}}'))
    return t.replace('{{','{').replace('}}','}')
# ---------- Growth
GR={'':(596,400),'Pad':(850,720),'Lap':(690,560)}
def marks(L,fs,nw): return f'''<sc-for list="{{{{ marks }}}}" as="m" hint-placeholder-count="5"><div style="position: absolute; left: {L}px; right: 0; top: {{{{ m.top }}}}; height: 28px; display: flex; align-items: flex-end; gap: 6px; padding-left: 12px; box-sizing: border-box; border-bottom: 3px solid {{{{ m.c }}}}; font-size: {fs}px; line-height: 24px; font-weight: 700"><span style="width: {nw}px">{{{{ m.name }}}}</span><span style="font-weight: 600">{{{{ m.hours }}}}</span></div></sc-for>'''
def growth(d):
    fl,w=GR[d]; top=fl+16-round(w*278/280)
    if d=='Lap':
        return root(d,'{{ bg }}','display: flex;')+f'''
{nav(d,'grow')}
<div style="flex: 1; min-width: 0; position: relative; min-height: 900px; overflow: hidden">
<h1 style="margin: 0; position: absolute; left: 56px; top: 56px; font-size: 64px; line-height: 1; font-weight: 800; letter-spacing: -.02em">{{{{ headline }}}}</h1>
<div style="position: absolute; left: 56px; top: 130px; font-size: 22px; font-weight: 600">{{{{ sub }}}}</div>
{marks(56,18,64)}
<div style="position: absolute; left: 56px; top: 176px; width: 3px; height: {fl-176}px; background: {INK}"></div>
<div style="position: absolute; left: 0; right: 0; top: {fl}px; bottom: 0; background: #fff"></div>
<sc-for list="{{{{ row }}}}" as="p" hint-placeholder-count="5"><div style="position: absolute; left: {{{{ p.x }}}}; margin-left: {-w//2}px; top: {top}px; opacity: {{{{ p.o }}}}">{pet(w,'pet="{{ pet }}" stage="{{ p.stage }}" fit="{{ false }}" mood="{{ p.mood }}" silhouette="{{ p.flat }}"')}</div></sc-for>
<div style="position: absolute; left: 56px; right: 56px; top: {fl+76}px; display: flex; align-items: center; gap: 48px"><div style="font-size: 20px; font-weight: 600; color: #5B4F70">Meals so far</div><sc-for list="{{{{ meals }}}}" as="f" hint-placeholder-count="4"><div style="display: flex; align-items: center; gap: 12px; font-size: 32px; font-weight: 700">{food('{{ f.kind }}',72)}{{{{ f.n }}}}</div></sc-for></div>
</div>
</div>'''
    L=24 if d=='' else 56; fs=(40,18,16) if d=='' else (60,22,20); cx=250 if d=='' else 530
    return root(d,'{{ bg }}')+f'''
<h1 style="margin: 0; position: absolute; left: {L}px; top: 60px; font-size: {fs[0]}px; line-height: 1; font-weight: 800; letter-spacing: -.02em">{{{{ headline }}}}</h1>
<div style="position: absolute; left: {L}px; top: {68+fs[0]}px; font-size: {fs[1]}px; font-weight: 600">{{{{ sub }}}}</div>
{marks(L,fs[2],56 if d=='' else 72)}
<div style="position: absolute; left: {L}px; top: 170px; width: 3px; height: {fl-170}px; background: {INK}"></div>
<div style="position: absolute; left: 0; right: 0; top: {fl}px; bottom: 0; background: #fff"></div>
<div style="position: absolute; left: {cx-w//2}px; top: {top}px; opacity: .34">{pet(w,'pet="{{ pet }}" stage="{{ ghost }}" fit="{{ false }}" silhouette="#FFFFFF"')}</div>
<div style="position: absolute; left: {cx-w//2}px; top: {top}px">{pet(w,'pet="{{ pet }}" stage="{{ stage }}" fit="{{ false }}" mood="happy"')}</div>
<div style="position: absolute; left: {L}px; right: {L}px; top: {fl+(44 if d=='' else 72)}px; display: flex; flex-direction: column; gap: 8px">
<div style="font-size: {fs[2]}px; font-weight: 600; color: #5B4F70">Meals so far</div>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px"><sc-for list="{{{{ meals }}}}" as="f" hint-placeholder-count="4"><div style="display: flex; align-items: center; gap: 6px; font-size: {20 if d=='' else 28}px; font-weight: 700">{food('{{ f.kind }}',46 if d=='' else 72)}{{{{ f.n }}}}</div></sc-for></div>
</div>
{nav(d,'grow')}
</div>'''
def growthjs(d):
    fl,w=GR[d]
    return f'''
renderVals() {{
  {PETS}
  {STG}
  {FMT}
  const pet = this.props.pet ?? 'dragon', petName = this.props.petName ?? 'Ember', total = this.props.total ?? 880;
  let s = 0; STAGES.forEach((x, i) => {{ if (total >= x[1]) s = i; }});
  const tall = [99, 144, 196, 245, 302], nx = STAGES[s + 1], meals = this.props.meals ?? {{ berries: 7, rice: 18, fish: 5, cake: 1 }};
  return {{
    pet, bg: PETS[pet].bg, stage: s + 1, ghost: Math.min(5, s + 2), headline: `${{STAGES[s][0]}} ${{petName}}`,
    sub: nx ? `${{hm(nx[1] - total)}} of focus until ${{nx[0]}}` : 'Fully grown',
    marks: STAGES.map((x, i) => ({{ name: x[0], hours: x[1] ? x[1] / 60 + 'h' : 'Start', top: {fl} - tall[i] * {round(1.0*w/400,3)} - 28 + 'px', c: i <= s ? '{INK}' : 'rgba(38,26,59,.4)' }})),
    row: ['23%', '34%', '47%', '63%', '80.5%'].map((x, i) => ({{ x, stage: i + 1, mood: i === s ? 'happy' : 'calm', flat: i > s ? '#FFFFFF' : '', o: i > s ? 0.5 : 1 }})),
    meals: ['berries', 'rice', 'fish', 'cake'].map((kind) => ({{ kind, n: meals[kind] }})), onTab: this.props.onTab ?? {NOOP},
  }};
}}'''
# ---------- Stats
def stats(d):
    seg=f'''<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 26px; background: rgba(255,255,255,.5); width: 100%; max-width: {342 if d=='' else 380}px; box-sizing: border-box">
<sc-for list="{{{{ ranges }}}}" as="r" hint-placeholder-count="3"><button type="button" onClick="{{{{ r.pick }}}}" aria-pressed="{{{{ r.on }}}}" style="height: 44px; border: 0; border-radius: 22px; background: {{{{ r.fill }}}}; color: {{{{ r.ink }}}}; font: 700 17px {FF}; cursor: pointer">{{{{ r.name }}}}</button></sc-for>
</div>'''
    total=f'<div><h1 style="margin: 0; font-size: {56 if d=="" else 88}px; line-height: 1; font-weight: 800; letter-spacing: -.02em; white-space: nowrap">{{{{ sum }}}}</h1><div style="margin-top: 6px; font-size: {18 if d=="" else 22}px; font-weight: 600">{{{{ caption }}}}</div></div>'
    chart=f'''<div style="display: flex; align-items: flex-end; gap: {10 if d=='' else 20}px; height: {{{{ box }}}}">
<sc-for list="{{{{ bars }}}}" as="b" hint-placeholder-count="7"><div style="flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: {15 if d=='' else 18}px; font-weight: 700"><span>{{{{ b.v }}}}</span><div style="width: 100%; height: {{{{ b.h }}}}; border-radius: {12 if d=='' else 18}px; background: {{{{ b.fill }}}}"></div><span>{{{{ b.k }}}}</span></div></sc-for>
</div>'''
    f2,bh=(18,14) if d=='' else (22,18)
    subs=f'''<div style="display: flex; flex-direction: column; gap: {14 if d=='' else 26}px">
<sc-for list="{{{{ subjects }}}}" as="s" hint-placeholder-count="3"><div style="display: flex; flex-direction: column; gap: 6px"><div style="display: flex; justify-content: space-between; font-size: {f2}px; font-weight: 700"><span>{{{{ s.name }}}}</span><span>{{{{ s.t }}}}</span></div><div style="height: {bh}px; border-radius: 9px; background: #ECE7F3"><div style="height: {bh}px; width: {{{{ s.w }}}}; border-radius: 9px; background: {INK}"></div></div></div></sc-for>
</div>'''
    if d=='Lap': return root(d,'#fff','display: flex;')+f'''
{nav(d,'stats')}
<div style="flex: 1; min-width: 0; display: flex; flex-wrap: wrap">
<div style="flex: 2 1 560px; min-width: 0; min-height: 700px; box-sizing: border-box; padding: 56px; background: {{{{ bg }}}}; display: flex; flex-direction: column; justify-content: space-between; gap: 32px">
<div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 24px">{total}{seg}</div>
{chart}
</div>
<div style="flex: 1 1 360px; min-width: 0; box-sizing: border-box; padding: 56px; background: #fff; display: flex; flex-direction: column; justify-content: center">
{subs}
</div>
</div>
</div>'''
    p,hh=(24,520) if d=='' else (56,790)
    return root(d,'#fff')+f'''
<div style="position: absolute; left: 0; right: 0; top: 0; height: {hh}px; box-sizing: border-box; padding: 60px {p}px 24px; background: {{{{ bg }}}}; display: flex; flex-direction: column; gap: {22 if d=='' else 32}px">
{seg}
{total}
<div style="margin-top: auto">{chart}</div>
</div>
<div style="position: absolute; left: {p}px; right: {p}px; top: {hh+(24 if d=='' else 44)}px">
{subs}
</div>
{nav(d,'stats')}
</div>'''
def statsjs(d):
    H={'':186,'Pad':360,'Lap':440}[d]
    return oldjs('Stats').replace('* 186)',f'* {H})').replace('bg: PETS[',f"box: '{H+60}px', bg: PETS[",1)
# ---------- write per device
for d,v in DEV.items():
    W,H=v['w'],v['h']; n=v['n']; hs=f'hint-size="{"100%" if d=="Lap" else str(W)+"px"},{H}px"'
    page('Timer'+d,f'Timer page, {n}',W,H,timer(d),TIMERJS,tp)
    page('TimerRun'+d,f'Timer running, {n}',W,H,f'<dc-import name="Timer{d}" pet="{{{{ pet }}}}" mode="run" left="{{{{ 582 }}}}" hold="{{{{ true }}}}" {hs}></dc-import>',"renderVals() { return { pet: this.props.pet ?? 'dragon' }; }",petprop)
    page('Choose'+d,f'Choose your pet, {n}',W,H,choose(d),CHOOSEJS,{**petprop,**hid('onAdopt')})
    page('Fed'+d,f'Pet is fed, {n}',W,H,fed(d),oldjs('Fed'),{**petprop,**hid('petName','minutes','total','onAgain','onGrow')})
    page('GaveUp'+d,f'Gave up, {n}',W,H,gaveup(d),oldjs('GaveUp'),{**petprop,**hid('petName','stage','minutes','onRetry','onHome')})
    page('Growth'+d,f'Growth, {n}',W,H,growth(d),growthjs(d),{**petprop,**hid('petName','total','meals','onTab')})
    page('Stats'+d,f'Stats, {n}',W,H,stats(d),statsjs(d),{**petprop,**hid('extra','onTab')})
    c='pet="{{ pet }}" pet-name="{{ petName }}" stage="{{ stage }}" minutes="{{ minutes }}" total="{{ total }}"'
    def scr(flag,nm,at): return f'<sc-if value="{{{{ {flag} }}}}" hint-placeholder-val="{{{{ {"true" if flag=="isChoose" else "false"} }}}}"><dc-import name="{nm}{d}" {at} {hs}></dc-import></sc-if>'
    size='width: 100%; min-height: 100vh' if d=='Lap' else f'width: {W}px; height: {H}px; overflow: hidden'
    page('Main'+d,f'Playable prototype, {n}',W,H,f'''<div style="{size}; background: #fff">
{scr('isChoose','Choose','on-adopt="{{ adopt }}"')}
{scr('isHome','Timer',c+' speed="{{ speed }}" on-done="{{ done }}" on-quit="{{ quit }}" on-tab="{{ tab }}"')}
{scr('isRetry','Timer',c+' tag="{{ tag }}" speed="{{ speed }}" mode="run" on-done="{{ done }}" on-quit="{{ quit }}" on-tab="{{ tab }}"')}
{scr('isFed','Fed',c+' on-again="{{ home }}" on-grow="{{ goGrow }}"')}
{scr('isGaveUp','GaveUp',c+' on-retry="{{ retry }}" on-home="{{ home }}"')}
{scr('isGrow','Growth',c+' meals="{{ meals }}" on-tab="{{ tab }}"')}
{scr('isStats','Stats','pet="{{ pet }}" extra="{{ extra }}" on-tab="{{ tab }}"')}
</div>''','''
state = { screen: 'choose', pet: 'dragon', petName: 'Ember', minutes: 25, total: 880, tag: 'Maths', extra: {}, meals: { berries: 7, rice: 18, fish: 5, cake: 1 } };
renderVals() {
  const s = this.state, go = (screen, more) => this.setState({ screen, ...more }), is = (k) => s.screen === k;
  return {
    ...s, speed: this.props.speed ?? '100', stage: [0, 300, 900, 2400, 6000].filter((m) => s.total >= m).length,
    isChoose: is('choose'), isHome: is('home'), isRetry: is('retry'), isFed: is('fed'), isGaveUp: is('gaveup'), isGrow: is('grow'), isStats: is('stats'),
    adopt: (pet, petName) => go('home', { pet, petName }),
    done: (minutes, tag) => {
      const kind = minutes >= 85 ? 'cake' : minutes >= 50 ? 'fish' : minutes >= 25 ? 'rice' : 'berries';
      this.setState((p) => ({ screen: 'fed', minutes, tag, total: p.total + minutes, extra: { ...p.extra, [tag]: (p.extra[tag] ?? 0) + minutes }, meals: { ...p.meals, [kind]: p.meals[kind] + 1 } }));
    },
    quit: (minutes, tag) => go('gaveup', { minutes, tag }), retry: () => go('retry', { minutes: 10 }), home: () => go('home', { minutes: 25 }), goGrow: () => go('grow'),
    tab: (k) => (k === 'focus' ? go('home', { minutes: 25 }) : go(k)),
  };
}''',{"speed":{"editor":"enum","options":["1","20","100"],"default":"100"}})
# ---------- Lineup
rows=''
for k,bg,l in [('dragon','#FFC83D','Dragon'),('fox','#8AD2F2','Fox'),('cat','#FFA9BC','Cat'),('bunny','#FF8A6B','Bunny')]:
    cells=''.join(f'<div style="flex: none; width: {w}px; height: 260px; display: flex; align-items: flex-end; justify-content: center"><div style="flex: none">'+pet(250,f'pet="{k}" stage="{{{{ {i} }}}}" fit="{{{{ false }}}}"')+'</div></div>' for i,w in zip(range(1,6),[130,160,190,220,260]))
    rows+=f'<div style="background: {bg}; height: 290px; display: flex; align-items: flex-end; padding: 0 40px 14px; box-sizing: border-box"><h2 style="margin: 0; width: 180px; flex: none; align-self: center; font-size: 40px; font-weight: 800">{l}</h2>{cells}</div>\n'
heads=''.join(f'<div style="flex: none; width: {w}px; text-align: center"><b style="font-weight: 800">{n}</b> {h}</div>' for n,h,w in [('Baby','0h',130),('Little','5h',160),('Kid','15h',190),('Big','40h',220),('Grown','100h',260)])
page('Lineup','All pets and stages',1240,1230,f'''
<div style="width: 1240px; height: 1230px; box-sizing: border-box; background: #fff; color: {INK}; font-family: {FF}; overflow: hidden">
<div style="height: 70px; display: flex; align-items: center; padding: 0 40px 0 220px; font-size: 20px; font-weight: 600">{heads}</div>
{rows}</div>''','renderVals() { return {}; }')
# ---------- canvas
B={}
def put(f,x,y,w,h,pg,t,play=False,lap=False):
    B[f+'.dc.html']=dict(x=x,y=y,w=w,h=h,page=pg,title=t,**({'is_interactive':True} if play else {}),**({} if lap else {'radius':40} if pg in('timer','screens','pad') else {}))
x=0
for d,v in DEV.items():
    put('Timer'+d,x,0,v['w'],v['h'],'timer','Timer, '+v['n'],True,d=='Lap')
    put('TimerRun'+d,x,1314,v['w'],v['h'],'timer','Timer running, '+v['n'],False,d=='Lap'); x+=v['w']+120
for d,pg in (('','screens'),('Pad','pad'),('Lap','laptop')):
    v=DEV[d]
    for i,(s,t) in enumerate([('Main','Try it: playable prototype'),('Choose','Choose your pet'),('Fed','Pet is fed and grows'),('GaveUp','If you give up'),('Growth','Growth'),('Stats','Stats')]):
        c,r=(i,0) if d!='Lap' else (i%2,i//2)
        put(s+d,c*(v['w']+100),r*(v['h']+120),v['w'],v['h'],pg,t,s in('Main','Choose','Stats'),d=='Lap')
put('Lineup',0,0,1240,1230,'parts','Every pet, every stage')
for n,x,y,w,h,t in [('Pet',1360,0,280,290,'3D pet'),('PetFlat',1760,0,280,290,'Flat pet (backup)'),('Food',1360,410,96,96,'Food'),('Nav',1360,626,390,88,'Tab bar'),('NavSide',2160,0,104,900,'Side bar')]: put(n,x,y,w,h,'parts',t)
json.dump({"v":3,"createdOnFiles":{"v":1,"at":"2026-12-30T07:10:00Z"},"title":"Pet focus timer app","launch":{"view":"canvas","page":"timer"},"pages":[{"id":"timer","name":"Timer page"},{"id":"screens","name":"Mobile"},{"id":"pad","name":"iPad"},{"id":"laptop","name":"Laptop"},{"id":"parts","name":"Parts"}],"boards":B,"order":list(B),"notes":{},"designSystems":[]},open(OUT+'canvas.json','w'),indent=1)
