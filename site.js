// Цвета считаются так же, как в самом Lumo (mod/java/app/lumo/Shades.java), формы как в Figures.java. GPL-3.0.
const $ = (q) => document.querySelector(q);
const root = document.documentElement, hero = $("#hero"), phone = $("#phone"), look = $("#look"), extra = $("#extra"), own = $("#own");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const PLUM = "#260f3b";
let sky = {}, redraw = () => {};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const linear = (v) => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const luminance = (hex) => rgb(hex).map(linear).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + .05) / (low + .05);
};
const readable = (back) => [PLUM, "#ffffff", "#000000"].find((one) => contrast(one, back) >= 4.5);

function lab(hex) {
  const [r, g, b] = rgb(hex).map(linear);
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : t * 841 / 108 + 4 / 29);
  const x = f((.4124564 * r + .3575761 * g + .1804375 * b) / .95047);
  const y = f(.2126729 * r + .7151522 * g + .072175 * b);
  const z = f((.0193339 * r + .119192 * g + .9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function tone(seed, chroma, light, spin = 0) {
  if (light <= 0) return "#000000";
  const [, a, b] = lab(seed), full = Math.hypot(a, b);
  const way = Math.atan2(b, a) + spin * Math.PI / 180, x = full < 1e-6 ? 0 : Math.cos(way), y = full < 1e-6 ? 0 : Math.sin(way);
  const back = (f) => (f > 6 / 29 ? f ** 3 : (f - 4 / 29) * 108 / 841);
  for (let c = Math.max(0, Math.min(chroma, full * 1.2)); ; c = Math.max(0, c - .5)) {
    const fy = (light + 16) / 116;
    const X = .95047 * back(fy + x * c / 500), Y = back(fy), Z = 1.08883 * back(fy - y * c / 200);
    const out = [3.2404542 * X - 1.5371385 * Y - .4985314 * Z, -.969266 * X + 1.8760108 * Y + .041556 * Z,
      .0556434 * X - .2040259 * Y + 1.0572252 * Z];
    if (c === 0 || out.every((v) => v > -.0005 && v < 1.0005))
      return "#" + out.map((v) => {
        v = Math.min(1, Math.max(0, v));
        return Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)).toString(16).padStart(2, "0");
      }).join("");
  }
}

function paint() {
  const form = new FormData(look), chosen = form.get("seed");
  const seed = chosen || own.value, theme = form.get("theme"), style = form.get("style");
  const own3 = style !== "tiktok", glass = style === "glass", dark = theme !== "light", black = theme === "amoled";
  const t = (c, l, spin) => tone(seed, c, l, spin), s = (c, l) => tone(seed, glass ? c / 2 : c, l);
  sky = { ground: t(62, 81), one: t(64, 72, -38), two: t(56, 90, 14), three: t(46, 78, -85), ink: PLUM };
  const set = {
    ground: sky.ground, "on-ground": PLUM, field: t(34, 91), line: t(10, 87), soft: t(10, 36), deep: "#1e0b32",
    "deep-soft": t(8, 85), "deep-link": t(62, 81),
    "p-page": black ? "#000000" : own3 ? (dark ? s(14, 9) : s(8, 97)) : dark ? "#121212" : "#ffffff",
    "p-ink": dark ? (own3 ? t(5, 93) : "#ffffff") : own3 ? t(10, 11) : "#161823",
    "p-card": own3 ? (dark ? s(18, 20) : s(13, 90)) : dark ? "#252525" : "#f1f1f1",
    "p-chip": own3 ? (dark ? s(18, 18) : s(18, 91)) : "transparent",
    "p-bar": glass ? (dark ? "#12081c59" : "#ffffff70") : own3 ? (dark ? t(18, 17) : t(18, 91)) : black ? "#000000" : dark ? "#121212" : "#ffffff",
    "p-shine": glass ? "inset 0 1px 0 #ffffff80,inset 0 -1px 0 #ffffff2e" : "none",
    "p-mark": t(34, dark ? 34 : 82), "p-accent": seed, "p-on": readable(seed),
    "p-pill": own3 ? "99px" : "6px", "p-cell": own3 ? "14px" : "0px", "p-gap": own3 ? "5px" : "2px",
  };
  for (const [name, value] of Object.entries(set)) root.style.setProperty("--" + name, value);
  phone.classList.toggle("material", style === "material");
  phone.classList.toggle("glassy", glass);
  $(".own").classList.toggle("on", !chosen);
  $(".own").style.background = chosen ? "" : own.value;
  $(".own").style.color = chosen ? "" : readable(own.value);
  $('meta[name="theme-color"]').content = sky.ground;
  document.querySelectorAll("#grid i").forEach((cell, i) => { cell.style.background = t(24 + i % 3 * 16, [66, 78, 88, 72, 83][i % 5], i % 4 * 24); });
  document.querySelectorAll("#posts li").forEach((post, i) => post.style.setProperty("--c", t(44, 74 + i % 3 * 6, i * 22 - 60)));
  redraw();
}
$("#grid").innerHTML = "<i></i>".repeat(24);

