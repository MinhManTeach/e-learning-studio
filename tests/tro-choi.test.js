// Kiểm tra phần logic của trò chơi gọi tên (public/tro-choi/logic.js).
import { describe, expect, it } from "vitest";
import {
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
} from "../public/tro-choi/logic.js";

/** Bộ sinh số "ngẫu nhiên" lặp lại được, để bài kiểm tra luôn ra cùng kết quả. */
function seeded(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

describe("parseNames", () => {
  it("tách mỗi dòng một tên, bỏ số thứ tự, dòng trống và tên trùng", () => {
    const text =
      "1. Nguyễn Văn An\n2) Trần  Thị Bình\n\n03 - Lê Chi\nnguyễn văn an\n  Hà  ";
    expect(parseNames(text)).toEqual([
      "Nguyễn Văn An",
      "Trần Thị Bình",
      "Lê Chi",
      "Hà",
    ]);
  });

  it("nhận cả danh sách cách nhau bằng dấu phẩy hoặc cột Excel", () => {
    expect(parseNames("An, Bình; Chi\tDũng")).toEqual([
      "An",
      "Bình",
      "Chi",
      "Dũng",
    ]);
  });

  it("không xoá chữ số nằm trong tên", () => {
    expect(parseNames("Tổ 2")).toEqual(["Tổ 2"]);
  });
});

describe("pickName", () => {
  const names = ["An", "Bình", "Chi"];

  it("không gọi lại bạn đã gọi cho tới khi cả lớp được gọi", () => {
    const rand = seeded(7);
    let called = [];
    const seen = [];
    for (let i = 0; i < 3; i++) {
      const res = pickName(names, called, true, rand);
      seen.push(res.name);
      called = res.called;
    }
    expect([...seen].sort()).toEqual([...names].sort());
    const next = pickName(names, called, true, rand);
    expect(next.newRound).toBe(true);
    expect(next.called).toEqual([next.name]);
  });

  it("trả về null khi chưa có danh sách", () => {
    expect(pickName([], [], true)).toBeNull();
  });
});

describe("vòng quay", () => {
  it("luôn dừng đúng ô của bạn được bốc, quay thêm nhiều vòng", () => {
    const rand = seeded(3);
    for (const count of [2, 7, 30, 45]) {
      let angle = 123;
      for (let index = 0; index < count; index++) {
        const to = wheelAngle(index, count, angle, 6, rand);
        expect(to - angle).toBeGreaterThan(5 * 360);
        expect(sliceAt(to, count)).toBe(index);
        angle = to;
      }
    }
  });
});

describe("đua thú", () => {
  it("bạn được bốc về đích, các bạn khác chưa tới đích", () => {
    const plan = racePlan(8, 3, 40, seeded(5));
    plan.forEach((lane, i) => {
      const end = lane[lane.length - 1];
      if (i === 3) expect(end).toBeCloseTo(1);
      else expect(end).toBeLessThan(1);
      for (let k = 1; k < lane.length; k++)
        expect(lane[k]).toBeGreaterThan(lane[k - 1]);
    });
  });
});

describe("shuffle", () => {
  it("giữ nguyên các phần tử, không sửa mảng gốc", () => {
    const list = [1, 2, 3, 4, 5];
    const out = shuffle(list, seeded(9));
    expect([...out].sort()).toEqual(list);
    expect(list).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("lưu danh sách lớp trên máy", () => {
  function memory() {
    const data = new Map();
    return {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, String(v)),
    };
  }

  it("lưu, đọc lại, sửa và xoá lớp", () => {
    const store = memory();
    let state = loadState(store);
    expect(state).toEqual({ classes: [], current: null });
    state = upsertClass(state, "4A1", ["An", "Bình"]);
    state = upsertClass(state, "4A2", ["Chi", "Dũng"]);
    state = upsertClass(state, "4A1", ["An", "Bình", "Hà"]);
    saveState(store, state);
    const again = loadState(store);
    expect(again.current).toBe("4A1");
    expect(again.classes.map((c) => c.title)).toEqual(["4A1", "4A2"]);
    expect(again.classes[0].names).toHaveLength(3);
    expect(removeClass(again, "4A1")).toEqual({
      classes: [{ title: "4A2", names: ["Chi", "Dũng"] }],
      current: "4A2",
    });
  });

  it("bỏ qua dữ liệu hỏng", () => {
    const store = memory();
    store.setItem("lopso.tro-choi.v1", "{hỏng");
    expect(loadState(store)).toEqual({ classes: [], current: null });
  });
});

describe("givenName", () => {
  it("lấy chữ cuối của họ tên", () => {
    expect(givenName("  Nguyễn  Văn An ")).toBe("An");
    expect(givenName("Vy")).toBe("Vy");
  });
});

describe("pinballPaths", () => {
  it("bi được chọn lọt xuống trong 14–18 giây và trước mọi bi khác", () => {
    for (const winner of [0, 7, 24]) {
      const { paths, end } = pinballPaths(25, winner, seeded(winner + 3), {
        from: 840,
        to: 1080,
      });
      expect(paths[winner]).toHaveLength(end);
      expect(end).toBeGreaterThanOrEqual(840);
      expect(end).toBeLessThanOrEqual(1080);
      expect(paths[winner].at(-1)[1]).toBeGreaterThan(PINBALL.h);
      paths.forEach((p, i) => {
        if (i !== winner) expect(p.length).toBeGreaterThan(end);
        for (const [x] of p) {
          expect(x).toBeGreaterThanOrEqual(PINBALL.ball);
          expect(x).toBeLessThanOrEqual(PINBALL.w - PINBALL.ball);
        }
      });
    }
  });

  it("tay đẩy hất bi lên lại", () => {
    const { paths } = pinballPaths(10, 0, seeded(9));
    const kicks = paths.flat().filter((q) => q[2] === 3).length;
    expect(kicks).toBeGreaterThan(10);
  });
});

describe("chơi thử khi chưa đăng nhập", () => {
  const memory = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  };
  it("cho 3 lượt mỗi ngày, hết thì dừng, sang ngày mới (giờ Việt Nam) thì có lại", () => {
    const s = memory();
    const day = vnDay(Date.UTC(2026, 11, 8, 16, 59)); // 23:59 ngày 8/12 giờ VN
    expect(day).toBe("2026-12-08");
    expect(trialLeft(s, day)).toBe(TRIAL_PER_DAY);
    expect(useTrial(s, day)).toBe(2);
    expect(useTrial(s, day)).toBe(1);
    expect(useTrial(s, day)).toBe(0);
    expect(useTrial(s, day)).toBe(0);
    expect(trialLeft(s, day)).toBe(0);
    const next = vnDay(Date.UTC(2026, 11, 8, 17, 0)); // 00:00 ngày 9/12 giờ VN
    expect(next).toBe("2026-12-09");
    expect(trialLeft(s, next)).toBe(TRIAL_PER_DAY);
  });
  it("dữ liệu hỏng thì coi như chưa dùng lượt nào", () => {
    const s = memory();
    s.setItem("lopso.tro-choi.trial", "{hỏng");
    expect(trialLeft(s, "2026-12-08")).toBe(TRIAL_PER_DAY);
  });
});
