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
