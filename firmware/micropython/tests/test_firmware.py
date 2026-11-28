"""Desktop tests: python3 -m pytest firmware/micropython/tests -q"""
import os
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "tools"))

import logic  # noqa: E402
import net  # noqa: E402
from logic import Debounce, Gate, ServoScheduler, SlotFilter  # noqa: E402
from mock_api import MockApi  # noqa: E402


# ------------------------------------------------------------------ logic
def test_echo_to_cm_rejects_errors_and_out_of_range():
    assert logic.echo_to_cm(-1) is None          # echo stayed high (no echo back)
    assert logic.echo_to_cm(-2) is None          # echo never started
    assert logic.echo_to_cm(47830) is None       # newer module's 825 cm "no echo" pulse
    assert logic.echo_to_cm(58) is None          # 1 cm: below the 2 cm minimum
    assert abs(logic.echo_to_cm(16.3 * 58) - 16.3) < 0.01


def test_slot_filter_needs_stable_readings_and_ignores_invalid():
    f = SlotFilter(threshold_cm=10, stable=3)
    assert f.label() == "UNKNOWN"
    assert not f.update(20) and not f.update(20)
    assert f.update(None) is False               # invalid reading keeps the count
    assert f.update(20) and f.label() == "FREE"
    assert not f.update(5) and not f.update(20)  # glitch resets the candidate
    assert not f.update(5) and not f.update(5)
    assert f.update(5) and f.label() == "OCCUPIED"


def test_debounce():
    d = Debounce(on_ms=150, off_ms=400)
    assert d.update(True, 0) is False
    assert d.update(True, 160) is True
    assert d.update(False, 200) is True
    assert d.update(False, 599) is True          # still within the off delay (200 + 400)
    assert d.update(False, 600) is False


def test_gate_opens_when_available_and_closes_after_car_passed():
    g = Gate(close_delay_ms=2000)
    assert g.update(True, True, 0) == ["open", "OPENED"]
    assert g.update(True, True, 100) == []
    assert g.update(False, True, 1000) == []
    assert g.update(False, True, 2999) == []
    assert g.update(False, True, 3000) == ["close"]


def test_gate_denies_once_then_opens_when_space_frees():
    g = Gate(close_delay_ms=2000)
    assert g.update(True, False, 0) == ["DENIED"]
    assert g.update(True, False, 100) == []      # same car: no repeated DENIED
    assert g.update(True, True, 200) == ["open", "OPENED"]


def test_gate_new_car_while_open_keeps_open():
    g = Gate(close_delay_ms=2000)
    g.update(True, True, 0)
    g.update(False, True, 500)
    assert g.update(True, True, 1500) == []      # next car before closing
    assert g.position == logic.OPEN


def test_gate_opens_for_exit_after_delay_then_closes():
    # No IR inside the gate: a slot turning FREE means a car is driving out.
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_open_ms=5000)
    g.request_exit(1000)
    assert g.update(False, True, 5999) == []
    assert g.update(False, True, 6000) == ["open", "EXIT"]
    assert g.position == logic.OPEN
    assert g.update(False, True, 10999) == []
    assert g.update(False, True, 11000) == ["close"]
    assert g.position == logic.CLOSED


def test_gate_exit_open_even_when_full_and_car_at_ir_closes_after_it_passes():
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_open_ms=5000)
    g.request_exit(0)
    assert g.update(False, False, 5000) == ["open", "EXIT"]   # FULL does not block an exit
    assert g.update(True, False, 6000) == []                  # exiting car passes the IR
    assert g.update(False, False, 7000) == []
    assert g.update(False, False, 9999) == []                 # car gone, exit window still open
    assert g.update(False, False, 10000) == ["close"]


def test_gate_exit_when_already_open_extends_open_time():
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_open_ms=5000)
    assert g.update(True, True, 0) == ["open", "OPENED"]      # entering car
    g.request_exit(100)                                       # another car leaves its slot
    assert g.update(False, True, 500) == []
    assert g.update(False, True, 2600) == []                  # entry close delay over, exit pending
    assert g.update(False, True, 5100) == ["EXIT"]            # already open: no servo move
    assert g.update(False, True, 10099) == []
    assert g.update(False, True, 10100) == ["close"]


