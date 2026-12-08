// Trò chơi gọi tên học sinh của lopso.vn: code, hình vẽ và âm thanh đều tự
// làm (hình WebP trong /tro-choi/img, âm thanh tạo bằng Web Audio), không tải
// gì từ bên ngoài. Tên học sinh luôn được đưa vào trang bằng textContent nên một
// tên lạ như "<b>" cũng chỉ hiện ra như chữ thường.
import {
  flipLift,
  flipperEnds,
  givenName,
  loadState,
  parseNames,
  pickName,
  PINBALL,
  pinballPaths,
  racePlan,
  removeClass,
  saveState,
  shuffle,
  sliceAt,
  TRIAL_PER_DAY,
  trialLeft,
  upsertClass,
  useTrial,
  vnDay,
  wheelAngle,
} from "./logic.js";

const $ = (id) => document.getElementById(id);
// Trình duyệt chặn lưu trữ (chế độ riêng tư, khung nhúng) thì vẫn chơi được,
// chỉ không nhớ danh sách sau khi tải lại trang.
const store = (() => {
  try {
    const s = window.localStorage;
    s.getItem("x");
    return s;
  } catch {
    const mem = new Map();
    return {
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => mem.set(k, String(v)),
    };
  }
})();
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

const SAMPLE = [
  "An",
  "Bình",
  "Chi",
  "Dũng",
  "Giang",
  "Hà",
  "Hải",
  "Khoa",
  "Lan",
  "Linh",
  "Minh",
  "Nam",
  "Ngọc",
  "Phúc",
  "Quân",
  "Thảo",
  "Trang",
  "Tú",
  "Vy",
  "Yến",
];
// Màu đậm vừa đủ để chữ trắng đọc rõ trên máy chiếu (độ tương phản ≥ 3:1).
const COLORS = [
  "#e8590c",
  "#1971c2",
  "#2b8a3e",
  "#c2255c",
  "#6741d9",
  "#0b7285",
  "#c96a00",
  "#c92a2a",
];
// Hình vẽ (WebP nền trong suốt) nằm trong /tro-choi/img/.
const ANIMALS = [
  "Rùa",
  "Thỏ",
  "Cáo",
  "Gấu trúc",
  "Ếch",
  "Chim cánh cụt",
  "Gấu túi",
  "Sư tử",
];
const HOUSES = 4;
const KIDS = 6;
function picture(file, className, alt = "") {
  const el = document.createElement("img");
  el.src = `/tro-choi/img/${file}.webp`;
  el.alt = alt;
  el.className = className;
  el.draggable = false;
  return el;
}
const RACE_MAX = 8;

let state = loadState(store);
let game = "wheel";
let called = [];
let busy = false;

// ---------- Đăng nhập: chưa đăng nhập Google thì chỉ được chơi thử ----------
// "signed": đã đăng nhập; "trial": chưa đăng nhập, mỗi ngày TRIAL_PER_DAY lượt
// gọi; "open": máy chủ chưa bật đăng nhập Google (chạy thử trên máy) thì chơi tự do.
let access = "trial";
const LOGIN_URL = "/auth/google?next=%2Ftro-choi";
const accessReady = fetch("/api/me", { credentials: "same-origin" })
  .then(async (res) => {
    if (res.ok) {
      const me = await res.json();
      access = "signed";
      return me.user?.name ?? "";
    }
    const body = await res.json().catch(() => ({}));
    if (
      res.status === 401 &&
      Array.isArray(body.providers) &&
      !body.providers.length
    )
      access = "open";
    return "";
  })
  .catch(() => "")
  .then((name) => {
    renderLogin(name);
  });

function renderLogin(name = "") {
  const box = $("tc-login");
  if (!box) return;
  if (access === "open") {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  box.classList.toggle("signed", access === "signed");
  const text = $("tc-login-text");
  const link = $("tc-login-link");
  if (access === "signed") {
    text.textContent = name
      ? `Đã đăng nhập: ${name}. Chơi không giới hạn.`
      : "Đã đăng nhập. Chơi không giới hạn.";
    link.hidden = true;
    return;
  }
  const left = trialLeft(store, vnDay(Date.now()));
  text.textContent = left
    ? `Bạn đang chơi thử: còn ${left}/${TRIAL_PER_DAY} lượt gọi hôm nay. Đăng nhập Google để chơi không giới hạn.`
    : "Đã hết lượt chơi thử hôm nay. Đăng nhập Google (miễn phí) để chơi tiếp.";
  link.hidden = false;
}

/** Cho chơi tiếp không; chưa đăng nhập thì trừ một lượt chơi thử. */
async function allowTurn() {
  await accessReady;
  if (access !== "trial") return true;
  const day = vnDay(Date.now());
  if (trialLeft(store, day) <= 0) {
    renderLogin();
    $("tc-login-dialog")?.showModal?.();
    return false;
  }
  useTrial(store, day);
  renderLogin();
  return true;
}

// ---------- Âm thanh tự tạo ----------
let audio = null;
function tone(freq, start, len, type = "triangle", vol = 0.15) {
  if (!$("tc-sound").checked) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime + start;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + len);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + len);
  } catch {
    /* trình duyệt không cho phát tiếng: chơi im lặng */
  }
}
const tick = () => tone(1400, 0, 0.03, "square", 0.05);
const fanfare = () =>
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35));
const beep = (high) => tone(high ? 880 : 440, 0, 0.18, "sine", 0.2);

