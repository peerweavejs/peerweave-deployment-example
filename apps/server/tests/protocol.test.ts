import { once } from "node:events";
import { expect, it } from "vitest";
import { WebSocket } from "ws";
import { createSignalingServer } from "../src/server.ts";

const origin = "https://calls.example.com";
async function connect(url: string) {
  const socket = new WebSocket(url, { origin, headers: { "Remote-User": "alice" } });
  await once(socket, "open");
  return socket;
}
async function reply(socket: WebSocket, value: unknown) {
  const next = once(socket, "message");
  socket.send(JSON.stringify(value));
  const [frame] = await next;
  return JSON.parse(String(frame));
}
it("pairs authorized clients and forwards only their current-session frames", async () => {
  const server = await createSignalingServer({
    port: 0,
    roomMembers: { hello: ["alice"] },
    allowedOrigins: [origin],
  });
  const clients: WebSocket[] = [];
  try {
    const a = await connect(server.url),
      b = await connect(server.url),
      c = await connect(server.url);
    clients.push(a, b, c);
    expect(await reply(a, null)).toEqual({ kind: "error", code: "INVALID_MESSAGE" });
    expect(await reply(a, { kind: "unknown" })).toEqual({ kind: "error", code: "INVALID_MESSAGE" });
    for (const value of ["{", Buffer.from("binary")]) {
      const next = once(a, "message");
      a.send(value);
      expect(JSON.parse(String((await next)[0]))).toEqual({
        kind: "error",
        code: "INVALID_MESSAGE",
      });
    }
    expect(await reply(a, { kind: "join", room: "bad room" })).toEqual({
      kind: "error",
      code: "INVALID_ROOM",
    });
    expect(await reply(a, { kind: "join", room: "hello" })).toEqual({ kind: "waiting" });
    expect(await reply(a, { kind: "signal", sessionId: "missing", payload: {} })).toEqual({
      kind: "error",
      code: "SESSION_MISMATCH",
    });
    const aReady = once(a, "message");
    const second = await reply(b, { kind: "join", room: "hello" });
    const first = JSON.parse(String((await aReady)[0]));
    expect(first).toEqual({ kind: "ready", sessionId: second.sessionId, polite: false });
    expect(second.polite).toBe(true);
    expect(await reply(c, { kind: "join", room: "hello" })).toEqual({
      kind: "error",
      code: "ROOM_FULL",
    });
    expect(await reply(a, { kind: "join", room: "hello" })).toEqual({
      kind: "error",
      code: "INVALID_ROOM",
    });
    expect(await reply(a, { kind: "signal", sessionId: "stale", payload: {} })).toEqual({
      kind: "error",
      code: "SESSION_MISMATCH",
    });
    const forwarded = once(b, "message");
    a.send(
      JSON.stringify({ kind: "signal", sessionId: first.sessionId, payload: { example: "exact" } }),
    );
    expect(JSON.parse(String((await forwarded)[0]))).toEqual({
      kind: "signal",
      sessionId: first.sessionId,
      payload: { example: "exact" },
    });
    const peerLeft = once(a, "message");
    b.close();
    expect(JSON.parse(String((await peerLeft)[0]))).toEqual({ kind: "peer-left" });
    const aClosed = once(a, "close");
    a.close();
    await aClosed;
    expect(await reply(c, { kind: "join", room: "hello" })).toEqual({ kind: "waiting" });
    expect((await fetch(`http://127.0.0.1:${server.port}/health`)).status).toBe(200);
    expect((await fetch(`http://127.0.0.1:${server.port}/missing`)).status).toBe(404);
    expect(
      (
        await fetch(`http://127.0.0.1:${server.port}/api/ice?room=hello`, {
          headers: { "Remote-User": "alice" },
        })
      ).status,
    ).toBe(503);
  } finally {
    for (const socket of clients) socket.terminate();
    await server.close();
  }
});

