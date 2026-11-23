/**
 * System test for the "sensor reports slot state" use case (seminar 11).
 *
 * Follows the sequence diagram end to end over real transports:
 *   ESP32 --POST /api/ingest--> API --auth/validate--> Ingest --tx--> PostgreSQL
 *   Ingest --emit--> EventBus --Socket.IO--> Driver app (room parking:<id>) + Dashboard
 *
 * Each `it` is one test case from the seminar document (TC_SLOT_01..06).
 */
import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { PrismaClient } from "@prisma/client";
import type { Server } from "socket.io";
import { io as connect, type Socket } from "socket.io-client";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { seed } from "../src/db/seed-data";
import { attachSocketIO } from "../src/realtime/socket";
import { createTestApp, createTestPrisma, TEST_KEYS, TEST_OPERATOR_TOKEN } from "./helpers";

let prisma: PrismaClient;
let httpServer: HttpServer;
let io: Server;
let baseUrl: string;
let sockets: Socket[] = [];

type Received = Map<string, unknown[]>;

beforeEach(async () => {
  if (prisma) await seed(prisma, TEST_KEYS);
  else prisma = await createTestPrisma();

  const { app, bus } = createTestApp(prisma);
  httpServer = createServer(app);
  io = attachSocketIO(httpServer, bus, { operatorToken: TEST_OPERATOR_TOKEN });
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  baseUrl = `http://localhost:${(httpServer.address() as AddressInfo).port}`;
});

afterEach(async () => {
  for (const s of sockets) s.close();
  sockets = [];
  await io.close(); // also closes httpServer
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** Connects a browser-like Socket.IO client and records everything it receives. */
async function client(opts: { token?: string; parkingId?: string }): Promise<Received> {
  const socket = connect(baseUrl, {
    transports: ["websocket"],
    auth: opts.token ? { token: opts.token } : undefined,
  });
  sockets.push(socket);
  const received: Received = new Map();
  socket.onAny((event: string, payload: unknown) => {
    received.set(event, [...(received.get(event) ?? []), payload]);
  });
  await new Promise<void>((resolve) => socket.on("connect", () => resolve()));
  if (opts.parkingId) socket.emit("subscribe", { parkingId: opts.parkingId });
  await settle();
  return received;
}

const dashboard = () => client({ token: TEST_OPERATOR_TOKEN });
const driver = (parkingId: string) => client({ parkingId });

/** Lets in-flight Socket.IO messages arrive over localhost. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 100));

/** Step 1 of the diagram: the ESP32 posts a report. */
function report(body: object, key: string | undefined) {
  return fetch(`${baseUrl}/api/ingest`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(key ? { "X-Device-Key": key } : {}) },
    body: JSON.stringify(body),
  });
}

const slotState = async (id: string) =>
  (await prisma.slot.findUniqueOrThrow({ where: { id } })).state;
const slotEvents = () => prisma.event.count({ where: { type: "slot.changed" } });

describe("System test — sensor reports slot state (sequence diagram)", () => {
  it("TC_SLOT_01: valid report is saved and pushed to the driver app and dashboard", async () => {
    await prisma.slot.update({ where: { id: "B1" }, data: { state: "FREE" } });
    const ops = await dashboard();
    const driverB = await driver("B");

    const res = await report(
      { deviceId: "esp32-b", slots: [{ id: "B1", state: "OCCUPIED" }] },
      TEST_KEYS["esp32-b"],
    );
    await settle();

    expect(res.status).toBe(204);
    expect(await slotState("B1")).toBe("OCCUPIED");
    expect(await slotEvents()).toBe(1);
    expect(driverB.get("slot.updated")).toEqual([
      expect.objectContaining({ id: "B1", state: "OCCUPIED" }),
    ]);
    expect(driverB.get("parking.updated")).toEqual([
      { id: "B", freeCount: 5, status: "AVAILABLE" },
    ]);
    expect(ops.get("slot.updated")).toHaveLength(1);
    expect(ops.get("event.created")).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "slot.changed",
          slotId: "B1",
          payload: { from: "FREE", to: "OCCUPIED" },
        }),
      ]),
    );
  });

  it("TC_SLOT_02: wrong device key is rejected with 401 and nothing changes", async () => {
    const ops = await dashboard();
    const driverB = await driver("B");

    const res = await report(
      { deviceId: "esp32-b", slots: [{ id: "B1", state: "OCCUPIED" }] },
      "wrong-key",
    );
    await settle();

    expect(res.status).toBe(401);
    expect(await slotState("B1")).toBe("UNKNOWN");
    expect(await slotEvents()).toBe(0);
    expect(driverB.size).toBe(0);
    expect(ops.size).toBe(0);
  });

  it("TC_SLOT_03: a device reporting a slot it does not own gets 403 and nothing changes", async () => {
    const driverB = await driver("B");

    const res = await report(
      { deviceId: "esp32-a", slots: [{ id: "B1", state: "OCCUPIED" }] },
      TEST_KEYS["esp32-a"],
    );
    await settle();

    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: "forbidden" });
    expect(await slotState("B1")).toBe("UNKNOWN");
    expect(await slotEvents()).toBe(0);
    expect(driverB.size).toBe(0);
  });

  it("TC_SLOT_04: an invalid slot state is rejected with 400 before touching the database", async () => {
    const res = await report(
      { deviceId: "esp32-b", slots: [{ id: "B1", state: "PARKED" }] },
      TEST_KEYS["esp32-b"],
    );

    expect(res.status).toBe(400);
    expect(await slotState("B1")).toBe("UNKNOWN");
    expect(
      (await prisma.device.findUniqueOrThrow({ where: { id: "esp32-b" } })).lastSeenAt,
    ).toBeNull();
  });

  it("TC_SLOT_05: repeating the same state is accepted but broadcasts nothing", async () => {
    const key = TEST_KEYS["esp32-b"];
    const body = { deviceId: "esp32-b", slots: [{ id: "B1", state: "OCCUPIED" }] };
    await report(body, key);
    const driverB = await driver("B");

    const res = await report(body, key);
    await settle();

    expect(res.status).toBe(204);
    expect(await slotEvents()).toBe(1); // only the first report
    expect(driverB.size).toBe(0);
  });

  it("TC_SLOT_06: the last free slot taken makes parking B FULL for every driver", async () => {
    await prisma.slot.update({ where: { id: "B1" }, data: { state: "FREE" } });
    await prisma.slot.updateMany({
      where: { id: { in: ["B2", "B3", "B4", "B5", "B6"] } },
      data: { state: "OCCUPIED" },
    });
    const driverA = await driver("A");
    const driverB = await driver("B");

    const res = await report(
      { deviceId: "esp32-b", slots: [{ id: "B1", state: "OCCUPIED" }] },
      TEST_KEYS["esp32-b"],
    );
    await settle();

    expect(res.status).toBe(204);
    const full = { id: "B", freeCount: 0, status: "FULL" };
    expect(driverB.get("parking.updated")).toEqual([full]);
    // Drivers watching A still learn that B is full (so the app can suggest A),
    // but do not receive B's per-slot updates.
    expect(driverA.get("parking.updated")).toEqual([full]);
    expect(driverA.get("slot.updated")).toBeUndefined();
  });
});
