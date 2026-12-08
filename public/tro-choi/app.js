// Trò chơi gọi tên học sinh của lopso.vn: code, hình vẽ và âm thanh đều tự
// làm (vẽ bằng canvas/CSS, âm thanh tạo bằng Web Audio), không tải gì từ
// bên ngoài. Tên học sinh luôn được đưa vào trang bằng textContent nên một
// tên lạ như "<b>" cũng chỉ hiện ra như chữ thường.
import {
  loadState,
  parseNames,
  pickName,
  racePlan,
  removeClass,
  saveState,
  shuffle,
  sliceAt,
  upsertClass,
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
const ANIMALS = [
  "🐢",
  "🐇",
  "🦊",
  "🐼",
  "🐸",
  "🐧",
  "🐨",
  "🦁",
  "🐯",
  "🐷",
  "🐮",
  "🐔",
];
const RACE_MAX = 8;

let state = loadState(store);
let game = "wheel";
let called = [];
let busy = false;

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
  hideResult();
  // Đưa cả sân chơi vào giữa màn hình (máy chiếu thường thấp, dễ bị khuất).
  if (!document.fullscreenElement)
    $("tc-stage").scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  if (game === "cards") return cardsRandom();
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

// ---------- Trò 2: Lật thẻ ----------
const cards = {
  order: [],
  flipped: new Set(),
  render() {
    const names = currentNames();
    this.order = shuffle(names);
    this.flipped = new Set();
    const grid = document.createElement("div");
    grid.className = "tc-cards";
    grid.style.setProperty(
      "--cols",
      String(Math.ceil(Math.sqrt(names.length * 1.6))),
    );
    this.order.forEach((name, i) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "tc-card";
      card.style.setProperty("--c", COLORS[i % COLORS.length]);
      card.setAttribute("aria-label", `Thẻ số ${i + 1}`);
      const inner = document.createElement("span");
      inner.className = "tc-card-inner";
      const back = document.createElement("span");
      back.className = "tc-card-back";
      back.textContent = String(i + 1);
      const face = document.createElement("span");
      face.className = "tc-card-face";
      face.textContent = name;
      inner.append(back, face);
      card.append(inner);
      card.addEventListener("click", () => this.flip(i));
      grid.append(card);
    });
    $("tc-play").replaceChildren(grid);
  },
  async flip(i) {
    if (busy || this.flipped.has(i)) return;
    const name = this.order[i];
    hideResult();
    this.flipped.add(i);
    if (!called.includes(name) || !$("tc-norepeat").checked)
      called = [...called, name];
    const card = $("tc-play").children[0].children[i];
    card.classList.add("open");
    card.setAttribute("aria-label", `Thẻ số ${i + 1}: ${name}`);
    tone(660, 0, 0.12);
    busy = true;
    await wait(reduceMotion ? 100 : 700);
    busy = false;
    showResult(name);
  },
};

/** Nút Bắt đầu ở trò lật thẻ: đèn chạy qua các thẻ úp rồi lật một thẻ. */
async function cardsRandom() {
  const closed = cards.order
    .map((_, i) => i)
    .filter((i) => !cards.flipped.has(i));
  if (!closed.length) {
    called = [];
    cards.render();
    renderHistory();
    return;
  }
  busy = true;
  $("tc-go").disabled = true;
  const grid = $("tc-play").children[0];
  const target = closed[Math.floor(Math.random() * closed.length)];
  const hops = reduceMotion ? 1 : 18;
  let at = -1;
  for (let k = 0; k < hops; k++) {
    grid.children[at]?.classList.remove("lit");
    at =
      k === hops - 1
        ? target
        : closed[Math.floor(Math.random() * closed.length)];
    grid.children[at].classList.add("lit");
    tick();
    await wait(60 + k * k * 1.2);
  }
  grid.children[at].classList.remove("lit");
  busy = false;
  $("tc-go").disabled = false;
  await cards.flip(target);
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
      const runner = document.createElement("span");
      runner.className = "tc-runner";
      runner.textContent = ANIMALS[i % ANIMALS.length];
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

const GAMES = { wheel, cards, race, slot };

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
  $("tc-go").textContent = game === "cards" ? "Bốc thẻ ngẫu nhiên" : "Bắt đầu";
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
document.addEventListener("keydown", (e) => {
  if (e.code !== "Space" && e.key !== "Enter") return;
  if ($("tc-dialog").open) return;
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