def test_servo_scheduler_spaces_moves_and_releases():
    s = ServoScheduler(gap_ms=400, hold_ms=800)
    s.request("A", 90)
    s.request("B", 0)
    assert s.tick(0) == (("A", 90), [])
    assert s.tick(100) == (None, [])             # B must wait for the gap
    assert s.tick(400) == (("B", 0), [])
    assert s.tick(800) == (None, ["A"])
    assert s.tick(1200) == (None, ["B"])


def test_servo_scheduler_keeps_only_latest_request_per_servo():
    s = ServoScheduler(gap_ms=400, hold_ms=800)
    s.request("A", 90)
    s.request("A", 0)
    assert s.tick(0) == (("A", 0), [])
    assert not s.busy()


def test_gate_available_prefers_server():
    assert logic.gate_available(0, {"status": "AVAILABLE"}) is True
    assert logic.gate_available(2, {"status": "FULL"}) is False
    assert logic.gate_available(1, None) is True
    assert logic.gate_available(0, None) is False


# ------------------------------------------------------------------ websocket framing
def test_ws_frame_roundtrip_masked_and_long():
    for payload in (b"", b"hi", b"x" * 300, b"y" * 70000):
        frame = net.ws_frame(0x1, payload)
        op, data, used = net.ws_parse(frame)
        assert (op, data, used) == (0x1, payload, len(frame))
        assert net.ws_parse(frame[:-1] if payload else frame[:1]) is None


def test_ws_accept_key_rfc_example():
    assert net.ws_accept_key(b"dGhlIHNhbXBsZSBub25jZQ==") == b"s3pPLMBiTxaQ9kYGzzhZRbK+xOo="


# ------------------------------------------------------------------ against the mock API
def _wait(cond, timeout=3.0):
    end = time.time() + timeout
    while time.time() < end:
        if cond():
            return True
        time.sleep(0.02)
    return False


def test_device_link_end_to_end():
    api = MockApi(host="127.0.0.1", verbose=False)
    try:
        link = net.DeviceLink("esp32-a", "dev-esp32-a", "127.0.0.1", api.port, "test")
        slots = [{"id": "A1", "state": "FREE"}, {"id": "A2", "state": "OCCUPIED"}]
        now = logic.ticks_ms()
        link.tick(now, slots)
        assert link.ws.connected() and link.post_ok and link.online()
        assert api.ingests[-1] == ("esp32-a", {"deviceId": "esp32-a", "firmwareVersion": "test",
                                               "slots": slots})
        assert _wait(lambda: (link.tick(logic.ticks_ms(), slots), link.availability)[1] is not None)
        assert link.availability == {"status": "AVAILABLE", "freeCount": 4}

        api.set_availability("A", "FULL", 0)
        assert _wait(lambda: (link.tick(logic.ticks_ms(), slots),
                              link.availability["status"] == "FULL")[1])

        n = len(api.ingests)
        link.gate_event("DENIED")
        link.tick(logic.ticks_ms(), slots)
        assert len(api.ingests) == n + 1 and api.ingests[-1][1]["gate"] == {"event": "DENIED"}
        link.tick(logic.ticks_ms(), slots)       # event sent once, no heartbeat due yet
        assert len(api.ingests) == n + 1
    finally:
        api.close()


def test_device_link_wrong_key_and_server_down():
    api = MockApi(host="127.0.0.1", verbose=False)
    port = api.port
    try:
        bad = net.DeviceLink("esp32-b", "wrong", "127.0.0.1", port, "test")
        bad.tick(logic.ticks_ms(), [])
        assert not bad.post_ok and not bad.ws.connected()
    finally:
        api.close()
    down = net.DeviceLink("esp32-a", "dev-esp32-a", "127.0.0.1", port, "test")
    t0 = time.time()
    down.tick(logic.ticks_ms(), [])               # connection refused: must not hang
    assert time.time() - t0 < 5 and not down.online()


def test_post_rejects_slot_of_other_site():
    api = MockApi(host="127.0.0.1", verbose=False)
    try:
        status = net.http_post_json("127.0.0.1", api.port, "/api/ingest",
                                    {"deviceId": "esp32-b", "slots": [{"id": "A1", "state": "FREE"}]},
                                    {"X-Device-Key": "dev-esp32-b"})
        assert status == 403
    finally:
        api.close()
