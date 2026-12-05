import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  carArrives,
  demoClient,
  demoSocket,
  getState,
  reset,
  setApiDown,
  setSensorsOffline,
  setSocketUp,
} from "./store";

beforeEach(() => {
  vi.useFakeTimers();
  reset();
});
afterEach(() => {
  setApiDown(false);
  vi.useRealTimers();
});

describe("demo store", () => {
  it("plays the 2-car scenario: B lets one car in, fills up, then denies the next", () => {
    expect(getState().parkings.B.freeCount).toBe(1);

    carArrives("B");
    expect(getState().parkings.B.gate?.lastDecision).toBe("OPENED");
    vi.advanceTimersByTime(1500);
    expect(getState().parkings.B.status).toBe("FULL");

    carArrives("B");
    expect(getState().parkings.B.gate?.lastDecision).toBe("DENIED");
    expect(getState().parkings.B.freeCount).toBe(0);
  });

  it("pushes parking.updated only while the socket is up", () => {
    const pushed = vi.fn();
    demoSocket.on("parking.updated", pushed);
    carArrives("A");
    vi.advanceTimersByTime(1500);
    expect(pushed).toHaveBeenLastCalledWith({ id: "A", freeCount: 1, status: "AVAILABLE" });

    pushed.mockClear();
    setSocketUp(false);
    carArrives("A");
    vi.advanceTimersByTime(1500);
    expect(pushed).not.toHaveBeenCalled();
    demoSocket.off("parking.updated", pushed);
    setSocketUp(true);
  });

  it("starts like the model: sticker labels, sensor bays free, toy-car bays occupied", () => {
    const a = getState().parkings.A;
    expect(a.slots.map((slot) => `${slot.id}=${slot.label}:${slot.state}`)).toEqual([
      "A1=A-04:FREE",
      "A2=A-05:FREE",
      "A3=A-01:OCCUPIED",
      "A4=A-02:OCCUPIED",
      "A5=A-03:OCCUPIED",
      "A6=A-06:OCCUPIED",
    ]);
    expect(getState().parkings.B.slots.find((slot) => slot.id === "B1")?.label).toBe("B-02");
  });

  it("marks LIVE slots UNKNOWN while sensors are offline and never counts them as free", () => {
    setSensorsOffline(true);
    const a = getState().parkings.A;
    expect(a.slots.filter((slot) => slot.source === "LIVE").map((slot) => slot.state)).toEqual([
      "UNKNOWN",
      "UNKNOWN",
    ]);
    expect(a.freeCount).toBe(0);
    expect(a.status).toBe("FULL");
    setSensorsOffline(false);
    expect(getState().parkings.A.slots[1]?.state).toBe("FREE");
  });

  it("serves the API, 404s unknown ids and fails while the API is down", async () => {
    const parkings = demoClient.getParkings();
    vi.advanceTimersByTime(250);
    expect((await parkings).map((p) => p.id)).toEqual(["A", "B"]);

    const missing = demoClient.getParking("Z");
    vi.advanceTimersByTime(250);
    await expect(missing).rejects.toMatchObject({ status: 404 });

    setApiDown(true);
    const down = demoClient.getParkings();
    vi.advanceTimersByTime(250);
    await expect(down).rejects.toMatchObject({ status: 0 });
  });
});
