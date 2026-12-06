"""Desktop tests. Either:  python3 -m pytest firmware/micropython/tests -q
or, without pytest:        python3 firmware/micropython/tests/test_firmware.py"""
import os
import socket
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "tools"))

import logic  # noqa: E402
import net  # noqa: E402
from logic import Debounce, Gate, ServoScheduler, SlotFilter, StuckGuard  # noqa: E402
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


def test_slot_filter_unknown_after_many_invalid_readings():
    # An unplugged sensor (only -1/-2 readings) must not freeze the last state.
    f = SlotFilter(threshold_cm=10, stable=3, max_invalid=5)
    for _ in range(3):
        f.update(5)
    assert f.label() == "OCCUPIED"
    assert not any(f.update(None) for _ in range(4))
    assert f.update(None) and f.label() == "UNKNOWN"   # 5th invalid reading in a row
    assert not f.update(None)                           # reported once
    assert not f.update(5) and not f.update(5) and f.update(5) and f.label() == "OCCUPIED"


def test_stuck_ir_is_ignored_after_limit_so_gate_can_close():
    s = StuckGuard(limit_ms=60000)
    g = Gate(close_delay_ms=2000)
    assert g.update(s.update(True, 0), True, 0) == ["open", "OPENED"]
    assert g.update(s.update(True, 59999), True, 59999) == []
    assert s.update(True, 60000) is False and s.stuck   # jammed sensor
    assert g.update(False, True, 60000) == []
    assert g.update(s.update(True, 62000), True, 62000) == ["close"]
    assert s.update(False, 63000) is False and not s.stuck
    assert s.update(True, 63100) is True                # works again once it reads clear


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


def test_gate_exit_opens_after_delay_and_falls_back_to_close():
    # No IR inside the gate: a slot turning FREE means a car is driving out.
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_max_ms=30000)
    g.request_exit(1000)
    assert g.update(False, True, 5999) == []
    assert g.update(False, True, 6000) == ["open", "EXIT"]
    assert g.update(False, True, 35999) == []                 # no car came yet: stay open
    assert g.update(False, True, 36000) == ["close"]          # fallback
    assert g.position == logic.CLOSED and g.exits == 0


def test_gate_exit_open_even_when_full_and_closes_after_exiting_car_passed():
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_max_ms=30000)
    g.request_exit(0)
    assert g.update(False, False, 5000) == ["open", "EXIT"]   # FULL does not block an exit
    assert g.update(True, False, 6000) == []                  # exiting car at the IR: no DENIED
    assert g.update(False, False, 7000) == []                 # passed: credit used
    assert g.update(False, False, 8999) == []
    assert g.update(False, False, 9000) == ["close"]


def test_gate_exit_when_already_open_for_entry():
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_max_ms=30000)
    assert g.update(True, True, 0) == ["open", "OPENED"]      # entering car
    g.request_exit(100)                                       # another car leaves its slot
    assert g.update(False, True, 500) == []
    assert g.update(False, True, 2600) == []                  # entry close delay over, exit pending
    assert g.update(False, True, 5100) == ["EXIT"]            # already open: no servo move
    assert g.update(True, True, 6000) == []                   # exiting car: no OPENED
    assert g.update(False, True, 7000) == []
    assert g.update(False, True, 9000) == ["close"]


def test_gate_slow_exiting_car_is_not_shut_in():
    # Review #29 item 4: a car slower than the old fixed 10 s window got shut in.
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_max_ms=30000)
    g.request_exit(0)
    assert g.update(False, True, 5000) == ["open", "EXIT"]
    assert g.update(False, True, 14000) == []                 # old code closed at 10000
    assert g.update(True, True, 20000) == []                  # reaches the gate after 20 s
    assert g.update(False, True, 21000) == []
    assert g.update(False, True, 23000) == ["close"]


def test_gate_early_exiting_car_opens_at_once_without_entry_event():
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_max_ms=30000)
    g.request_exit(0)
    assert g.update(True, True, 1000) == ["open", "EXIT"]     # before the 5 s timer; no OPENED
    assert g.update(False, True, 1500) == []
    assert g.update(False, True, 3500) == ["close"]
    assert g.update(False, True, 5000) == []                  # timer used up: no second open


def test_gate_early_exiting_car_when_full_is_not_denied():
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_max_ms=30000)
    g.request_exit(0)
    assert g.update(True, False, 1000) == ["open", "EXIT"]    # no DENIED for an exiting car


def test_gate_two_exits_first_car_not_delayed_and_gate_waits_for_both():
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_max_ms=30000)
    g.request_exit(0)
    g.request_exit(3000)                                      # second car leaves 3 s later
    assert g.update(False, True, 5000) == ["open", "EXIT"]    # old code: pushed back to 8000
    assert g.update(True, True, 6000) == []                   # first car
    assert g.update(False, True, 7000) == []
    assert g.update(False, True, 9500) == [] and g.position == logic.OPEN   # one still to come
    assert g.update(True, True, 10000) == []                  # second car
    assert g.update(False, True, 11000) == []
    assert g.update(False, True, 13000) == ["close"]
    assert g.exits == 0


def test_gate_exit_cancelled_when_car_parks_again_without_entering():
    # Re-park inside the site or sensor noise (OCCUPIED -> FREE -> OCCUPIED): no phantom exit.
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_max_ms=30000)
    g.request_exit(0)
    g.slot_taken(1500)
    assert g.exits == 0
    assert g.update(False, False, 5000) == []                 # no opening
    assert g.update(True, False, 8000) == ["DENIED"]          # FULL: entering car still refused


def test_gate_exit_cancelled_after_opening_closes_after_delay():
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_max_ms=30000)
    g.request_exit(0)
    assert g.update(False, True, 5000) == ["open", "EXIT"]
    g.slot_taken(6000)
    assert g.update(False, True, 7999) == []
    assert g.update(False, True, 8000) == ["close"]


