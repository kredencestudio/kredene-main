/* Kredence custom cursor
   <script src="/kredence-cursor.js" data-style="blob" defer></script>
   data-style: blob (glass arrow, melts when shaken, becomes a viewfinder on links) | sticker | marker | rajma | frame
   Add data-cursor="your words" to any element for a hover label.
   Switch from code: KredenceCursor.set('marker') or KredenceCursor.off() */
(() => {
  if (window.KredenceCursor) return;
  const TEAL = '#64becf', INK = '#363636', PAPER = '#faf9f6';
  const start = document.currentScript?.dataset.style || 'blob';
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const TARGET = 'a,button,[role=button],summary,label,select,[data-cursor]';
  // Places where the browser's own cursor must stay
  const NATIVE = 'iframe,dialog:modal,[popover]';
  const TYPING = 'input:not([type=button],[type=submit],[type=reset],[type=checkbox],[type=radio],[type=range],[type=color],[type=file]),textarea,[contenteditable=""],[contenteditable=true]';

  // Each picture is drawn with the exact click point at 0,0
  const arrow = 'M0 0v29l8-7 5.500 12 6.500-3-5.500-11.500H25z';
  const art = {
    blob: `<g class="kc-dot"><circle r="3.500" fill="${PAPER}"/><circle r="2.2" fill="${INK}"/></g>`,
    sticker: `<path d="${arrow}" transform="scale(.78)" fill="${PAPER}" stroke="${PAPER}" stroke-width="7" stroke-linejoin="round"/><path class="kc-fill" d="${arrow}" transform="scale(.78)" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/>`,
    marker: `<g transform="scale(.8)" stroke-linejoin="round"><path d="M0 0l4-13L27-36l11 11L13-3z" fill="${PAPER}" stroke="${PAPER}" stroke-width="6"/><path d="M4-13L27-36l11 11L13-3z" fill="${PAPER}" stroke="${INK}" stroke-width="2.500"/><path d="M20-29l7-7 11 11-7 7z" fill="${TEAL}" stroke="${INK}" stroke-width="2.500"/><path d="M0 0l4-13 9 10z" fill="${INK}"/></g>`,
    rajma: `<path d="${arrow}" transform="scale(.68)" fill="${INK}" stroke="${PAPER}" stroke-width="3" stroke-linejoin="round"/>`,
    frame: `<circle r="3.500" fill="${PAPER}"/><circle r="2.2" fill="${INK}"/>`
  };
  // Outline of the soft arrow, measured from its middle, pointing right
  const SHAPE = [336,0,317,43,282,75,243,101,201,124,159,146,116,167,73,187,30,208,-13,227,-57,246,-102,262,-147,276,-194,281,-239,268,-257,225,-248,178,-230,134,-211,91,-193,47,-184,0,-193,-47,-211,-91,-230,-134,-248,-178,-257,-225,-239,-268,-194,-281,-147,-276,-102,-262,-57,-246,-13,-227,30,-208,73,-187,116,-167,159,-146,201,-124,243,-101,282,-75,317,-43];
  const TIP = SHAPE[0], SIZE = .036, TURN = Math.PI * 1.25, BLOB = 16;
  const bean = `<path d="M-19 6C-22-9-8-19 4-16c8 2 8-5 15-3 10 3 8 21-2 29C5 20-16 20-19 6z" fill="${TEAL}" stroke="${PAPER}" stroke-width="6"/><path d="M-19 6C-22-9-8-19 4-16c8 2 8-5 15-3 10 3 8 21-2 29C5 20-16 20-19 6z" fill="${TEAL}" stroke="${INK}" stroke-width="2.500"/><g fill="${INK}"><circle cx="-4" cy="-2" r="2.600"/><circle cx="9" cy="-5" r="2.600"/></g><path class="kc-smile" d="M-1 5q6 3 9-3" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/><path class="kc-laugh" d="M-3 3q8 12 14-3z" fill="${INK}"/>`;

  const css = document.createElement('style');
  css.textContent = `
html.kc,html.kc *{cursor:none!important}
html.kc :is(${TYPING}){cursor:text!important}
.kc-box,.kc-box *{pointer-events:none;box-sizing:border-box}
.kc-box{position:fixed;inset:0;z-index:2147483647;overflow:hidden;opacity:0}
.kc-box.on{opacity:1}
.kc-box canvas{position:absolute;inset:0;width:100%;height:100%}
.kc-at{position:absolute;left:0;top:0;width:0;height:0}
.kc-at>svg{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;transform-origin:0 0;transition:transform .16s cubic-bezier(.3,1.600,.5,1)}
.kc-fill{fill:${INK};transition:fill .12s}
.kc-hot .kc-fill{fill:${TEAL}}
.kc-hot .kc-tip>svg{transform:rotate(-10deg) scale(1.120)}
.kc-glass{position:absolute;left:-48px;top:-48px;width:96px;height:96px}
.kc-lens{position:absolute;inset:0;-webkit-backdrop-filter:blur(1.500px) saturate(1.350);backdrop-filter:blur(1.500px) saturate(1.350)}
.kc-bend .kc-lens{-webkit-backdrop-filter:none;backdrop-filter:url(#kc-refract)}
.kc-flat .kc-lens{background:rgb(100 190 207/.5)}
.kc-glass canvas{position:absolute;inset:0;width:96px;height:96px}
.kc-maps{position:absolute;width:0;height:0}
.kc-dot{transform:scale(0);transition:transform .16s}
.kc-hot .kc-dot{transform:scale(1)}
.kc-hot .kc-tip>svg:has(.kc-dot){transform:none}
.kc-down .kc-tip>svg,.kc-down .kc-tip>svg.kc-none{transform:scale(.84)}
.kc-laugh,.kc-hot .kc-smile{display:none}
.kc-hot .kc-laugh{display:inline}
.kc-label{position:absolute;left:0;top:0;padding:4px 11px;border:2px solid ${INK};border-radius:99px;background:${PAPER};color:${INK};font-size:13px;font-weight:600;line-height:1.3;white-space:nowrap}
.kc-label[hidden]{display:none}
.kc-ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.kc-ring path{fill:none;stroke:${INK};stroke-width:3.500;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:0;animation:kc-draw .38s ease-out}
.kc-ring .kc-edge{stroke:${PAPER};stroke-width:8}
@keyframes kc-draw{from{stroke-dashoffset:1}}
.kc-view{position:absolute;left:0;top:0;filter:drop-shadow(1.5px 0 0 ${PAPER}) drop-shadow(-1.5px 0 0 ${PAPER}) drop-shadow(0 1.5px 0 ${PAPER}) drop-shadow(0 -1.5px 0 ${PAPER})}
.kc-view b{position:absolute;width:12px;height:12px;border:0 solid ${INK}}
.kc-view b:nth-of-type(1){left:0;top:0;border-width:3px 0 0 3px}
.kc-view b:nth-of-type(2){right:0;top:0;border-width:3px 3px 0 0}
.kc-view b:nth-of-type(3){right:0;bottom:0;border-width:0 3px 3px 0}
.kc-view b:nth-of-type(4){left:0;bottom:0;border-width:0 0 3px 3px}
.kc-view.kc-onlink{opacity:0;transition:opacity .16s}
.kc-hot .kc-view.kc-onlink{opacity:1}
.kc-view u{position:absolute;inset:0;background:${PAPER};opacity:0}
.kc-view.snap u{animation:kc-flash .3s ease-out}
@keyframes kc-flash{from{opacity:.75}}
@media (prefers-reduced-motion:reduce){.kc-box *{animation:none!important;transition:none!important}}
@media print{.kc-box{display:none}}`;

  let box, canvas, pen, tip, tag, ring, pal, view;
  let style = null, target = null, shown = false, frame = 0, last = 0, awake = 0;
  let x = 0, y = 0, labelX = 0, labelY = 0, palX = 0, palY = 0, palVX = 0, palVY = 0;
  let v = { x: 0, y: 0, w: 34, h: 34 };
  let gl = null, spots = null, light = {}, gone = 0;
  let under = null, shake = 0, melt = 0, meltV = 0, flowX = 0, flowY = 0;
  let turnX = { dir: 0, run: 0, t: 0 }, turnY = { dir: 0, run: 0, t: 0 };
  let line = [], grains = [], walked = 0;

  const move = (el, a, b, more = '') => { el.style.transform = `translate(${a}px,${b}px)${more}`; };

  function build() {
    document.head.append(css);
    box = document.createElement('div');
    box.className = 'kc-box';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<canvas></canvas><svg class="kc-ring"></svg><div class="kc-view"><u></u><b></b><b></b><b></b><b></b></div><div class="kc-at kc-pal"></div><div class="kc-label" hidden></div><div class="kc-at kc-tip"></div>';
    canvas = box.querySelector('canvas');
    pen = canvas.getContext('2d');
    ring = box.querySelector('.kc-ring');
    view = box.querySelector('.kc-view');
    pal = box.querySelector('.kc-pal');
    tag = box.querySelector('.kc-label');
    tip = box.querySelector('.kc-tip');
    document.body.append(box);
    size();
  }

  function size() {
    if (!canvas) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * d;
    canvas.height = innerHeight * d;
    pen.setTransform(d, 0, 0, d, 0, 0);
  }

  function set(next) {
    if (!art[next]) return;
    style = next;
    if (!mouse.matches) return;
    if (!box) build();
    if (!box.isConnected) document.body.append(box);
    tip.innerHTML = (next === 'blob' ? '<div class="kc-glass"><div class="kc-lens"></div></div>' : '') + `<svg>${art[next]}</svg>`;
    if (next === 'blob') pour();
    pal.innerHTML = next === 'rajma' ? `<svg>${bean}</svg>` : '';
    view.style.display = next === 'frame' || next === 'blob' ? '' : 'none';
    view.classList.toggle('kc-onlink', next === 'blob');
    line = []; grains = []; shake = melt = meltV = 0; under = null;
    pen.clearRect(0, 0, innerWidth, innerHeight);
    ring.innerHTML = '';
    if (shown) document.documentElement.classList.add('kc');
    const t = target; target = null; aim(t);
    wake();
  }

  function hide() {
    shown = false;
    box?.classList.remove('on');
    document.documentElement.classList.remove('kc');
  }

  function off() { hide(); style = null; box?.remove(); }

  // A wobbly hand-drawn loop around whatever is hovered
  function circle(el) {
    const r = el.getBoundingClientRect();
    if (r.width > innerWidth * .7 || r.height > innerHeight * .7) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const rx = r.width / 2 * 1.120 + 10, ry = r.height / 2 * 1.120 + 8;
    let d = '';
    for (let i = 0; i <= 26; i++) {
      const a = -2.400 + i / 26 * 6.900, k = 1 + Math.sin(i * 1.700) * .018 + i / 26 * .05;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * k).toFixed(1) + ' ' + (cy + Math.sin(a) * ry * k).toFixed(1);
    }
    ring.innerHTML = `<path class="kc-edge" pathLength="1" d="${d}" stroke-linejoin="round"/><path pathLength="1" d="${d}" stroke-linejoin="round"/>`;
  }

  function aim(el) {
    if (el === target) return;
    target = el;
    box.classList.toggle('kc-hot', !!el);
    const text = el?.closest('[data-cursor]')?.dataset.cursor || '';
    tag.hidden = !text;
    if (text) { tag.textContent = text; labelX = x; labelY = y; }
    ring.innerHTML = '';
    if (el && style === 'marker') circle(el);
  }

  // Quick back-and-forth moves add up to a shake; ordinary moves do not
  function feel(axis, d, now) {
    if (!d) return;
    const dir = Math.sign(d);
    if (dir !== axis.dir) {
      if (axis.run > 28 && now - axis.t < 280) shake = Math.min(1.5, shake + .36);
      axis.dir = dir; axis.run = 0; axis.t = now;
    }
    axis.run += Math.abs(d);
  }

  // On a background as blue as the cursor, switch the cursor to off-white
  function onBlue(el) {
    for (; el; el = el.parentElement) {
      const c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
      if (c && (c[3] === undefined || +c[3] > .5)) return Math.hypot(c[0] - 100, c[1] - 190, c[2] - 207) < 70;
    }
    return false;
  }

  // ---- Glass ----
  // 1. The page behind is really bent (Chrome and Edge) or softly blurred (Safari, Firefox)
  // 2. A small shader works out how a curved, polished surface catches the light
  const BOX = 96, MID = BOX / 2, N = SHAPE.length / 2;
  const arrowAt = i => {
    const ax = (SHAPE[i * 2] - TIP) * SIZE, ay = SHAPE[i * 2 + 1] * SIZE, c = Math.cos(TURN), s = Math.sin(TURN);
    return [ax * c - ay * s, ax * s + ay * c];
  };

  const SHADER = `precision highp float;
uniform vec2 p[${N * 2}]; uniform float px, pale;
// distance to the outline (negative inside) and the direction to its nearest point
vec3 edge(vec2 q){
  float best=1e9, s=1.; vec2 to=vec2(0.);
  vec2 b=p[${N * 2 - 1}];
  for(int i=0;i<${N * 2};i++){
    vec2 a=p[i], e=b-a, w=q-a, d=w-e*clamp(dot(w,e)/max(dot(e,e),1e-5),0.,1.);
    float l=dot(d,d); if(l<best){best=l;to=-d;}
    bool c1=q.y>=a.y, c2=q.y<b.y, c3=e.x*w.y>e.y*w.x;
    if((c1&&c2&&c3)||(!c1&&!c2&&!c3)) s=-s;
    b=a;
  }
  float l=sqrt(best); return vec3(s*l,to/max(l,1e-4));
}
float box(vec2 v,vec2 c,vec2 h,float k){v=abs(v-c)-h;return (1.-smoothstep(-k,k,v.x))*(1.-smoothstep(-k,k,v.y));}
// a photo studio around the glass: window upper left, strip light lower right, dark cards between
float studio(vec3 v){
  float a=box(v.xy*mat2(.94,-.34,.34,.94),vec2(-.52,-.50),vec2(.23,.15),.045);
  a*=1.-.65*box(v.xy*mat2(.94,-.34,.34,.94),vec2(-.52,-.50),vec2(.012,.3),.012);
  float b=box(v.xy*mat2(.78,-.62,.62,.78),vec2(.86,.06),vec2(.05,.42),.05);
  float sky=smoothstep(.5,-1.,v.y)*.34;
  return a*1.5+b*.75+sky;
}
void main(){
  vec2 q=vec2(gl_FragCoord.x/px-${MID}.,${MID}.-gl_FragCoord.y/px);
  vec3 e=edge(q); float d=-e.x;
  float cover=smoothstep(-.6/px,.6/px,d);
  // soft shadow and the light the glass gathers inside it
  float sh=edge(q-vec2(1.6,4.4)).x;
  float shade=.26*(1.-smoothstep(-6.,6.5,sh))*(1.-cover);
  vec4 outside=vec4(vec3(.05,.20,.26)*shade,shade);
  // rounded surface: steep at the rim, almost flat in the middle
  float t=clamp(d/7.0,0.,1.), slope=1.-t; slope=slope*slope*(1.+.6*t);
  vec3 n=vec3(e.yz*slope*.985,0.); n.z=sqrt(max(1.-dot(n.xy,n.xy),.02)); 
  vec3 view=vec3(0.,0.,1.), ref=reflect(-view,n);
  float fres=.05+.95*pow(1.-n.z,3.2);
  float env=studio(ref);
  // tint grows with the distance light travels through the glass
  float path=mix(.55,1.75,pow(1.-n.z,.9));
  vec3 deep=mix(vec3(.06,.48,.60),vec3(.10,.42,.50),pale);
  float body=1.-exp(-path*mix(.58,.17,pale));
  vec3 col=mix(deep,vec3(.45,.86,.94),.42*t)*body; float al=body;
  // light entering upper left is focused on the far side
  float focus=pow(max(dot(n.xy,normalize(vec2(.62,.78))),0.),1.6)*smoothstep(0.,.16,t)*(1.-smoothstep(.35,.95,t));
  col+=vec3(.72,.97,1.)*focus*.62; al=max(al,focus*.45);
  // thin dark line where the edge turns away, as in real clear glass
  float rim=smoothstep(.17,.0,t)*(.30+.45*max(dot(n.xy,vec2(.6,.8)),0.));
  col=mix(col,vec3(.02,.22,.29),rim*.75); al=mix(al,1.,rim*.62);
  // reflections, with a trace of colour split
  vec3 shine=vec3(studio(reflect(-view,normalize(n+vec3(.012,.012,0.)))),env,studio(reflect(-view,normalize(n-vec3(.012,.012,0.)))));
  float gain=mix(.42,1.,fres);
  col+=shine*gain; al=clamp(al+env*gain*.8,0.,1.);
  gl_FragColor=mix(outside,vec4(min(col,vec3(1.)),al),cover);
}`;

  // Picture that tells the browser how far to bend each point of the page
  function bendMap(bend) {
    const c = document.createElement('canvas'); c.width = c.height = BOX * 2;
    const g = c.getContext('2d'), m = g.createImageData(c.width, c.height);
    for (let j = 0, k = 0; j < c.height; j++) for (let i = 0; i < c.width; i++, k += 4) {
      const [a, b] = bend((i + .5) / 2 - MID, (j + .5) / 2 - MID);
      m.data[k] = 127.5 + 127.5 * a; m.data[k + 1] = 127.5 + 127.5 * b; m.data[k + 2] = 128; m.data[k + 3] = 255;
    }
    g.putImageData(m, 0, 0);
    return c.toDataURL();
  }

  function lenses() {
    const P = Array.from({ length: N }, (_, i) => arrowAt(i));
    const arrowBend = bendMap((x, y) => {
      let best = 1e9, dx = 0, dy = 0;
      for (let i = 0; i < N; i++) {
        const a = P[i], b = P[(i + 1) % N], ex = b[0] - a[0], ey = b[1] - a[1];
        const u = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey)));
        const vx = a[0] + ex * u - x, vy = a[1] + ey * u - y, l = Math.hypot(vx, vy);
        if (l < best) { best = l; dx = vx / (l || 1); dy = vy / (l || 1); }
      }
      const f = Math.pow(1 - Math.min(1, best / 7.0), 1.6);
      return [-dx * f, -dy * f];
    });
    const blobBend = bendMap((x, y) => {
      const l = Math.hypot(x, y), t = Math.min(1, l / (BLOB * 1.15)), f = .22 * t + .78 * Math.pow(t, 3.5);
      return l ? [-x / l * f, -y / l * f] : [0, 0];
    });
    const color = (row, i) => `<feDisplacementMap in="SourceGraphic" in2="a" xChannelSelector="R" yChannelSelector="G" data-a="${1 + i * .07}" scale="0" result="s${i}"/><feDisplacementMap in="s${i}" in2="b" xChannelSelector="R" yChannelSelector="G" data-b="${1 + i * .07}" scale="0"/><feColorMatrix values="${row}" result="c${i}"/>`;
    const maps = document.createElement('div');
    maps.innerHTML = `<svg class="kc-maps"><filter id="kc-refract" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="${BOX}" height="${BOX}" color-interpolation-filters="sRGB"><feImage href="${arrowBend}" x="0" y="0" width="${BOX}" height="${BOX}" preserveAspectRatio="none" result="a"/><feImage href="${blobBend}" x="0" y="0" width="${BOX}" height="${BOX}" preserveAspectRatio="none" result="b"/>${color('1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0', 0)}${color('0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0', 1)}${color('0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0', 2)}<feBlend in="c0" in2="c1" mode="screen" result="c"/><feBlend in="c" in2="c2" mode="screen"/><feGaussianBlur stdDeviation=".35"/></filter></svg>`;
    box.append(maps.firstChild);
  }

  function pour() {
    gl = null; gone = 0;
    const bends = !!navigator.userAgentData?.brands?.some(b => /Chromium/.test(b.brand)) || /Chrome\//.test(navigator.userAgent);
    box.classList.toggle('kc-bend', bends);
    if (bends && !box.querySelector('.kc-maps')) lenses();
    const c = document.createElement('canvas'), d = Math.min(3, Math.max(2, devicePixelRatio || 1));
    c.width = c.height = BOX * d;
    const g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    box.classList.toggle('kc-flat', !g);
    if (!g) return;
    const prog = g.createProgram();
    for (const [kind, code] of [[g.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}'], [g.FRAGMENT_SHADER, SHADER]]) {
      const sh = g.createShader(kind); g.shaderSource(sh, code); g.compileShader(sh); g.attachShader(prog, sh);
    }
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) { box.classList.add('kc-flat'); return; }
    g.useProgram(prog);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const v = g.getAttribLocation(prog, 'v'); g.enableVertexAttribArray(v); g.vertexAttribPointer(v, 2, g.FLOAT, false, 0, 0);
    light = { p: g.getUniformLocation(prog, 'p'), pale: g.getUniformLocation(prog, 'pale') };
    g.uniform1f(g.getUniformLocation(prog, 'px'), d);
    spots = new Float32Array(N * 4); gl = g;
    c.addEventListener('webglcontextlost', () => { gl = null; box.classList.add('kc-flat'); });
    tip.querySelector('.kc-glass').append(c);
  }

  function drawBlob(now, dt, still) {
    shake = Math.max(0, shake - dt * .022);
    if (still) shake = 0;
    meltV = (meltV + (Math.min(1, shake * 1.15) - melt) * .11 * dt) * Math.pow(.8, dt);
    melt = Math.max(-.1, Math.min(1.25, melt + meltV * dt));
    if (!shake && Math.abs(melt) < .002 && Math.abs(meltV) < .002) melt = meltV = 0;
    // On anything clickable the glass shrinks away and the viewfinder takes over
    gone += ((target ? 1 : 0) - gone) * (still ? 1 : 1 - Math.pow(target ? .62 : .7, dt));
    if (Math.abs((target ? 1 : 0) - gone) < .01) gone = target ? 1 : 0;
    const glass = tip.firstChild;
    glass.style.visibility = gone === 1 ? 'hidden' : '';
    if (gone === 1) return;
    flowX *= Math.pow(.86, dt); flowY *= Math.pow(.86, dt);
    const pull = Math.min(.38, Math.hypot(flowX, flowY) / 90) * melt;
    const way = Math.atan2(flowY, flowX), cw = Math.cos(way), sw = Math.sin(way);
    const c = Math.cos(TURN), s = Math.sin(TURN), t = now / 1000, p = [];
    for (let i = 0; i < SHAPE.length; i += 2) {
      const ax = (SHAPE[i] - TIP) * SIZE, ay = SHAPE[i + 1] * SIZE;
      const a = Math.atan2(SHAPE[i + 1], SHAPE[i]) + TURN;
      const r = BLOB * (1 + .13 * Math.sin(3 * a + t * 9) + .09 * Math.sin(2 * a - t * 7) + .05 * Math.sin(5 * a + t * 12));
      let bx = Math.cos(a) * r, by = Math.sin(a) * r;
      const along = (bx * cw + by * sw) * (1 + pull), side = (by * cw - bx * sw) * (1 - pull * .6);
      bx = along * cw - side * sw; by = along * sw + side * cw;
      p.push([(ax * c - ay * s) * (1 - melt) + bx * melt, (ax * s + ay * c) * (1 - melt) + by * melt]);
    }
    const fit = (1 - gone) * (box.classList.contains('kc-down') ? .86 : 1), n = p.length, m = Math.max(0, Math.min(1, melt));
    for (const q of p) { q[0] *= fit; q[1] *= fit; }
    let d = '';
    for (let i = 0; i < n; i++) {
      const w = p[(i + n - 1) % n], a = p[i], b = p[(i + 1) % n], e = p[(i + 2) % n], f = v => (v + MID).toFixed(2);
      if (!i) d = `M${f(a[0])} ${f(a[1])}`;
      d += `C${f(a[0] + (b[0] - w[0]) / 6)} ${f(a[1] + (b[1] - w[1]) / 6)} ${f(b[0] - (e[0] - a[0]) / 6)} ${f(b[1] - (e[1] - a[1]) / 6)} ${f(b[0])} ${f(b[1])}`;
    }
    glass.firstChild.style.clipPath = `path('${d}Z')`;
    if (box.classList.contains('kc-bend')) {
      box.querySelectorAll('[data-a]').forEach(el => el.setAttribute('scale', (26 * (1 - m) * el.dataset.a).toFixed(1)));
      box.querySelectorAll('[data-b]').forEach(el => el.setAttribute('scale', (62 * m * el.dataset.b).toFixed(1)));
    }
    if (gl) {
      // Each point plus the point halfway along the curve, so the shine stays smooth
      p.forEach((q, i) => {
        const w = p[(i + n - 1) % n], b = p[(i + 1) % n], e = p[(i + 2) % n];
        for (const k of [0, 1]) { spots[i * 4 + k] = q[k]; spots[i * 4 + 2 + k] = (9 * (q[k] + b[k]) - w[k] - e[k]) / 16; }
      });
      gl.uniform2fv(light.p, spots);
      gl.uniform1f(light.pale, box.classList.contains('kc-pale') ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  function wake() {
    awake = performance.now() + 1600;
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  function tick(now) {
    const dt = Math.min(now - last, 40) / 16.670;
    last = now;
    const still = calm.matches;
    const ease = k => still ? 1 : 1 - Math.pow(1 - k, dt);

    if (target && !target.isConnected) aim(null);
    move(tip, x, y);
    if (style === 'blob') drawBlob(now, dt, still);

    if (!tag.hidden) {
      labelX += (x - labelX) * ease(.28);
      labelY += (y - labelY) * ease(.28);
      const w = tag.offsetWidth;
      const right = labelX + 34 + w > innerWidth;
      const low = labelY + 66 > innerHeight;
      const lean = Math.max(-12, Math.min(12, (x - labelX) * .5)) - 4;
      move(tag, right ? labelX - w - 14 : labelX + 26, low ? labelY - 48 : labelY + 24, ` rotate(${still ? 0 : lean}deg)`);
    }

    if (style === 'rajma') {
      const tx = x + 44, ty = y + 40;
      if (still) { palX = tx; palY = ty; }
      else {
        palVX = (palVX + (tx - palX) * .09 * dt) * Math.pow(.78, dt);
        palVY = (palVY + (ty - palY) * .09 * dt) * Math.pow(.78, dt);
        palX += palVX * dt; palY += palVY * dt;
      }
      move(pal, palX, palY, ` rotate(${still ? 0 : Math.max(-35, Math.min(35, palVX * 2))}deg)`);
      if (!tag.hidden) move(tag, Math.min(palX + 30, innerWidth - tag.offsetWidth - 8), Math.min(palY - 14, innerHeight - 44));
    }

    if (style === 'frame' || style === 'blob') {
      let g = { x: x - 17, y: y - 17, w: 34, h: 34 };
      if (target) {
        const r = target.getBoundingClientRect();
        if (r.width < innerWidth * .8) g = { x: r.left - 7, y: r.top - 7, w: r.width + 14, h: r.height + 14 };
      }
      const k = ease(target ? .26 : .42);
      for (const p in g) v[p] += (g[p] - v[p]) * k;
      move(view, v.x, v.y);
      view.style.width = v.w + 'px';
      view.style.height = v.h + 'px';
    }

    pen.clearRect(0, 0, innerWidth, innerHeight);
    if (style === 'marker' && line.length) {
      line = line.filter(p => now - p.t < 650);
      pen.lineCap = pen.lineJoin = 'round';
      for (const [color, extra] of [[PAPER, 5], [INK, 0]]) {
        pen.strokeStyle = color;
        for (let i = 1; i < line.length; i++) {
          const life = 1 - (now - line[i].t) / 650;
          pen.lineWidth = 5 * life + extra * Math.min(1, life * 2);
          pen.beginPath();
          pen.moveTo(line[i - 1].x, line[i - 1].y);
          pen.lineTo(line[i].x, line[i].y);
          pen.stroke();
        }
      }
    }
    if (grains.length) {
      grains = grains.filter(g => (g.life -= dt / 48) > 0);
      for (const g of grains) {
        g.vy += .28 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.a += g.spin * dt;
        pen.save();
        pen.globalAlpha = Math.min(1, g.life * 3);
        pen.translate(g.x, g.y);
        pen.rotate(g.a);
        pen.beginPath();
        pen.ellipse(0, 0, 7, 2.800, 0, 0, 7);
        pen.fillStyle = '#fff'; pen.fill();
        pen.strokeStyle = INK; pen.lineWidth = 1.200; pen.stroke();
        pen.restore();
      }
    }
    frame = now < awake || shake || melt || (style === 'blob' && gone % 1) || grains.length || line.length ? requestAnimationFrame(tick) : 0;
  }

  function rice(n, power) {
    if (calm.matches) return;
    for (let i = 0; i < n && grains.length < 90; i++) {
      const a = Math.random() * 6.280;
      grains.push({ x: power > 2 ? x : palX, y: power > 2 ? y : palY, vx: Math.cos(a) * power * (.4 + Math.random()), vy: Math.sin(a) * power - power * .5, a, spin: (Math.random() - .5) * .3, life: 1 });
    }
  }

  const onMove = e => {
    if (!style || e.pointerType !== 'mouse' || !mouse.matches) return;
    if (!box?.isConnected) set(style);
    const at = e.target instanceof Element ? e.target : null;
    if (at?.closest(TYPING) || at?.closest(NATIVE)) { if (shown) { aim(null); hide(); } return; }
    if (!shown) {
      shown = true;
      x = labelX = e.clientX; y = labelY = e.clientY;
      palX = x + 44; palY = y + 40; palVX = palVY = 0;
      v = { x: x - 17, y: y - 17, w: 34, h: 34 };
      line = [];
      box.classList.add('on');
      document.documentElement.classList.add('kc');
    }
    walked += Math.hypot(e.clientX - x, e.clientY - y);
    if (style === 'blob') {
      const now = performance.now(), dx = e.clientX - x, dy = e.clientY - y;
      if (at !== under) { under = at; box.classList.toggle('kc-pale', onBlue(at)); }
      feel(turnX, dx, now); feel(turnY, dy, now);
      flowX = flowX * .7 + dx * .9; flowY = flowY * .7 + dy * .9;
    }
    x = e.clientX; y = e.clientY;
    if (style === 'marker' && !calm.matches) line.push({ x, y, t: performance.now() });
    if (style === 'rajma' && walked > 130) { walked = 0; rice(1, .8); }
    aim(at?.closest(TARGET) || null);
    wake();
  };
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerover', onMove, { passive: true });

  addEventListener('pointerdown', e => {
    if (!shown || e.pointerType !== 'mouse') return;
    box.classList.add('kc-down');
    if (style === 'rajma') rice(14, 5);
    if (style === 'frame' || (style === 'blob' && target)) { view.classList.remove('snap'); void view.offsetWidth; view.classList.add('snap'); }
    wake();
  });
  for (const up of ['pointerup', 'pointercancel', 'dragend']) addEventListener(up, () => box?.classList.remove('kc-down'));

  document.documentElement.addEventListener('mouseleave', () => { if (shown) { aim(null); hide(); } });
  addEventListener('blur', () => { if (shown) { aim(null); hide(); } });
  addEventListener('resize', size);
  addEventListener('scroll', () => {
    if (!shown) return;
    ring.innerHTML = '';
    line = [];
    const at = document.elementFromPoint(x, y);
    aim(at?.closest(TARGET) || null);
    wake();
  }, { passive: true, capture: true });

  window.KredenceCursor = { set, off };
  const go = () => set(start);
  document.body ? go() : addEventListener('DOMContentLoaded', go);
})();

