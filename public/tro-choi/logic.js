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

// ---- Đua bi kiểu pinball: bàn 900×540, bi rơi qua chốt và nấm bật ----

const BUMPERS = [
  { x: 250, y: 215, r: 28, bounce: 1.05 },
  { x: 650, y: 215, r: 28, bounce: 1.05 },
  { x: 450, y: 345, r: 32, bounce: 1.05 },
];
export const PINBALL = {
  w: 900,
  h: 540,
  ball: 15,
  bumpers: BUMPERS,
  // Chốt nhỏ xếp so le, bỏ những chốt nằm đè lên nấm bật.
  pegs: Array.from({ length: 6 }, (_, row) =>
    Array.from({ length: 10 }, (_, k) => ({
      x: 45 + k * 90 + (row % 2 ? 45 : 0),
      y: 125 + row * 62,
      r: 7,
      bounce: 0.5,
    })),
  )
    .flat()
    .filter(
      (p) =>
        p.x < 900 - 30 &&
        !BUMPERS.some((b) => Math.hypot(p.x - b.x, p.y - b.y) < b.r + 34),
    ),
};

/** Mô phỏng một viên bi thả ở (startX, 40): trả về vị trí [x, y, chạm] của
 * từng khung hình (60 hình/giây) cho tới khi bi rơi khỏi đáy bàn, hoặc null
 * nếu bi kẹt quá 15 giây. */
export function dropPath(startX, rand = Math.random) {
  const { w, h, ball, pegs, bumpers } = PINBALL;
  const things = [...pegs, ...bumpers];
  let x = startX;
  let y = 40;
  let vx = (rand() - 0.5) * 2;
  let vy = 0;
  const path = [];
  for (let f = 0; f < 60 * 15; f++) {
    vy += 0.07;
    x += vx;
    y += vy;
    let hit = 0;
    if (x < ball || x > w - ball) {
      x = Math.min(w - ball, Math.max(ball, x));
      vx = -vx * 0.7;
    }
    for (const o of things) {
      const dx = x - o.x;
      const dy = y - o.y;
      const d = Math.hypot(dx, dy);
      const min = ball + o.r;
      if (d >= min || d === 0) continue;
      const nx = dx / d;
      const ny = dy / d;
      x = o.x + nx * min;
      y = o.y + ny * min;
      const dot = vx * nx + vy * ny;
      if (dot < 0) {
        vx -= (1 + o.bounce) * dot * nx;
        vy -= (1 + o.bounce) * dot * ny;
        hit = o.r > 10 ? 2 : 1;
      }
      // Lệch nhẹ ngẫu nhiên để bi không nằm yên trên đỉnh chốt.
      vx += (rand() - 0.5) * 0.8;
    }
    const speed = Math.hypot(vx, vy);
    if (speed > 7) {
      vx *= 7 / speed;
      vy *= 7 / speed;
    }
    path.push([x, y, hit]);
    if (y > h + ball) return path;
  }
  return null;
}

/** Đường rơi cho `count` viên bi; bi `winner` (đã bốc trước) rơi khỏi đáy
 * sớm nhất, trước bi về nhì ít nhất `margin` khung hình. Bi không va nhau
 * nên đổi đường giữa các bi vẫn đúng luật vật lý. */
export function pinballPaths(count, winner, rand = Math.random, margin = 10) {
  const lane = (i) =>
    count === 1 ? PINBALL.w / 2 : 80 + (i * (PINBALL.w - 160)) / (count - 1);
  let paths;
  for (let tries = 0; tries < 40; tries++) {
    paths = Array.from({ length: count }, (_, i) => {
      let p = null;
      while (!p) p = dropPath(lane(i) + (rand() - 0.5) * 30, rand);
      return p;
    });
    const lengths = paths.map((p) => p.length).sort((a, b) => a - b);
    if (count === 1 || lengths[1] - lengths[0] >= margin) break;
  }
  const fastest = paths.reduce(
    (best, p, i) => (p.length < paths[best].length ? i : best),
    0,
  );
  [paths[winner], paths[fastest]] = [paths[fastest], paths[winner]];
  return paths;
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
