// Phần "bộ não" của trò chơi gọi tên: không đụng tới giao diện, nên kiểm tra
// tự động được (tests/tro-choi.test.ts). Giao diện nằm trong app.js.

/** Tách danh sách lớp dán vào: mỗi dòng một tên (hoặc cách nhau bằng dấu
 * phẩy/chấm phẩy), bỏ số thứ tự đầu dòng như "1." "2)" "03 -", bỏ dòng trống
 * và tên trùng. */
export function parseNames(text) {
  const seen = new Set();
  const names = [];
  for (const raw of String(text ?? "").split(/[\n\r;,\t]+/)) {
    const name = raw
      .replace(/^\s*\d+\s*[.)\-:]?\s+/, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);
    if (!name) continue;
    const key = name.toLocaleLowerCase("vi");
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names.slice(0, 200);
}

/** Trộn ngẫu nhiên (Fisher–Yates), trả về mảng mới. */
export function shuffle(list, rand = Math.random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Bốc một tên. Khi bật "không gọi lại", chỉ bốc trong những bạn chưa được
 * gọi; gọi hết cả lớp thì bắt đầu vòng mới. Trả về { name, called, round }. */
export function pickName(names, called, noRepeat, rand = Math.random) {
  if (!names.length) return null;
  let pool = noRepeat ? names.filter((n) => !called.includes(n)) : names;
  let nextCalled = called;
  let newRound = false;
  if (!pool.length) {
    pool = names;
    nextCalled = [];
    newRound = true;
  }
  const name = pool[Math.floor(rand() * pool.length)];
  return { name, called: [...nextCalled, name], newRound };
}

/** Góc (độ) vòng quay cần quay tới để ô `index` dừng dưới kim ở đỉnh.
 * Ô 0 bắt đầu ở đỉnh, các ô đi theo chiều kim đồng hồ. Thêm vài vòng cho
 * hồi hộp và lệch ngẫu nhiên trong ô để không lần nào giống lần nào. */
export function wheelAngle(
  index,
  count,
  current,
  turns = 6,
  rand = Math.random,
) {
  const slice = 360 / count;
  const inside = (0.15 + rand() * 0.7) * slice;
  const target = 360 - (index * slice + inside);
  const base = current - (((current % 360) + 360) % 360);
  return base + turns * 360 + target;
}

/** Ô nào đang nằm dưới kim khi vòng quay ở góc `angle`. */
export function sliceAt(angle, count) {
  const slice = 360 / count;
  const a = (((360 - (angle % 360)) % 360) + 360) % 360;
  return Math.floor(a / slice) % count;
}

/** Lịch chạy của trò đua thú: mỗi bạn có quãng đường theo từng nhịp, bạn
 * thắng (đã bốc trước) về đích đầu tiên, các bạn khác về sau một chút. */
export function racePlan(count, winner, steps = 40, rand = Math.random) {
  const finish = steps;
  return Array.from({ length: count }, (_, i) => {
    const end = i === winner ? finish : finish + 2 + Math.floor(rand() * 10);
    const speeds = Array.from({ length: steps }, () => 0.4 + rand());
    const sum = speeds.reduce((a, b) => a + b, 0);
    let pos = 0;
    // Vị trí (0..1 của đường đua) sau mỗi nhịp; bạn không thắng chỉ tới
    // steps/end đường đua khi bạn thắng chạm đích.
    return speeds.map((s) => (pos += (s / sum) * (finish / end)));
  });
}

/** Tên gọi (chữ cuối) của một họ tên tiếng Việt: "Nguyễn Văn An" → "An". */
export function givenName(fullName) {
  return String(fullName).trim().split(/\s+/).pop();
}

// ---- Đua bi kiểu máy pinball: bàn 900×600, bi nảy qua chốt và nấm bật,
// hai tay đẩy ở đáy hất bi lên lại; bi lọt qua khe giữa hai tay đẩy là thắng ----

const BUMPERS = [
  { x: 250, y: 205, r: 28, bounce: 1.05 },
  { x: 650, y: 205, r: 28, bounce: 1.05 },
  { x: 450, y: 310, r: 32, bounce: 1.05 },
];
const FLIPPER = { length: 132, width: 10, rest: 0.5, up: -0.42 };
export const PINBALL = {
  w: 900,
  h: 600,
  ball: 13,
  bumpers: BUMPERS,
  // Chốt nhỏ xếp so le, bỏ những chốt nằm đè lên nấm bật.
  pegs: Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 10 }, (_, k) => ({
      x: 60 + k * 90 + (row % 2 ? 45 : 0),
      y: 120 + row * 58,
      r: 7,
      bounce: 0.5,
    })),
  )
    .flat()
    .filter(
      (p) =>
        p.x < 860 &&
        !BUMPERS.some((b) => Math.hypot(p.x - b.x, p.y - b.y) < b.r + 34),
    ),
  // Thành bàn (đoạn thẳng có độ dày r): hai bên, trần, hai dốc dẫn xuống tay đẩy.
  walls: [
    { a: [26, 0], b: [26, 440], r: 5 },
    { a: [874, 0], b: [874, 440], r: 5 },
    { a: [0, 12], b: [900, 12], r: 5 },
    { a: [26, 440], b: [300, 525], r: 5 },
    { a: [874, 440], b: [600, 525], r: 5 },
  ],
  pivots: [
    [300, 525],
    [600, 525],
  ],
  flipper: FLIPPER,
};