it("discards signals that cross a peer's departure but still rejects sessions never held", async () => {
  const server = await createSignalingServer({
    port: 0,
    roomMembers: { hello: ["alice"] },
    allowedOrigins: [origin],
  });
  const clients: WebSocket[] = [];
  const observe = async () => {
    const socket = await connect(server.url);
    clients.push(socket);
    const frames: { kind: string; sessionId?: string; code?: string }[] = [];
    socket.on("message", (data) => frames.push(JSON.parse(String(data))));
    const next = async (kind: string) => {
      await expect.poll(() => frames.some((frame) => frame.kind === kind)).toBe(true);
      return frames.find((frame) => frame.kind === kind);
    };
    const send = (value: unknown) => socket.send(JSON.stringify(value));
    return { socket, frames, next, send };
  };
  try {
    const a = await observe(),
      b = await observe(),
      c = await observe();
    a.send({ kind: "join", room: "hello" });
    await a.next("waiting");
    b.send({ kind: "join", room: "hello" });
    const original = (await a.next("ready"))?.sessionId;
    b.socket.close();
    await a.next("peer-left");
    // To the relay these are frames already in flight when the peer left, before and after re-pairing.
    a.frames.length = 0;
    a.send({ kind: "signal", sessionId: original, payload: "late-while-waiting" });
    c.send({ kind: "join", room: "hello" });
    const current = (await a.next("ready"))?.sessionId;
    expect(current).not.toBe(original);
    a.send({ kind: "signal", sessionId: original, payload: "late-after-pairing" });
    a.send({ kind: "signal", sessionId: current, payload: "current" });
    await c.next("signal");
    expect(c.frames.filter((frame) => frame.kind === "signal")).toEqual([
      { kind: "signal", sessionId: current, payload: "current" },
    ]);
    a.send({ kind: "signal", sessionId: "never-issued", payload: "bogus" });
    a.send(null);
    // Replies are ordered: once the invalid frame is answered, every earlier rejection is visible.
    await expect.poll(() => a.frames).toContainEqual({ kind: "error", code: "INVALID_MESSAGE" });
    expect(a.frames.filter((frame) => frame.kind === "error")).toEqual([
      { kind: "error", code: "SESSION_MISMATCH" },
      { kind: "error", code: "INVALID_MESSAGE" },
    ]);
    // Another member's retired session is not this member's history.
    c.send({ kind: "signal", sessionId: original, payload: "foreign" });
    expect(await c.next("error")).toEqual({ kind: "error", code: "SESSION_MISMATCH" });
  } finally {
    for (const socket of clients) socket.terminate();
    await server.close();
  }
});

it("remembers only the 64 most recent sessions a member held", async () => {
  const server = await createSignalingServer({
    port: 0,
    roomMembers: { hello: ["alice"] },
    allowedOrigins: [origin],
  });
  const a = await connect(server.url);
  const frames: unknown[] = [];
  const arrival = (kind: string) =>
    new Promise<{ sessionId?: string }>((resolve) => {
      a.on("message", function listen(data) {
        const frame = JSON.parse(String(data));
        if (frame.kind !== kind) return;
        a.off("message", listen);
        resolve(frame);
      });
    });
  const signal = (sessionId: string | undefined) =>
    a.send(JSON.stringify({ kind: "signal", sessionId, payload: "late" }));
  try {
    expect(await reply(a, { kind: "join", room: "hello" })).toEqual({ kind: "waiting" });
    const sessions: (string | undefined)[] = [];
    for (let departure = 0; departure < 65; departure++) {
      const partner = await connect(server.url);
      const ready = arrival("ready"),
        left = arrival("peer-left");
      partner.send(JSON.stringify({ kind: "join", room: "hello" }));
      sessions.push((await ready).sessionId);
      partner.close();
      await left;
    }
    const [oldest, ...remembered] = sessions;
    a.on("message", (data) => frames.push(JSON.parse(String(data))));
    for (const sessionId of remembered) signal(sessionId);
    a.send("{");
    signal(oldest);
    // Replies are ordered: silence before the malformed frame shows the other 64 were discarded.
    await expect.poll(() => frames).toContainEqual({ kind: "error", code: "SESSION_MISMATCH" });
    expect(frames).toEqual([
      { kind: "error", code: "INVALID_MESSAGE" },
      { kind: "error", code: "SESSION_MISMATCH" },
    ]);
  } finally {
    a.terminate();
    await server.close();
  }
});