// ---------------------------------------------------------------- формы аватарок
const SHAPES = [["circle", "Круг"], ["soft", "Мягкая"], ["square", "Квадрат"], ["drop", "Капля"], ["leaf", "Лист"], ["arch", "Арка"],
  ["petals", "Цветок"], ["wave", "Волна"], ["star", "Звезда"], ["hexagon", "Шестиугольник"]];
const CORNERS = { square: [.3, .3, .3, .3], drop: [1, .12, 1, 1], leaf: [1, .14, 1, .14], arch: [1, 1, .3, .3] };
function reach(shape, angle) {
  const x = Math.sin(angle), y = -Math.cos(angle), corners = CORNERS[shape];
  if (corners) {
    const r = corners[y < 0 ? (x < 0 ? 0 : 1) : x < 0 ? 3 : 2];
    let low = 0, high = 1.5;
    for (let i = 0; i < 20; i++) {
      const m = (low + high) / 2, qx = Math.abs(x) * m - 1 + r, qy = Math.abs(y) * m - 1 + r;
      if (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r < 0) low = m; else high = m;
    }
    return low;
  }
  if (shape === "soft") return (x ** 4 + y ** 4) ** -.25;
  if (shape === "petals") return .85 + .15 * Math.cos(6 * angle);
  if (shape === "wave") return .945 + .055 * Math.cos(14 * angle);
  if (shape === "star") return .83 + .17 * Math.cos(5 * angle);
  if (shape === "hexagon") {
    const part = Math.PI / 3, at = angle % part - part / 2;
    return Math.min(Math.cos(part / 2) / Math.cos(at), .955) / .955;
  }
  return 1;
}
const outline = (shape) => "polygon(" + Array.from({ length: 120 }, (_, i) => {
  const angle = i * Math.PI / 60, r = reach(shape, angle) * 50;
  return (50 + r * Math.sin(angle)).toFixed(1) + "% " + (50 - r * Math.cos(angle)).toFixed(1) + "%";
}).join(",") + ")";
$("#shapes").innerHTML = SHAPES.map(([id, name]) => `<label title="${name}"><input type="radio" name="shape" value="${id}" aria-label="${name}"${id === "drop" ? " checked" : ""}><span style="clip-path:${outline(id)}"></span></label>`).join("");

function features() {
  const form = new FormData(extra), cut = outline(form.get("shape"));
  document.querySelectorAll(".cut").forEach((one) => { one.style.clipPath = cut; });
  phone.classList.toggle("spin", form.has("spin"));
  $(".origin").hidden = !form.has("origin");
}
extra.addEventListener("input", features);

// ---------------------------------------------------------------- лента
const ICONS = {
  ad: "M4 10v4h4l7 5V5L8 10zM19 9a4 4 0 0 1 0 6", live: "M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M12 12h.01",
  photo: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01", story: "M12 3a9 9 0 1 0 9 9M12 7v5l3 2M16 4.500l.5.3M19.500 8l.3.6", video: "M8 5l11 7-11 7z",
};
const POSTS = [["video", "Кот и дождь", "#кот"], ["ad", "Купи пылесос", "Реклама"], ["video", "Гол с центра", "#футбол", "word"], ["live", "Готовим плов", "Прямой эфир"],
  ["video", "Твой пост", "#футбол", "mine"], ["photo", "Лес осенью", "Фотопост"], ["story", "Мой день", "История"], ["video", "Море вечером", "#закат"]];
