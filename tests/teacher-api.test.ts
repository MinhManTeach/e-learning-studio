import { afterEach, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { Store } from "../server/web/store";
import { createWebHandler, type WebDeps } from "../server/web/app";
import { BOOK } from "../src/teacher/model";
const body = {
  kind: "worksheet",
  context: {
    book: BOOK,
    subject: "Toán",
    grade: 5,
    topic: "Phân số",
    outcomes: ["Cộng phân số"],
  },
};
const active: Array<{ s: Server; store: Store }> = [];
afterEach(async () => {
  for (const { s, store } of active.splice(0)) {
    s.closeAllConnections();
    await new Promise<void>((r) => s.close(() => r()));
    store.close();
  }
});
async function setup(teacher: WebDeps["teacher"]) {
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
    { store, teacher },
  );
  active.push({ s, store });
  return {
    store,
    user,
    url,
    post: (
      input: unknown = body,
      cookie = `gv_session=${token}`,
      origin = url,
    ) =>
      fetch(url + "/api/lesson-ai/studio/teacher", {
        method: "POST",
        headers: { origin, cookie, "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }),
  };
}

it("teacher endpoint requires authentication, spends a credit only on success and blocks exhaustion", async () => {
  const x = await setup(async () => ({
    title: "Phiếu",
    tasks: [{ outcome: "Cộng phân số", instruction: "Tính", answer: "1" }],
  }));
  expect((await x.post(body, "")).status).toBe(401);
  expect((await x.post()).status).toBe(200);
  expect((await x.post()).status).toBe(402);
});
it("teacher endpoint rejects cross origin and does not spend credit on provider error", async () => {
  const x = await setup(async () => {
    throw new Error("AI_TIMEOUT");
  });
  expect((await x.post()).status).toBe(502);
  expect((await x.post()).status).toBe(502);
  expect((await x.post(body, undefined, "https://evil.example")).status).toBe(
    403,
  );
});