def test_gate_slot_taken_by_entering_car_keeps_exit_credit():
    g = Gate(close_delay_ms=2000, exit_delay_ms=5000, exit_max_ms=30000)
    assert g.update(True, True, 0) == ["open", "OPENED"]
    assert g.update(False, True, 500) == []                   # the car drove in
    g.request_exit(1000)                                      # another car leaves its slot
    g.slot_taken(2000)                                        # the entering car parks
    assert g.entries == 0 and g.exits == 1
    assert g.update(False, True, 2500) == []                  # exit pending: stays open
    assert g.update(False, True, 6000) == ["EXIT"]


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


def test_post_goes_first_while_websocket_is_down():
    # The availability the server sends on WS connect must already include our slots.
    api = MockApi(host="127.0.0.1", verbose=False)
    try:
        link = net.DeviceLink("esp32-a", "dev-esp32-a", "127.0.0.1", api.port, "test")
        slots = [{"id": "A1", "state": "FREE"}]
        assert link.tick(0, slots, budget=1) == 1
        assert len(api.ingests) == 1 and api.ws_upgrades == 0
        assert link.tick(100, slots, budget=1) == 1
        assert api.ws_upgrades == 1 and link.ws.connected()
    finally:
        api.close()


def test_silent_websocket_is_closed_and_reconnected():
    # A peer that vanished (IP change, hotspot reconnect) never closes the socket.
    api = MockApi(host="127.0.0.1", verbose=False)
    try:
        link = net.DeviceLink("esp32-a", "dev-esp32-a", "127.0.0.1", api.port, "test")
        slots = [{"id": "A1", "state": "FREE"}]
        t = 0
        while t < 60000:                              # pongs come back: stays connected
            link.tick(t, slots)
            time.sleep(0.005)
            t += 1000
        assert api.ws_upgrades == 1
        api.answer_pings = False
        while t < 84000:
            link.tick(t, slots)
            time.sleep(0.005)
            t += 1000
        assert api.ws_upgrades == 1                   # not yet WS_DEAD_MS without a frame
        while t < 92000:
            link.tick(t, slots)
            time.sleep(0.005)
            t += 1000
        assert api.ws_upgrades == 2 and link.ws.connected()
    finally:
        api.close()


def test_gate_event_queue_keeps_only_newest():
    link = net.DeviceLink("esp32-a", "k", "127.0.0.1", 1, "t")
    for i in range(15):
        link.gate_event("OPENED" if i < 14 else "DENIED")
    assert len(link._gate_events) == link.MAX_GATE_EVENTS and link._gate_events[-1] == "DENIED"


def test_ingest_server_error_backs_off_instead_of_hammering():
    # Review #29 item 1: a 500 made the board POST every loop (~10/s).
    api = MockApi(host="127.0.0.1", verbose=False)
    try:
        api.force_status = 500
        link = net.DeviceLink("esp32-a", "dev-esp32-a", "127.0.0.1", api.port, "test")
        slots = [{"id": "A1", "state": "FREE"}]
        for t in range(0, 12000, 100):                # 12 s of 100 ms loops
            link.tick(t, slots)
        assert api.requests == 6                      # t = 0, 0.5, 1.5, 3.5, 7.5, 11.5 s
        assert not link.post_ok
        api.force_status = None
        link.tick(15500, slots)                       # the next retry succeeds
        assert api.requests == 7 and link.post_ok
    finally:
        api.close()


def test_unresponsive_host_blocks_at_most_timeout_and_is_skipped():
    # Review #29 item 2: laptop asleep / wrong IP froze gates and servos for up to 10 s.
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.bind(("127.0.0.1", 0))
    srv.listen(1)                                     # accepts in the backlog, never answers
    port = srv.getsockname()[1]
    try:
        health = net.HostHealth(skip_ms=5000)
        a = net.DeviceLink("esp32-a", "k", "127.0.0.1", port, "t", timeout_s=0.3, health=health)
        b = net.DeviceLink("esp32-b", "k", "127.0.0.1", port, "t", timeout_s=0.3, health=health)
        t0 = time.time()
        assert a.tick(0, [], budget=1) == 1           # one blocking call, bounded by the timeout
        assert time.time() - t0 < 1.0
        t0 = time.time()
        assert b.tick(100, [], budget=1) == 0         # host is skipped for 5 s: no call at all
        assert time.time() - t0 < 0.1
        assert a.tick(5000, [], budget=1) == 1        # tried again after the skip
    finally:
        srv.close()


def test_online_needs_recent_ingest_and_wifi_drop_clears_it():
    # Review #29 item 3: OLED kept "ONLINE" after Wi-Fi was gone.
    api = MockApi(host="127.0.0.1", verbose=False)
    try:
        link = net.DeviceLink("esp32-a", "dev-esp32-a", "127.0.0.1", api.port, "test")
        link.tick(0, [{"id": "A1", "state": "FREE"}])
        assert link.online(0) and link.online(14999)
        assert not link.online(15000)                 # no successful POST for 15 s
        link.drop()                                   # Wi-Fi lost
        assert not link.online(1) and not link.ws.connected()
    finally:
        api.close()


def run_tests(namespace):
    """Run every test_* function in namespace without pytest (review #29 item 5)."""
    tests = [(n, f) for n, f in sorted(namespace.items()) if n.startswith("test_") and callable(f)]
    failed = 0
    for name, fn in tests:
        try:
            fn()
            print("ok  ", name)
        except Exception as e:  # AssertionError included
            failed += 1
            print("FAIL", name, repr(e))
    print("%d passed, %d failed" % (len(tests) - failed, failed))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    run_tests(globals())