$("#posts").innerHTML = POSTS.map(([kind, name, note, more], i) => `<li data-kind="${more === "word" ? "word" : kind}" class="${more === "mine" ? "mine" : ""}" style="view-transition-name:post${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[kind]}"/></svg><div><b>${name}</b><br>${note}</div></li>`).join("");
function sift() {
  const gone = new FormData($("#filter")).getAll("hide"), posts = [...document.querySelectorAll("#posts li")];
  posts.forEach((post) => { post.hidden = gone.includes(post.dataset.kind); });
  $("#count").textContent = `Осталось ${posts.filter((post) => !post.hidden).length} из ${posts.length}`;
}
$("#filter").addEventListener("input", () => (document.startViewTransition && !calm.matches ? document.startViewTransition(sift) : sift()));

look.addEventListener("input", (event) => {
  if (event.target === own) look.querySelectorAll('[name="seed"]').forEach((one) => { one.checked = false; });
  paint();
});
// повторный выбор того же своего цвета не меняет значение, поэтому включаем его и по нажатию
own.addEventListener("click", () => own.dispatchEvent(new Event("input", { bubbles: true })));
document.querySelectorAll("form").forEach((form) => form.addEventListener("submit", (event) => event.preventDefault()));

// ---------------------------------------------------------------- телефон
const tabs = [...document.querySelectorAll("#tabs button")], mark = $(".mark"), profile = $("#profile"), content = $("#content");
const pick = (n) => {
  $("#tabs").style.setProperty("--tab", n);
  tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", i === n));
  profile.hidden = n !== 4;
  $("#feed").hidden = n === 4;
  mark.classList.remove("go");
  void mark.offsetWidth;
  mark.classList.add("go");
};
tabs.forEach((tab, i) => tab.addEventListener("click", () => pick(i)));

const like = $("#like"), film = $("#film");
like.addEventListener("click", () => like.setAttribute("aria-pressed", like.getAttribute("aria-pressed") !== "true"));
film.addEventListener("dblclick", (event) => {
  const box = phone.getBoundingClientRect(), goal = like.getBoundingClientRect();
  const x = event.clientX - box.left, y = event.clientY - box.top;
  const gx = goal.left + goal.width / 2 - box.left, gy = goal.top + goal.height / 2 - box.top;
  const heart = document.createElement("div");
  heart.className = "heart";
  heart.innerHTML = like.innerHTML;
  $("#feed").append(heart);
  const at = (px, py, size) => ({ transform: `translate(${px}px,${py}px) scale(${size})` });
  const done = () => { heart.remove(); like.setAttribute("aria-pressed", "true"); };
  if (calm.matches) return done();
  const fly = extra.elements.fly.checked, steps = [at(x, y, .2), at(x, y, 1.15), { ...at(x, y, 1), offset: .4 }];
  if (fly) for (let i = 1; i <= 10; i++) {
    const t = i / 10, u = 1 - t, cx = x + (gx - x) * .25, cy = Math.min(y, gy) - 70;
    steps.push(at(u * u * x + 2 * u * t * cx + t * t * gx, u * u * y + 2 * u * t * cy + t * t * gy, 1 - .62 * t));
  } else steps.push({ ...at(x, y - 40, 1.3), opacity: 0 });
  heart.animate(steps, { duration: fly ? 850 : 700, easing: "ease-in-out" }).finished.then(() => {
    done();
    if (fly) like.animate([{ scale: 1 }, { scale: 1.35 }, { scale: .94 }, { scale: 1 }], 340);
  });
});

