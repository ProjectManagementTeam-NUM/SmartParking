import type { PrismaClient } from "@prisma/client";
import { ParkingDetail, ParkingSummary } from "@smart-parking/shared";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

import { seed } from "../src/db/seed-data";
import { createTestApp, createTestPrisma, TEST_KEYS } from "./helpers";

let prisma: PrismaClient;

beforeEach(async () => {
  if (prisma) await seed(prisma, TEST_KEYS);
  else prisma = await createTestPrisma();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/parkings", () => {
  it("returns both sites with derived availability (UNKNOWN is not free)", async () => {
    const res = await request(createTestApp(prisma).app).get("/api/parkings").expect(200);
    const parkings = z.array(ParkingSummary).parse(res.body);
    expect(parkings.map((p) => [p.id, p.freeCount, p.totalCount, p.status])).toEqual([
      ["A", 4, 6, "AVAILABLE"],
      ["B", 5, 6, "AVAILABLE"],
    ]);
  });

  it("reports FULL when every slot is occupied or unknown", async () => {
    await prisma.slot.updateMany({
      where: { parkingId: "B", source: "SIMULATED" },
      data: { state: "OCCUPIED" },
    });
    const res = await request(createTestApp(prisma).app).get("/api/parkings").expect(200);
    const b = z
      .array(ParkingSummary)
      .parse(res.body)
      .find((p) => p.id === "B");
    expect(b).toMatchObject({ freeCount: 0, status: "FULL" });
  });
});

describe("GET /api/parkings/:id", () => {
  it("returns slots in label order and the gate", async () => {
    const res = await request(createTestApp(prisma).app).get("/api/parkings/B").expect(200);
    const detail = ParkingDetail.parse(res.body);
    expect(detail.slots.map((s) => s.label)).toEqual([
      "B-01",
      "B-02",
      "B-03",
      "B-04",
      "B-05",
      "B-06",
    ]);
    expect(detail.slots.map((s) => s.id)).toEqual(["B2", "B1", "B3", "B4", "B5", "B6"]);
    expect(detail.slots.find((s) => s.id === "B1")).toMatchObject({
      label: "B-02",
      source: "LIVE",
      state: "UNKNOWN",
      deviceId: "esp32-b",
    });
    expect(detail.gate).toMatchObject({ parkingId: "B", position: "CLOSED", lastDecision: null });
  });

  it("returns a JSON 404 for an unknown id", async () => {
    const res = await request(createTestApp(prisma).app).get("/api/parkings/Z").expect(404);
    expect(res.body).toEqual({ error: "not_found", message: "Parking Z not found" });
  });

  it("treats ids as case-sensitive", async () => {
    await request(createTestApp(prisma).app).get("/api/parkings/b").expect(404);
  });
});

describe("other routes", () => {
  it("answers health checks", async () => {
    await request(createTestApp(prisma).app).get("/api/health").expect(200, { ok: true });
  });

  it("returns a JSON 404 for unknown API paths", async () => {
    const res = await request(createTestApp(prisma).app).get("/api/nope").expect(404);
    expect(res.body).toEqual({ error: "not_found" });
  });
});

describe("client errors", () => {
  it("answers malformed JSON with 400, not 500", async () => {
    const res = await request(createTestApp(prisma).app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send('{"deviceId": "esp32-b", "slots": [')
      .expect(400);
    expect(res.body).toEqual({ error: "bad_request" });
  });

  it("answers an oversized body with 413", async () => {
    const res = await request(createTestApp(prisma).app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ padding: "x".repeat(40_000) }))
      .expect(413);
    expect(res.body).toEqual({ error: "payload_too_large" });
  });

  it("answers a malformed URL escape with 400", async () => {
    await request(createTestApp(prisma).app).get("/api/parkings/%E0").expect(400);
  });

  it("treats an id with a NUL byte as not found instead of crashing the query", async () => {
    await request(createTestApp(prisma).app).get("/api/parkings/%00").expect(404);
  });
});
