import { afterEach, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { Store } from "../server/web/store";
import { createWebHandler, type WebDeps } from "../server/web/app";
import { sampleExam } from "./fixtures/exam";
const active: Array<{ s: Server; store: Store }> = [];
afterEach(async () => {
  for (const { s, store } of active.splice(0)) {
    s.closeAllConnections();
    await new Promise<void>((r) => s.close(() => r()));
    store.close();
  }
});
async function setup(exam: WebDeps["exam"]) {
  const store = new Store(":memory:");
  const { user } = store.upsertUser({
    provider: "google",
    subject: "exam-user",
    email: "test@example.com",
    name: "Test",
    picture: "",
  });
  const token = store.createSession(user.id, 600000);
  let handler: ReturnType<typeof createWebHandler>;
  const s = createServer((q, r) => void handler(q, r));
  await new Promise<void>((r) => s.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  handler = createWebHandler(
    { publicUrl: url, google: null, ai: {}, freeMonthly: 1, sessionDays: 30 },
    { store, exam },
  );
  active.push({ s, store });
  return {
    store,
    user,
    url,
    post: (
      body: unknown = sampleExam().matrix,
      cookie = `gv_session=${token}`,
      origin = url,
    ) =>
      fetch(url + "/api/lesson-ai/studio/exam", {
        method: "POST",
        headers: { origin, cookie, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
  };
}
it("valid answer spends monthly free use then purchased use, and blocks exhaustion", async () => {
  const d = sampleExam();
  const x = await setup(async () => d.answer!);
  x.store.addCredits(x.user.id, 1, "test", "one");
  expect((await x.post()).status).toBe(200);
  expect(x.store.balance(x.user.id)).toBe(1);
  expect((await x.post()).status).toBe(200);
  expect(x.store.balance(x.user.id)).toBe(0);
  expect((await x.post()).status).toBe(402);
});
it("mismatch and provider failures never spend a use", async () => {
  let fail = false;
  const x = await setup(async () => {
    if (fail) throw new Error("AI_TIMEOUT");
    return { questions: [] } as any;
  });
  expect((await x.post()).status).toBe(502);
  fail = true;
  expect((await x.post()).status).toBe(502);
  const month = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7);
  expect(x.store.available(x.user.id, month, 1)).toBe(1);
});
it("requires sign-in and same origin", async () => {
  const x = await setup(async () => sampleExam().answer!);
  expect((await x.post(undefined, "")).status).toBe(401);
  expect(
    (await x.post(undefined, undefined, "https://evil.example")).status,
  ).toBe(403);
});
it("serializes calls per account and releases lock on failure", async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  let started!: () => void;
  const entered = new Promise<void>((r) => (started = r));
  const x = await setup(async () => {
    started();
    await gate;
    throw new Error("AI_TIMEOUT");
  });
  const first = x.post();
  await entered;
  expect((await x.post()).status).toBe(429);
  release();
  expect((await first).status).toBe(502);
  expect((await x.post()).status).toBe(502);
});
it("rejects a malformed matrix before calling AI, without spending", async () => {
  let calls = 0;
  const x = await setup(async () => {
    calls++;
    return sampleExam().answer!;
  });
  const m = sampleExam().matrix;
  m.cells[0].points = 9;
  expect((await x.post(m)).status).toBe(400);
  expect(calls).toBe(0);
});

it("reports an outcome mismatch explicitly and does not spend a use", async () => {
  const d = sampleExam();
  d.matrix.curriculumOutcomes = ["Một YCCĐ giáo viên đã chọn"];
  const x = await setup(async () => d.answer!);
  const result = await x.post(d.matrix);
  expect(result.status).toBe(502);
  expect(await result.json()).toEqual({ error: "AI_OUTCOME_MISMATCH" });
  const month = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7);
  expect(x.store.available(x.user.id, month, 1)).toBe(1);
});