// преломление края у нижнего меню: карта сдвигов рисуется здесь. Стекло через фильтр умеют только браузеры на Chromium,
// у остальных остаётся размытие
function lens() {
  const w = $("#tabs").clientWidth, h = 60, map = document.createElement("canvas"), pen = map.getContext("2d");
  if (!w) return;
  map.width = w;
  map.height = h;
  const pixels = pen.createImageData(w, h), r = h / 2, rim = 24;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x + .5 - w / 2, py = y + .5 - r, side = Math.max(Math.abs(px) - w / 2 + r, 0), far = Math.hypot(side, py) || 1;
    const t = Math.min(1, Math.max(0, 1 + (far - r) / rim)), bend = 1 - Math.sqrt(1 - t * t), i = (y * w + x) * 4;
    pixels.data.set([128 - Math.sign(px) * side / far * bend * 127, 128 - py / far * bend * 127, 128, 255], i);
  }
  pen.putImageData(pixels, 0, 0);
  const image = $("#map");
  image.setAttribute("width", w);
  image.setAttribute("height", h);
  image.setAttribute("href", map.toDataURL());
  phone.classList.add("lens");
}
if (/Chrom(e|ium)\//.test(navigator.userAgent)) new ResizeObserver(lens).observe(phone);
// пока примера не видно, волны стоят
new IntersectionObserver(([entry]) => phone.classList.toggle("away", !entry.isIntersecting)).observe(phone);

// размытие по направлению движения, сила зависит от скорости
const gauss = $("#gauss");
let last = 0, power = 0, running = false;
function frame() {
  const now = profile.scrollTop, speed = Math.min(6, Math.abs(now - last) / 7);
  last = now;
  power = speed > power ? speed : power * .75;
  if (power < .25) {
    content.style.filter = "";
    running = false;
    return;
  }
  gauss.setAttribute("stdDeviation", "0 " + power.toFixed(1));
  content.style.filter = "url(#motion)";
  requestAnimationFrame(frame);
}
profile.addEventListener("scroll", () => {
  if (running || calm.matches || !extra.elements.blur.checked) { if (!running) last = profile.scrollTop; return; }
  running = true;
  requestAnimationFrame(frame);
}, { passive: true });

// ---------------------------------------------------------------- капли стекла над заголовком
const FRAGMENT = `precision highp float;
uniform vec2 res; uniform float time; uniform vec3 drops[6], ground, one, two, three, ink; uniform sampler2D words;
// капли сливаются плавно: x — расстояние до края, y — радиус той, что ближе
vec2 glass(vec2 p) {
  float k = res.y * .022, sum = 0., size = 0., near = 1e5;
  for (int i = 0; i < 6; i++) near = min(near, length(p - drops[i].xy) - drops[i].z);
  for (int i = 0; i < 6; i++) { float w = exp((near - length(p - drops[i].xy) + drops[i].z) / k); sum += w; size += w * drops[i].z; }
  return vec2(near - k * log(sum), size / sum);
}
float blob(vec2 u, vec2 at, float r) { float d = length(u - at) / r; return exp(-d * d * 2.2); }
vec3 scene(vec2 p) {
  vec2 u = p / res.y; float w = res.x / res.y, t = time * .12;
  vec3 c = mix(ground, one, blob(u, vec2(w * (.82 + .1 * sin(t)), .3 + .12 * cos(t * 1.3)), .62));
  c = mix(c, two, blob(u, vec2(w * (.3 + .12 * cos(t * .9)), .12), .5));
  c = mix(c, three, blob(u, vec2(w * (.5 + .16 * sin(t * .7)), 1. + .1 * cos(t)), .55));
  return mix(c, ink, texture2D(words, p / res).a);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec2 near = glass(p); float d = near.x, rim = near.y * .8;
  vec3 c = scene(p) * (1. - .13 * smoothstep(res.y * .06, 0., glass(p - vec2(0., res.y * .02)).x));
  if (d < 1.5) {
    vec2 n = vec2(glass(p + vec2(1., 0.)).x - d, glass(p + vec2(0., 1.)).x - d);
    n /= max(length(n), .001);
    float t = clamp(1. + d / rim, 0., 1.), bend = 1. - sqrt(1. - t * t);
    vec2 go = -n * bend * rim * 1.35;
    vec3 g = vec3(scene(p + go * 1.1).r, scene(p + go).g, scene(p + go * .9).b);
    float edge = pow(t, 7.), light = dot(n, vec2(-.55, -.835));
    g = mix(g, vec3(1.), .07) - edge * .1;
    g += edge * (max(light, 0.) * .85 + max(-light, 0.) * .4) + smoothstep(.93, 1., light) * smoothstep(.45, .75, t) * smoothstep(.98, .8, t) * .5;
    c = mix(c, g, smoothstep(1., -1., d));
  }
  gl_FragColor = vec4(c, 1.);
}`;
(function water() {
  const canvas = $("#glass"), gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [kind, code] of [[gl.VERTEX_SHADER, "attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }"], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "at");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  const at = (name) => gl.getUniformLocation(program, name), text = document.createElement("canvas"), pen = text.getContext("2d");
  let scale = 1, share = root.classList.contains("on-phone") ? 1 : 1.5, late = 0, shown = 0, before = 0, wide = 0, tall = 0, seen = true, busy = false, pointer = null, lead = null, words = { x: 0, y: 0, w: 1, h: 1 };

  // те же слова на тех же местах, что и в заголовке страницы
  function measure() {
    const box = hero.getBoundingClientRect(), title = $("#title").getBoundingClientRect();
    scale = Math.min(devicePixelRatio || 1, share);
    wide = box.width;
    tall = box.height;
    canvas.width = text.width = Math.round(wide * scale);
    canvas.height = text.height = Math.round(tall * scale);
    words = { x: title.left - box.left, y: title.top - box.top, w: Math.min(title.width, wide), h: title.height };
    const font = getComputedStyle($("#title"));
    pen.scale(scale, scale);
    pen.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
    document.querySelectorAll("#title span").forEach((line) => {
      const spot = line.getBoundingClientRect(), size = pen.measureText(line.textContent);
      pen.fillText(line.textContent, spot.left - box.left, spot.top - box.top + spot.height / 2 + (size.fontBoundingBoxAscent - size.fontBoundingBoxDescent) / 2);
    });
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, text);
    redraw();
  }
  function draw(ms) {
    const time = calm.matches ? 4 : ms / 1000 + 4, base = Math.min(words.h * .36, wide * .17), list = [];
    const goal = pointer || { x: words.x + words.w * (.62 + .24 * Math.sin(time * .32)), y: words.y + words.h * (.52 + .2 * Math.sin(time * .47)) };
    lead = lead ? { x: lead.x + (goal.x - lead.x) * .09, y: lead.y + (goal.y - lead.y) * .09 } : goal;
    list.push(lead.x, lead.y, base);
    for (let i = 1; i < 6; i++) {
      const phase = i * 2.1, slow = .16 + i * .035;
      list.push(words.x + words.w * (.5 + .52 * Math.sin(time * slow + phase)), words.y + words.h * (.5 + .56 * Math.cos(time * slow * 1.4 + phase * 1.7)), base * [.62, .3, .46, .2, .36][i - 1]);
    }
    gl.uniform2f(at("res"), canvas.width, canvas.height);
    gl.uniform1f(at("time"), time);
    gl.uniform3fv(at("drops"), list.map((v) => v * scale));
    for (const [name, hex] of Object.entries(sky)) gl.uniform3fv(at(name), rgb(hex).map((v) => v / 255));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function step(ms) {
    busy = false;
    // не успевает рисовать — картинка капель становится мельче, плавность важнее
    const gap = ms - before;
    before = ms;
    if (gap < 200) {
      shown++;
      if (gap > 24) late++;
      if (shown === 45) {
        if (late > 14 && share > .5) { share = Math.max(.5, Math.min(share, devicePixelRatio) * .75); measure(); }
        shown = late = 0;
      }
    }
    draw(ms);
    if (seen && !calm.matches) go();
  }
  function go() {
    if (busy) return;
    busy = true;
    requestAnimationFrame(step);
  }
  redraw = go;
  hero.classList.add("live");
  canvas.addEventListener("webglcontextlost", () => { hero.classList.remove("live"); canvas.hidden = true; });
  hero.addEventListener("pointermove", (event) => {
    const box = hero.getBoundingClientRect();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
  });
  for (const name of ["pointerleave", "pointercancel"]) hero.addEventListener(name, () => { pointer = null; });
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) go(); }).observe(hero);
  new ResizeObserver(measure).observe(hero);
  document.fonts.ready.then(measure);
})();