// ---------- Lớp và danh sách ----------
function currentNames() {
  return state.classes.find((c) => c.title === state.current)?.names ?? [];
}

function persist() {
  saveState(store, state);
}

function renderClassSelect() {
  const sel = $("tc-class-select");
  sel.replaceChildren();
  for (const c of state.classes) {
    const opt = document.createElement("option");
    opt.value = c.title;
    opt.textContent = `${c.title} (${c.names.length})`;
    opt.selected = c.title === state.current;
    sel.append(opt);
  }
  sel.disabled = !state.classes.length;
  $("tc-edit").disabled = !state.classes.length;
}

function openDialog(isNew) {
  const cls = isNew
    ? null
    : state.classes.find((c) => c.title === state.current);
  $("tc-title").value = cls?.title ?? "";
  $("tc-names").value = cls?.names.join("\n") ?? "";
  $("tc-delete").hidden = !cls;
  $("tc-form").dataset.editing = cls?.title ?? "";
  updateNameCount();
  $("tc-dialog").showModal();
  (cls ? $("tc-names") : $("tc-title")).focus();
}

function updateNameCount() {
  const n = parseNames($("tc-names").value).length;
  $("tc-names-count").textContent = n ? `(${n} bạn)` : "";
}

function saveDialog() {
  const names = parseNames($("tc-names").value);
  if (names.length < 2) {
    $("tc-names").setCustomValidity("Cần ít nhất 2 tên để chơi.");
    $("tc-names").reportValidity();
    return false;
  }
  const editing = $("tc-form").dataset.editing;
  if (editing) state = removeClass(state, editing);
  state = upsertClass(state, $("tc-title").value, names);
  persist();
  resetRound();
  return true;
}

// ---------- Lượt gọi ----------
function resetRound() {
  called = [];
  renderClassSelect();
  renderHistory();
  renderGame();
}

function renderHistory() {
  const list = $("tc-called");
  list.replaceChildren(
    ...called.map((n) => {
      const li = document.createElement("li");
      li.textContent = n;
      return li;
    }),
  );
  const names = currentNames();
  const left = names.filter((n) => !called.includes(n)).length;
  $("tc-count").textContent = names.length
    ? `${names.length} bạn · còn ${left} bạn chưa gọi`
    : "Chưa có danh sách lớp";
  $("tc-reset").hidden = !called.length;
}

/** Bốc tên trước, rồi để trò chơi diễn cảnh tới đúng tên đó. */
function draw() {
  const res = pickName(currentNames(), called, $("tc-norepeat").checked);
  if (!res) return null;
  called = res.called;
  return res.name;
}

async function go() {
  if (busy) return;
  const names = currentNames();
  if (names.length < 2) return openDialog(!state.classes.length);
  if (!(await allowTurn())) return;
  if (busy) return;
  hideResult();
  // Đưa cả sân chơi vào giữa màn hình (máy chiếu thường thấp, dễ bị khuất).
  if (!document.fullscreenElement)
    $("tc-stage").scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  if (GAMES[game].tiles) return tilesRandom(GAMES[game]);
  busy = true;
  $("tc-go").disabled = true;
  const name = draw();
  try {
    await GAMES[game].play(name);
  } finally {
    busy = false;
    $("tc-go").disabled = false;
  }
  showResult(name);
}

function showResult(name) {
  renderHistory();
  if (game === "wheel") wheel.draw();
  $("tc-result-name").textContent = name;
  $("tc-result").hidden = false;
  fanfare();
  confetti();
  $("tc-again").focus();
}

function hideResult() {
  $("tc-result").hidden = true;
}

// ---------- Hiệu ứng hoa giấy ----------
function confetti() {
  if (reduceMotion) return;
  const canvas = $("tc-confetti");
  const ctx = canvas.getContext("2d");
  const w = (canvas.width = canvas.offsetWidth);
  const h = (canvas.height = canvas.offsetHeight);
  const bits = Array.from({ length: 140 }, () => ({
    x: w / 2 + (Math.random() - 0.5) * 80,
    y: h * 0.45,
    vx: (Math.random() - 0.5) * 16,
    vy: -6 - Math.random() * 12,
    r: Math.random() * Math.PI,
    s: 6 + Math.random() * 8,
    c: COLORS[Math.floor(Math.random() * COLORS.length)],
  }));
  const start = performance.now();
  (function frame(now) {
    ctx.clearRect(0, 0, w, h);
    for (const b of bits) {
      b.vy += 0.35;
      b.vx *= 0.99;
      b.x += b.vx;
      b.y += b.vy;
      b.r += 0.15;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.r);
      ctx.fillStyle = b.c;
      ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
      ctx.restore();
    }
    if (now - start < 3000 && !$("tc-result").hidden)
      requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, w, h);
  })(start);
}