/** Lịch bật tay đẩy dùng chung cho mọi bi: mảng khung hình bắt đầu mỗi lần bật. */
export function flipSchedule(frames, rand = Math.random) {
  const starts = [];
  for (let f = 20 + Math.floor(rand() * 30); f < frames;)
    (starts.push(f), (f += 28 + Math.floor(rand() * 40)));
  return starts;
}

/** Độ nâng của tay đẩy ở khung hình f: 0 = nằm nghỉ, 1 = hất lên hết cỡ. */
export function flipLift(schedule, f) {
  let s = -1;
  for (const start of schedule) if (start <= f) s = start;
  if (s < 0) return 0;
  const k = f - s;
  if (k < 6) return k / 6; // hất lên nhanh
  if (k < 14) return 1; // giữ
  if (k < 24) return 1 - (k - 14) / 10; // hạ xuống
  return 0;
}

/** Hai đầu của tay đẩy thứ i (0 trái, 1 phải) khi nâng `lift`. */
export function flipperEnds(i, lift) {
  const [px, py] = PINBALL.pivots[i];
  const a = FLIPPER.rest + (FLIPPER.up - FLIPPER.rest) * lift;
  const dir = i === 0 ? 1 : -1;
  return [
    [px, py],
    [
      px + dir * Math.cos(a) * FLIPPER.length,
      py + Math.sin(a) * FLIPPER.length,
    ],
  ];
}

/** Đẩy bi ra khỏi một đoạn thẳng dày r; vs là vận tốc của điểm chạm (tay đẩy
 * đang hất thì khác 0). Trả về true nếu có chạm. */
function bounceOff(s, a, b, r, e, vs = [0, 0]) {
  const [ax, ay] = a;
  const dx = b[0] - ax;
  const dy = b[1] - ay;
  const t = Math.max(
    0,
    Math.min(1, ((s.x - ax) * dx + (s.y - ay) * dy) / (dx * dx + dy * dy)),
  );
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  const d = Math.hypot(s.x - cx, s.y - cy);
  const min = PINBALL.ball + r;
  if (d >= min || d === 0) return false;
  const nx = (s.x - cx) / d;
  const ny = (s.y - cy) / d;
  s.x = cx + nx * min;
  s.y = cy + ny * min;
  const rx = s.vx - vs[0];
  const ry = s.vy - vs[1];
  const dot = rx * nx + ry * ny;
  if (dot < 0) {
    s.vx = rx - (1 + e) * dot * nx + vs[0];
    s.vy = ry - (1 + e) * dot * ny + vs[1];
  }
  return true;
}

/** Mô phỏng một viên bi thả ở (startX, 36) từ khung hình `delay`: trả về vị
 * trí [x, y, chạm] của từng khung hình (60 hình/giây) cho tới khi bi lọt khỏi
 * đáy bàn hoặc hết `frames` khung hình. chạm: 1 chốt, 2 nấm, 3 tay đẩy. */
export function dropPath(startX, delay, schedule, frames, rand = Math.random) {
  const { w, h, ball, pegs, bumpers, walls } = PINBALL;
  const things = [...pegs, ...bumpers];
  const s = { x: startX, y: 36, vx: (rand() - 0.5) * 2, vy: 0 };
  const path = [];
  for (let f = 0; f < frames; f++) {
    if (f < delay) {
      path.push([s.x, s.y, 0]);
      continue;
    }
    s.vy += 0.09;
    s.x += s.vx;
    s.y += s.vy;
    let hit = 0;
    for (const o of things) {
      const dx = s.x - o.x;
      const dy = s.y - o.y;
      const d = Math.hypot(dx, dy);
      const min = ball + o.r;
      if (d >= min || d === 0) continue;
      const nx = dx / d;
      const ny = dy / d;
      s.x = o.x + nx * min;
      s.y = o.y + ny * min;
      const dot = s.vx * nx + s.vy * ny;
      if (dot < 0) {
        s.vx -= (1 + o.bounce) * dot * nx;
        s.vy -= (1 + o.bounce) * dot * ny;
        hit = o.r > 10 ? 2 : 1;
      }
      // Lệch nhẹ ngẫu nhiên để bi không nằm yên trên đỉnh chốt.
      s.vx += (rand() - 0.5) * 0.8;
    }
    for (const wall of walls) bounceOff(s, wall.a, wall.b, wall.r, 0.5);
    const lift = flipLift(schedule, f);
    const rising = lift > flipLift(schedule, f - 1);
    for (let i = 0; i < 2; i++) {
      const [p, tip] = flipperEnds(i, lift);
      // Vận tốc điểm chạm khi tay đẩy đang hất: quay quanh trục, nhanh dần ra đầu tay.
      let vs = [0, 0];
      if (rising) {
        const omega = ((FLIPPER.up - FLIPPER.rest) / 6) * (i === 0 ? 1 : -1);
        const rx = s.x - p[0];
        const ry = s.y - p[1];
        vs = [-omega * ry, omega * rx];
      }
      if (bounceOff(s, p, tip, FLIPPER.width, 0.3, vs) && rising) hit = 3;
    }
    const speed = Math.hypot(s.vx, s.vy);
    if (speed > 10) {
      s.vx *= 10 / speed;
      s.vy *= 10 / speed;
    }
    s.x = Math.min(w - ball, Math.max(ball, s.x));
    path.push([s.x, s.y, hit]);
    if (s.y > h + ball) return path;
  }
  return path;
}