paint();
features();
sift();
pick(0);

// ---------------------------------------------------------------- готовый APK
const maker = $("#maker"), pickFile = $("#file"), pickBox = $("#pick"), saveLink = $("#save"), bar = $("#bar");
const megabytes = (bytes) => Math.round(bytes / 1e6) + " МБ";
async function load(url, size, say) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error("offline");
  const reader = answer.body.getReader(), parts = [];
  for (let got = 0; ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    say((got += value.length) / size);
  }
  return new Blob(parts);
}
async function make(file) {
  const say = (text, part) => { if ($("#step").textContent !== text) $("#step").textContent = text; bar.value = part; };
  const fail = (text) => { $("#fail").textContent = text; $("#fail").hidden = !text; };
  let awake = null, source = 0;
  maker.dataset.state = "busy";
  $("#work").hidden = false;
  saveLink.hidden = true;
  fail("");
  say("Проверяю файл", 0);
  try {
    if (!window.DecompressionStream || !crypto.subtle) throw new Error("old-browser");
    awake = await navigator.wakeLock?.request("screen").catch(() => null);
    const recipe = await fetch("recipe.json").then((answer) => { if (!answer.ok) throw 0; return answer.json(); }).catch(() => { throw new Error("offline"); });
    source = recipe.source.size;
    if (file.size !== source) throw new Error("wrong-file");
    const pack = await load(recipe.pack, recipe.packSize, (part) => say("Скачиваю Lumo", part * .3)).catch(() => { throw new Error("offline"); });
    if (pack.size !== recipe.packSize) throw new Error("offline");
    const apk = await makeLumo(file, recipe, pack, (part) => say("Собираю APK", .3 + part * .7));
    if (saveLink.href) URL.revokeObjectURL(saveLink.href);
    saveLink.href = URL.createObjectURL(apk);
    saveLink.hidden = false;
    say("Готово: lumo.apk, " + megabytes(apk.size), 1);
    saveLink.click();
    saveLink.focus();
  } catch (error) {
    $("#work").hidden = true;
    fail({
      "wrong-file": `Это не тот файл: в нём ${megabytes(file.size)}${file.size === source ? ", но содержимое другое" : ""}. Нужен TikTok 47.9.3, вариант nodpi, ${megabytes(source)}.`,
      offline: "Lumo не скачался. Проверь интернет и выбери файл ещё раз.",
      "old-browser": "Этот браузер слишком старый. Обнови Chrome и попробуй снова.",
      broken: "Сборка не сошлась с проверкой. Скачай APK TikTok заново и выбери его ещё раз.",
    }[error.message] || "Браузеру не хватило места или памяти. Закрой лишние вкладки, освободи 2 ГБ и выбери файл ещё раз.");
    maker.dataset.state = "idle";
  } finally {
    awake?.release();
    pickFile.value = "";
  }
}
pickFile.addEventListener("change", () => { if (pickFile.files[0]) make(pickFile.files[0]); });
for (const name of ["dragover", "dragleave", "drop"]) pickBox.addEventListener(name, (event) => {
  event.preventDefault();
  pickBox.classList.toggle("over", name === "dragover");
  if (name === "drop" && event.dataTransfer.files[0]) make(event.dataTransfer.files[0]);
});