// ---------- Tiện ích hoạt ảnh ----------
const easeOut = (t) => 1 - Math.pow(1 - t, 4);
function animate(ms, step) {
  if (reduceMotion) ms = Math.min(ms, 600);
  return new Promise((done) => {
    const start = performance.now();
    (function frame(now) {
      const t = Math.min(1, (now - start) / ms);
      step(t);
      if (t < 1) requestAnimationFrame(frame);
      else done();
    })(start);
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Trò 1: Vòng quay ----------
const wheel = {
  angle: 0,
  render() {
    const box = document.createElement("div");
    box.className = "tc-wheel";
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 900;
    const pin = document.createElement("div");
    pin.className = "tc-wheel-pin";
    const hub = document.createElement("div");
    hub.className = "tc-wheel-hub";
    hub.textContent = "lopso";
    box.append(canvas, pin, hub);
    $("tc-play").replaceChildren(box);
    this.canvas = canvas;
    this.draw();
  },
  draw() {
    const names = currentNames();
    const ctx = this.canvas.getContext("2d");
    const size = this.canvas.width;
    const r = size / 2 - 10;
    const n = Math.max(names.length, 1);
    const slice = (Math.PI * 2) / n;
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate((this.angle * Math.PI) / 180);
    const font = Math.max(14, Math.min(40, 620 / n + 8));
    names.forEach((name, i) => {
      // Ô i bắt đầu ở đỉnh (-90°) và đi theo chiều kim đồng hồ.
      const a0 = -Math.PI / 2 + i * slice;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, a0, a0 + slice);
      ctx.closePath();
      // Bạn đã được gọi: ô màu phấn nhạt, chữ xám đậm (vẫn đọc được).
      // Bạn đang được quay tới thì chưa tô nhạt, để không lộ kết quả.
      const done =
        name !== this.pending &&
        called.includes(name) &&
        $("tc-norepeat").checked;
      ctx.fillStyle = done ? "#ece6d6" : COLORS[i % COLORS.length];
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.save();
      ctx.rotate(a0 + slice / 2);
      ctx.fillStyle = done ? "#6b6457" : "#fff";
      ctx.font = `800 ${font}px "Baloo 2", Nunito, sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.shadowColor = done ? "transparent" : "#0005";
      ctx.shadowBlur = 3;
      const label = name.length > 18 ? name.slice(0, 17) + "…" : name;
      ctx.fillText(label, r - 24, 0, r - 120);
      ctx.restore();
    });
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = 16;
    ctx.strokeStyle = "#8a5a2b";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#f2c14e";
    ctx.stroke();
    ctx.restore();
  },
  async play(name) {
    const names = currentNames();
    const index = names.indexOf(name);
    const from = this.angle;
    const to = wheelAngle(index, names.length, from);
    let last = sliceAt(from, names.length);
    this.pending = name;
    await animate(5500, (t) => {
      this.angle = from + (to - from) * easeOut(t);
      const now = sliceAt(this.angle, names.length);
      if (now !== last) {
        last = now;
        tick();
      }
      this.draw();
    });
    this.pending = null;
  },
};

/** Trò dạng ô úp (lật thẻ, khu phố): mỗi ô giữ một tên đã trộn, bấm ô nào
 * mở ô đó; nút Bắt đầu cho đèn chạy qua các ô còn úp rồi mở một ô.
 * Trò nào có setup/visit (khu phố) thì có nhân vật đi tới từng ô. */
function tileGame({
  gridClass,
  tileClass,
  label,
  build,
  spread = 1.6,
  ...extra
}) {
  return {
    ...extra,
    tiles: true,
    order: [],
    flipped: new Set(),
    render() {
      const names = currentNames();
      this.order = shuffle(names);
      this.flipped = new Set();
      const grid = document.createElement("div");
      grid.className = gridClass;
      grid.style.setProperty(
        "--cols",
        String(Math.ceil(Math.sqrt(names.length * spread))),
      );
      this.order.forEach((name, i) => {
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = tileClass;
        tile.style.setProperty("--c", COLORS[i % COLORS.length]);
        tile.setAttribute("aria-label", `${label} số ${i + 1}`);
        build(tile, i + 1, name);
        tile.addEventListener("click", () => this.flip(i));
        grid.append(tile);
      });
      $("tc-play").replaceChildren(grid);
      this.setup?.(grid);
    },
    async flip(i) {
      if (busy || this.flipped.has(i)) return;
      const name = this.order[i];
      hideResult();
      if (this.visit) {
        busy = true;
        await this.visit($("tc-play").children[0].children[i]);
      }
      this.flipped.add(i);
      if (!called.includes(name) || !$("tc-norepeat").checked)
        called = [...called, name];
      const tile = $("tc-play").children[0].children[i];
      tile.classList.add("open");
      tile.setAttribute("aria-label", `${label} số ${i + 1}: ${name}`);
      tone(660, 0, 0.12);
      busy = true;
      await wait(reduceMotion ? 100 : 800);
      busy = false;
      showResult(name);
    },
  };
}

// ---------- Trò 2: Lật thẻ ----------
const cards = tileGame({
  gridClass: "tc-cards",
  tileClass: "tc-card",
  label: "Thẻ",
  build(tile, number, name) {
    const inner = document.createElement("span");
    inner.className = "tc-card-inner";
    const back = document.createElement("span");
    back.className = "tc-card-back";
    back.textContent = String(number);
    const face = document.createElement("span");
    face.className = "tc-card-face";
    face.textContent = name;
    inner.append(back, face);
    tile.append(inner);
  },
});

// ---------- Trò 5: Khu phố may mắn ----------
const street = tileGame({
  gridClass: "tc-street",
  tileClass: "tc-house",
  label: "Nhà",
  spread: 3.2,
  build(tile, number, name) {
    const house = picture(`house-${((number - 1) % HOUSES) + 1}`, "");
    const door = document.createElement("span");
    door.className = "tc-door";
    door.textContent = String(number);
    const sign = document.createElement("span");
    sign.className = "tc-sign";
    sign.textContent = name;
    tile.append(house, door, picture("gift", "tc-gift"), sign);
  },
  /** Ông già Noel đi dạo trên các con đường, chờ được gọi đi phát quà. */
  setup(grid) {
    this.santa = picture("santa", "tc-santa");
    this.santaX = null;
    grid.append(this.santa);
    requestAnimationFrame(() => this.walkTo(grid.children[0]));
    clearInterval(this.idle);
    if (reduceMotion) return;
    this.idle = setInterval(() => {
      if (!grid.isConnected) return clearInterval(this.idle);
      if (busy) return;
      const homes = grid.querySelectorAll(".tc-house:not(.open)");
      if (homes.length)
        this.walkTo(homes[Math.floor(Math.random() * homes.length)]);
    }, 2800);
  },
  /** Đưa ông già Noel tới đoạn đường trước cửa một nhà; trả về số ms đi. */
  walkTo(tile) {
    const s = this.santa;
    const x = tile.offsetLeft + tile.offsetWidth / 2 - s.offsetWidth / 2;
    const y = tile.offsetTop + tile.offsetHeight - s.offsetHeight - 6;
    const first = this.santaX === null;
    const dist = first ? 0 : Math.hypot(x - this.santaX, y - this.santaY);
    const secs = reduceMotion || first ? 0 : Math.min(1.4, 0.35 + dist / 600);
    if (!first && x !== this.santaX)
      s.style.setProperty("--dir", x < this.santaX ? "-1" : "1");
    s.style.transitionDuration = `${secs}s`;
    s.style.setProperty("--x", `${x}px`);
    s.style.setProperty("--y", `${y}px`);
    this.santaX = x;
    this.santaY = y;
    return secs * 1000;
  },
  async visit(tile) {
    const ms = this.walkTo(tile);
    await wait(ms + 150);
  },
});

/** Nút Bắt đầu ở trò dạng ô: đèn chạy qua các ô còn úp rồi mở một ô. */
async function tilesRandom(g) {
  const closed = g.order.map((_, i) => i).filter((i) => !g.flipped.has(i));
  if (!closed.length) {
    called = [];
    g.render();
    renderHistory();
    return;
  }
  busy = true;
  $("tc-go").disabled = true;
  const grid = $("tc-play").children[0];
  const target = closed[Math.floor(Math.random() * closed.length)];
  // Có nhân vật đi bộ thì ít bước hơn và chờ nhân vật đi tới từng nhà.
  const hops = reduceMotion ? 1 : g.visit ? 5 : 18;
  let at = -1;
  for (let k = 0; k < hops; k++) {
    grid.children[at]?.classList.remove("lit");
    at =
      k === hops - 1
        ? target
        : closed[Math.floor(Math.random() * closed.length)];
    grid.children[at].classList.add("lit");
    tick();
    if (g.visit) await g.visit(grid.children[at]);
    else await wait(60 + k * k * 1.2);
  }
  grid.children[at].classList.remove("lit");
  busy = false;
  $("tc-go").disabled = false;
  await g.flip(target);
}

// ---------- Trò 3: Đua thú ----------
const race = {
  render(players = null) {
    const names = currentNames();
    const shown = players ?? names.slice(0, RACE_MAX);
    const track = document.createElement("div");
    track.className = "tc-race";
    track.style.setProperty("--lanes", String(shown.length));
    this.runners = shown.map((name, i) => {
      const lane = document.createElement("div");
      lane.className = "tc-lane";
      const label = document.createElement("span");
      label.className = "tc-lane-name";
      label.textContent = name;
      const a = i % ANIMALS.length;
      const runner = picture(`animal-${a + 1}`, "tc-runner", ANIMALS[a]);
      lane.append(label, runner);
      track.append(lane);
      return runner;
    });
    const note = document.createElement("p");
    note.className = "tc-race-note";
    note.textContent =
      names.length > RACE_MAX
        ? `Mỗi lượt ${RACE_MAX} bạn được bốc ngẫu nhiên vào đường đua.`
        : "";
    $("tc-play").replaceChildren(track, note);
  },
  async play(name) {
    const names = currentNames();
    const others = shuffle(names.filter((n) => n !== name)).slice(
      0,
      RACE_MAX - 1,
    );
    const players = shuffle([name, ...others]);
    this.render(players);
    const winner = players.indexOf(name);
    const plan = racePlan(players.length, winner);
    for (const [k, high] of [
      [0, false],
      [1, false],
      [2, true],
    ]) {
      beep(high);
      if (k < 2) await wait(reduceMotion ? 50 : 450);
    }
    const steps = plan[0].length;
    let lastStep = -1;
    await animate(6000, (t) => {
      const f = t * steps;
      const s = Math.min(steps - 1, Math.floor(f));
      const frac = f - s;
      if (s !== lastStep && s % 4 === 0) tick();
      lastStep = s;
      this.runners.forEach((el, i) => {
        const prev = s === 0 ? 0 : plan[i][s - 1];
        const pos = prev + (plan[i][s] - prev) * frac;
        el.style.setProperty("--p", String(pos));
      });
    });
    this.runners[winner].classList.add("win");
    await wait(400);
  },
};

// ---------- Trò 4: Máy quay tên ----------
const slot = {
  render() {
    const box = document.createElement("div");
    box.className = "tc-slot";
    const windowEl = document.createElement("div");
    windowEl.className = "tc-slot-window";
    const strip = document.createElement("div");
    strip.className = "tc-slot-strip";
    const first = document.createElement("div");
    first.className = "tc-slot-item";
    first.textContent = "?";
    strip.append(first);
    windowEl.append(strip);
    const lever = document.createElement("div");
    lever.className = "tc-slot-lever";
    lever.setAttribute("aria-hidden", "true");
    box.append(windowEl, lever);
    $("tc-play").replaceChildren(box);
    this.strip = strip;
    this.lever = lever;
  },
  async play(name) {
    const names = currentNames();
    const pool = shuffle(names);
    const items = [];
    while (items.length < 40) items.push(...pool);
    items.length = 40;
    items.push(name);
    this.strip.replaceChildren(
      ...items.map((n) => {
        const el = document.createElement("div");
        el.className = "tc-slot-item";
        el.textContent = n;
        return el;
      }),
    );
    this.lever.classList.add("pull");
    setTimeout(() => this.lever.classList.remove("pull"), 500);
    const itemH = this.strip.firstElementChild.offsetHeight;
    const end = (items.length - 1) * itemH;
    let last = 0;
    await animate(5000, (t) => {
      const y = end * easeOut(t);
      this.strip.style.transform = `translateY(${-y}px)`;
      const idx = Math.floor(y / itemH);
      if (idx !== last) {
        last = idx;
        tick();
      }
    });
  },
};

// ---------- Trò 6: Đua bi kiểu máy pinball ----------
// Cả lớp mỗi bạn một viên bi; bi nảy qua chốt, nấm bật, hai tay đẩy ở đáy hất
// bi lên lại. Bi nào lọt qua khe giữa hai tay đẩy trước thì thắng (khoảng
// 15–20 giây). Trên bi chỉ ghi tên gọi, họ tên đầy đủ hiện ở bảng kết quả.
const marbles = {
  render() {
    this.players = currentNames();
    this.run = null;
    this.frame = 0;
    this.flash = PINBALL.bumpers.map(() => 0);
    const box = document.createElement("div");
    box.className = "tc-marbles";
    const canvas = document.createElement("canvas");
    canvas.width = PINBALL.w;
    canvas.height = PINBALL.h;
    canvas.setAttribute(
      "aria-label",
      `Máy pinball với bi của ${this.players.map(givenName).join(", ")}`,
    );
    box.append(canvas);
    $("tc-play").replaceChildren(box);
    this.canvas = canvas;
    this.draw();
  },
  /** Vị trí bi i ở khung hình hiện tại; null nếu bi đã lọt khỏi bàn. */
  at(i) {
    if (this.run) return this.run.paths[i][this.frame] ?? null;
    // Lúc chờ: bi xếp hàng trên đỉnh bàn.
    const perRow = 21;
    return [60 + (i % perRow) * 39, 36 + Math.floor(i / perRow) * 30];
  },
  draw() {
    const ctx = this.canvas.getContext("2d");
    const { w, h, ball, pegs, bumpers, walls } = PINBALL;
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    // Thành bàn bằng thép sáng.
    for (const wall of walls) {
      for (const [lw, c] of [
        [wall.r * 2 + 5, "#1f2a44"],
        [wall.r * 2, "#dfe6f2"],
      ]) {
        ctx.beginPath();
        ctx.moveTo(...wall.a);
        ctx.lineTo(...wall.b);
        ctx.lineWidth = lw;
        ctx.strokeStyle = c;
        ctx.stroke();
      }
    }
    for (const p of pegs) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd43b";
      ctx.shadowColor = "#ffd43b";
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#1f2a44";
      ctx.stroke();
    }
    bumpers.forEach((b, k) => {
      const lit = this.flash[k] > 0;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = lit ? "#fff3a0" : COLORS[(k * 3) % COLORS.length];
      ctx.shadowColor = lit ? "#fff3a0" : "transparent";
      ctx.shadowBlur = 24;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 4, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1f2a44";
      ctx.stroke();
    });
    // Hai tay đẩy.
    const lift = this.run ? flipLift(this.run.schedule, this.frame) : 0;
    for (let i = 0; i < 2; i++) {
      const [p, tip] = flipperEnds(i, lift);
      for (const [lw, c] of [
        [PINBALL.flipper.width * 2 + 6, "#1f2a44"],
        [PINBALL.flipper.width * 2, "#ff4d6d"],
        [4, "#ffffffaa"],
      ]) {
        ctx.beginPath();
        ctx.moveTo(...p);
        ctx.lineTo(...tip);
        ctx.lineWidth = lw;
        ctx.strokeStyle = c;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(p[0], p[1], 7, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd43b";
      ctx.fill();
    }
    ctx.textAlign = "center";
    ctx.font = '800 15px "Baloo 2", Nunito, sans-serif';
    this.players.forEach((name, i) => {
      const pt = this.at(i);
      if (!pt) return;
      const [x, y] = pt;
      const c = COLORS[i % COLORS.length];
      const g = ctx.createRadialGradient(x - 4, y - 5, 2, x, y, ball + 1);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.3, c);
      g.addColorStop(1, c);
      ctx.beginPath();
      ctx.arc(x, y, ball, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      const label = givenName(name);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#1f2a44";
      ctx.strokeText(label, x, y - ball - 4);
      ctx.fillStyle = "#fff";
      ctx.fillText(label, x, y - ball - 4);
    });
  },
  async play(name) {
    this.render();
    const winner = this.players.indexOf(name);
    for (const [k, high] of [
      [0, false],
      [1, false],
      [2, true],
    ]) {
      beep(high);
      if (k < 2) await wait(reduceMotion ? 50 : 450);
    }
    // Bi thắng lọt khỏi đáy sau 14–18 giây; cộng đếm ngược là 15–20 giây.
    this.run = pinballPaths(this.players.length, winner, Math.random, {
      from: 840,
      to: 1080,
    });
    const end = this.run.end + 20;
    let last = -1;
    await animate((end / 60) * 1000, (t) => {
      const f = Math.min(end - 1, Math.floor(t * end));
      const hits = new Set();
      for (let k = last + 1; k <= f; k++)
        for (const p of this.run.paths) {
          const q = p[k];
          if (!q?.[2]) continue;
          hits.add(q[2]);
          if (q[2] === 2)
            PINBALL.bumpers.forEach((b, j) => {
              if (Math.hypot(q[0] - b.x, q[1] - b.y) < b.r + PINBALL.ball + 4)
                this.flash[j] = 8;
            });
        }
      // Mỗi khung hình kêu tối đa một tiếng mỗi loại, kẻo cả lớp kêu ầm ĩ.
      if (hits.has(1)) tone(700 + Math.random() * 300, 0, 0.04, "sine", 0.03);
      if (hits.has(2)) tone(320, 0, 0.12, "square", 0.05);
      if (hits.has(3)) tone(180, 0, 0.08, "triangle", 0.08);
      this.flash = this.flash.map((v) => Math.max(0, v - (f - last)));
      last = f;
      this.frame = f;
      this.draw();
    });
  },
};

// ---------- Trò 7: UFO bắt học sinh ----------
// Mỗi bạn tự đi lung tung trên bãi cỏ theo nhịp riêng, đĩa bay lượn trên trời.
// Bấm Bắt đầu: đĩa bay lượn qua vài bạn rồi hút bạn được chọn lên tàu.
const ufo = {
  render() {
    const names = currentNames();
    const scene = document.createElement("div");
    scene.className = "tc-ufo-scene";
    const craft = document.createElement("div");
    craft.className = "tc-ufo";
    craft.setAttribute("aria-hidden", "true");
    const beam = document.createElement("span");
    beam.className = "tc-ufo-beam";
    craft.append(beam, picture("ufo", "tc-ufo-ship"));
    const crowd = document.createElement("div");
    crowd.className = "tc-crowd";
    this.kids = new Map();
    const now = performance.now();
    names.forEach((name, i) => {
      const kid = document.createElement("span");
      kid.className = "tc-kid";
      kid.style.setProperty("--c", COLORS[i % COLORS.length]);
      const face = picture(`kid-${(i % KIDS) + 1}`, "tc-kid-face");
      const label = document.createElement("span");
      label.className = "tc-kid-name";
      label.textContent = name;
      kid.append(face, label);
      kid.walkUntil = 0;
      kid.next = now + Math.random() * 3000;
      this.place(kid, 6 + Math.random() * 88, 4 + Math.random() * 32, 0);
      crowd.append(kid);
      this.kids.set(name, kid);
    });
    scene.append(craft, crowd);
    $("tc-play").replaceChildren(scene);
    this.scene = scene;
    this.craft = craft;
    this.target = null;
    this.craftNext = now + 1500;
    this.sync();
    // Đĩa bay chờ ở giữa phía trên.
    this.fly(scene.clientWidth / 2, 20, 0);
    clearInterval(this.timer);
    if (!reduceMotion) this.timer = setInterval(() => this.tick(), 200);
  },
  /** Bạn đã được gọi thì mờ đi; bạn đã bị hút lên thì ẩn. */
  sync(keep = null) {
    const off = $("tc-norepeat").checked;
    for (const [name, kid] of this.kids) {
      const done = off && name !== keep && called.includes(name);
      if (kid.classList.contains("lifted") && !done) {
        kid.classList.remove("lifted");
        kid.style.transform = "";
      }
      kid.classList.toggle("gone", done && !kid.classList.contains("lifted"));
    }
  },
  /** Đặt một bạn ở (x% bề ngang, y% chiều cao bãi cỏ), đi tới đó trong secs giây. */
  place(kid, x, y, secs) {
    kid.x = x;
    kid.y = y;
    kid.style.setProperty("--walk", `${secs}s`);
    kid.style.left = `${x}%`;
    kid.style.bottom = `${y}%`;
    // Bạn đứng gần (thấp hơn) che bạn đứng xa.
    kid.style.zIndex = String(100 - Math.round(y));
  },
  /** Mỗi nhịp: bạn nào nghỉ đủ thì đi tới một chỗ ngẫu nhiên; đĩa bay lượn. */
  tick() {
    if (!this.scene.isConnected) return clearInterval(this.timer);
    const now = performance.now();
    for (const kid of this.kids.values()) {
      if (kid === this.target || kid.classList.contains("lifted")) continue;
      if (now > kid.walkUntil) kid.classList.remove("walk");
      if (now < kid.next) continue;
      const x = Math.min(94, Math.max(6, kid.x + (Math.random() - 0.5) * 60));
      const y = 4 + Math.random() * 32;
      const secs = Math.max(0.8, Math.hypot(x - kid.x, (y - kid.y) / 2) / 10);
      this.place(kid, x, y, secs);
      kid.classList.add("walk");
      kid.walkUntil = now + secs * 1000;
      kid.next = kid.walkUntil + 400 + Math.random() * 2600;
    }
    if (!busy && now > this.craftNext) {
      const w = this.scene.clientWidth;
      const sky = this.scene.clientHeight * 0.58 - 120;
      this.fly(w * (0.1 + Math.random() * 0.8), 10 + Math.random() * sky, 2.4);
      this.craftNext = now + 2600 + Math.random() * 1800;
    }
  },
  fly(x, y, secs) {
    this.craft.style.transitionDuration = `${secs}s`;
    this.craft.style.transform = `translate(${x}px, ${Math.max(10, y)}px)`;
  },
  /** Đưa đĩa bay tới ngay trên đầu một bạn. */
  moveTo(kid, secs) {
    const box = this.scene.getBoundingClientRect();
    const r = kid.getBoundingClientRect();
    const x = r.left - box.left + r.width / 2;
    const y = Math.max(10, r.top - box.top - 150);
    this.fly(x, y, secs);
    return { x, y };
  },
  /** Giữ một bạn đứng yên đúng chỗ đang đi tới giữa chừng. */
  freeze(kid) {
    const cs = getComputedStyle(kid);
    const crowd = kid.parentElement;
    this.place(
      kid,
      (parseFloat(cs.left) / crowd.clientWidth) * 100,
      (parseFloat(cs.bottom) / crowd.clientHeight) * 100,
      0,
    );
    kid.classList.remove("walk");
  },
  async play(name) {
    this.sync(name);
    const target = this.kids.get(name);
    const pool = [...this.kids.values()].filter(
      (k) => !k.classList.contains("gone") && k !== target,
    );
    const hops = reduceMotion ? 0 : Math.min(4, pool.length);
    for (let k = 0; k < hops; k++) {
      const kid = pool[Math.floor(Math.random() * pool.length)];
      this.moveTo(kid, 0.7);
      tone(520 + k * 60, 0, 0.25, "sine", 0.08);
      await wait(750);
      this.craft.classList.add("scan");
      await wait(250);
      this.craft.classList.remove("scan");
    }
    this.target = target;
    this.freeze(target);
    const at = this.moveTo(target, 0.8);
    await wait(reduceMotion ? 50 : 900);
    this.craft.classList.add("beam-on");
    tone(220, 0, 1.2, "sawtooth", 0.05);
    tone(330, 0.1, 1.1, "sine", 0.08);
    await wait(reduceMotion ? 50 : 400);
    const r = target.getBoundingClientRect();
    const box = this.scene.getBoundingClientRect();
    const dy = at.y + 50 - (r.top - box.top);
    target.classList.add("lifted");
    target.style.transform = `translateY(${dy}px) scale(0.35)`;
    await wait(reduceMotion ? 100 : 1500);
    this.craft.classList.remove("beam-on");
    this.target = null;
    this.craftNext = performance.now() + 800;
  },
};

const GAMES = { wheel, cards, race, slot, street, marbles, ufo };

function renderGame() {
  const names = currentNames();
  if (names.length < 2) {
    const empty = document.createElement("div");
    empty.className = "tc-empty";
    const p = document.createElement("p");
    p.textContent = "Dán danh sách lớp để bắt đầu chơi.";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tc-btn big";
    btn.textContent = "Nhập danh sách lớp";
    btn.addEventListener("click", () => openDialog(!state.classes.length));
    empty.append(p, btn);
    $("tc-play").replaceChildren(empty);
    return;
  }
  GAMES[game].render();
  $("tc-go").textContent =
    game === "cards"
      ? "Bốc thẻ ngẫu nhiên"
      : game === "street"
        ? "Gõ cửa ngẫu nhiên"
        : "Bắt đầu";
}

// ---------- Gắn sự kiện ----------
function selectGame(next) {
  if (busy) return;
  game = next;
  for (const tab of document.querySelectorAll(".tc-games [role=tab]"))
    tab.setAttribute("aria-selected", String(tab.dataset.game === next));
  hideResult();
  renderGame();
}

for (const tab of document.querySelectorAll(".tc-games [role=tab]"))
  tab.addEventListener("click", () => selectGame(tab.dataset.game));

$("tc-go").addEventListener("click", go);
$("tc-again").addEventListener("click", () => {
  hideResult();
  go();
});
$("tc-close").addEventListener("click", () => {
  hideResult();
  if (game === "wheel") wheel.draw();
});
$("tc-reset").addEventListener("click", () => {
  if (busy) return;
  hideResult();
  resetRound();
});
$("tc-class-select").addEventListener("change", (e) => {
  state.current = e.target.value;
  persist();
  hideResult();
  resetRound();
});
$("tc-norepeat").addEventListener("change", () => {
  if (game === "wheel") wheel.draw();
});
$("tc-sound").addEventListener("change", () => {
  try {
    store.setItem("lopso.tro-choi.sound", $("tc-sound").checked ? "1" : "0");
  } catch {
    /* không lưu được thì thôi */
  }
});
$("tc-edit").addEventListener("click", () => openDialog(false));
$("tc-new").addEventListener("click", () => openDialog(true));
$("tc-names").addEventListener("input", () => {
  $("tc-names").setCustomValidity("");
  updateNameCount();
});
$("tc-sample").addEventListener("click", () => {
  $("tc-names").value = SAMPLE.join("\n");
  if (!$("tc-title").value) $("tc-title").value = "Lớp mẫu";
  updateNameCount();
});
$("tc-cancel").addEventListener("click", () => $("tc-dialog").close());
$("tc-delete").addEventListener("click", () => {
  const title = $("tc-form").dataset.editing;
  if (!title || !window.confirm(`Xoá lớp “${title}” khỏi máy này?`)) return;
  state = removeClass(state, title);
  persist();
  $("tc-dialog").close();
  resetRound();
});
$("tc-form").addEventListener("submit", (e) => {
  if (!saveDialog()) e.preventDefault();
});
$("tc-full").addEventListener("click", () => {
  const stage = $("tc-stage");
  if (document.fullscreenElement) document.exitFullscreen();
  else stage.requestFullscreen?.().catch(() => {});
});
document.addEventListener("fullscreenchange", () => {
  $("tc-full").textContent = document.fullscreenElement
    ? "Thoát toàn màn hình"
    : "Toàn màn hình";
  if (game === "wheel" && currentNames().length >= 2) wheel.draw();
});
$("tc-login-close")?.addEventListener("click", () =>
  $("tc-login-dialog").close(),
);
document.addEventListener("keydown", (e) => {
  if (e.code !== "Space" && e.key !== "Enter") return;
  if ($("tc-dialog").open || $("tc-login-dialog")?.open) return;
  const t = e.target;
  if (
    t instanceof HTMLElement &&
    t.closest("input, textarea, select, button, a")
  )
    return;
  e.preventDefault();
  if (!$("tc-result").hidden) hideResult();
  go();
});

$("tc-sound").checked = store.getItem("lopso.tro-choi.sound") !== "0";
resetRound();