/** Đường đi cho `count` viên bi trên cùng một lịch tay đẩy. Bi `winner` (đã
 * bốc trước) lọt khỏi đáy trong khoảng `from`–`to` khung hình; mọi bi khác
 * lọt sau đó ít nhất `margin` khung hình (hoặc chưa lọt). Bi không va nhau nên
 * thử lại từng bi riêng vẫn đúng luật vật lý. Trả về { paths, schedule, end }. */
export function pinballPaths(
  count,
  winner,
  rand = Math.random,
  { from = 900, to = 1200, margin = 30 } = {},
) {
  const schedule = flipSchedule(to + margin + 60, rand);
  const startX = () => 70 + rand() * (PINBALL.w - 140);
  const delay = (i) => Math.round((i / Math.max(1, count)) * 150);
  const drained = (p, frames) => p.length < frames;
  // Bi nằm yên một chỗ suốt 2 giây cuối (kẹt ở góc) trông như bị lỗi: bỏ.
  const stuck = (p) => {
    const [x1, y1] = p.at(-1);
    const [x0, y0] = p.at(-121) ?? p[0];
    return Math.hypot(x1 - x0, y1 - y0) < 5;
  };
  let win = null;
  let best = null;
  for (let tries = 0; tries < 600 && !win; tries++) {
    const p = dropPath(startX(), delay(winner), schedule, to + 1, rand);
    if (drained(p, to + 1) && p.length >= from) win = p;
    else if (
      drained(p, to + 1) &&
      (!best || Math.abs(p.length - from) < Math.abs(best.length - from))
    )
      best = p;
  }
  win ??= best;
  const end = win.length;
  const frames = end + margin;
  const paths = Array.from({ length: count }, (_, i) => {
    if (i === winner) return win;
    let p;
    do p = dropPath(startX(), delay(i), schedule, frames, rand);
    while (drained(p, frames) || stuck(p));
    return p;
  });
  return { paths, schedule, end };
}

// ---- Lưu danh sách lớp trên máy (localStorage), không gửi đi đâu cả ----

const KEY = "lopso.tro-choi.v1";

export function loadState(storage) {
  try {
    const data = JSON.parse(storage.getItem(KEY) ?? "null");
    if (data && Array.isArray(data.classes)) return data;
  } catch {
    /* dữ liệu hỏng: bắt đầu lại */
  }
  return { classes: [], current: null };
}

export function saveState(storage, state) {
  try {
    storage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** Thêm hoặc cập nhật một lớp theo tên lớp. */
export function upsertClass(state, title, names) {
  const clean =
    String(title ?? "")
      .trim()
      .slice(0, 40) || "Lớp của tôi";
  const classes = state.classes.filter((c) => c.title !== clean);
  classes.unshift({ title: clean, names });
  return { classes: classes.slice(0, 20), current: clean };
}

export function removeClass(state, title) {
  const classes = state.classes.filter((c) => c.title !== title);
  return {
    classes,
    current:
      state.current === title ? (classes[0]?.title ?? null) : state.current,
  };
}

// ---- Chơi thử khi chưa đăng nhập: mỗi ngày vài lượt gọi trên máy này ----

export const TRIAL_PER_DAY = 3;
const TRIAL_KEY = "lopso.tro-choi.trial";

/** Ngày theo giờ Việt Nam (UTC+7), ví dụ "2026-12-08". */
export function vnDay(ms) {
  return new Date(ms + 7 * 3_600_000).toISOString().slice(0, 10);
}

/** Số lượt chơi thử còn lại hôm nay. */
export function trialLeft(storage, day, perDay = TRIAL_PER_DAY) {
  try {
    const data = JSON.parse(storage.getItem(TRIAL_KEY) ?? "null");
    const used = data && data.day === day ? Number(data.used) || 0 : 0;
    return Math.max(0, perDay - used);
  } catch {
    return perDay;
  }
}

/** Ghi thêm một lượt chơi thử; trả về số lượt còn lại. */
export function useTrial(storage, day, perDay = TRIAL_PER_DAY) {
  const left = trialLeft(storage, day, perDay);
  if (left <= 0) return 0;
  try {
    storage.setItem(
      TRIAL_KEY,
      JSON.stringify({ day, used: perDay - left + 1 }),
    );
  } catch {
    /* không lưu được thì thôi */
  }
  return left - 1;
}