document.querySelectorAll(".groups h3 button").forEach((button) => button.addEventListener("click", () => button.setAttribute("aria-expanded", button.getAttribute("aria-expanded") !== "true")));
$("#swap").addEventListener("click", () => {
  try { localStorage.setItem("lumo-view", root.classList.contains("on-phone") ? "pc" : "phone"); } catch {}
  scrollTo(0, 0);
  location.reload();
});
// какой раздел открыт, видно в нижнем меню
const dock = [...document.querySelectorAll(".dock a")];
const spy = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (!entry.isIntersecting) return;
  const id = { hero: "main", try: "try", get: "get", features: "features", clean: "features" }[entry.target.id];
  dock.forEach((one) => (one.hash === "#" + id ? one.setAttribute("aria-current", "true") : one.removeAttribute("aria-current")));
}), { rootMargin: "-45% 0px -50% 0px" });
["hero", "try", "get", "clean", "features"].forEach((id) => spy.observe($("#" + id)));

let hide;
document.querySelectorAll(".cmd button").forEach((button) => button.addEventListener("click", async () => {
  const code = button.previousElementSibling, said = $("#said");
  try {
    await navigator.clipboard.writeText(code.textContent);
    said.textContent = "Скопировано";
  } catch {
    getSelection().selectAllChildren(code);
    said.textContent = "Команда выделена, скопируй её сам";
  }
  said.classList.add("on");
  clearTimeout(hide);
  hide = setTimeout(() => said.classList.remove("on"), 2200);
}));
