"""Desktop tests for app.py: the wiring of sensors, gates, network and display, with
machine/network/config stubbed. Run with pytest, or: python3 firmware/micropython/tests/test_app.py"""
import os
import sys
import time
import types

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
sys.path.insert(0, os.path.join(HERE, "..", "tools"))
sys.path.insert(0, HERE)

PINS = {}      # gpio -> value read by Pin.value() (IR is active low: 1 = clear)
ECHO_CM = {}   # echo gpio -> distance the ultrasonic sensor "sees" (None = no echo)
WIFI = {"up": True}


class _Pin:
    OUT = IN = 0

    def __init__(self, n, *args, **kwargs):
        self.n = n

    def value(self, v=None):
        if v is None:
            return PINS.get(self.n, 1)
        return None


class _PWM:
    def __init__(self, *args, **kwargs):
        pass

    def duty_ns(self, n):
        pass

    def duty_u16(self, n):
        pass


class _I2C:
    def __init__(self, *args, **kwargs):
        pass

    def scan(self):
        return []           # no OLED: the tests swap in _Screen


def _pulse(pin, level, timeout):
    cm = ECHO_CM.get(pin.n, 30)
    return -2 if cm is None else int(cm * 58)


class _WLAN:
    def __init__(self, *args):
        pass

    def active(self, *args):
        pass

    def isconnected(self):
        return WIFI["up"]

    def disconnect(self):
        pass

    def connect(self, *args):
        pass

    def ifconfig(self):
        return ("10.0.0.2",)


machine = types.ModuleType("machine")
machine.Pin, machine.PWM, machine.I2C, machine.time_pulse_us = _Pin, _PWM, _I2C, _pulse
network = types.ModuleType("network")
network.WLAN, network.STA_IF = _WLAN, 0
config = types.ModuleType("config")
with open(os.path.join(HERE, "..", "config_example.py")) as f:
    exec(f.read(), config.__dict__)
# Stubs go in before app is imported; the stub config also hides a local config.py.
sys.modules.update(machine=machine, network=network, config=config,
                   framebuf=types.ModuleType("framebuf"))
if not hasattr(time, "sleep_us"):
    time.sleep_us = lambda us: None

import app  # noqa: E402
from mock_api import MockApi  # noqa: E402

FREE, CAR = 30, 5                          # cm; config_example threshold is 10 cm
A1, A2, B1, IR_A = 34, 35, 32, 36          # gpio numbers from config_example


class _Screen:
    def __init__(self):
        self.last = None

    def render(self, *args):
        self.last = args                   # (title, net, headline, line3, line4)


def make_app(wifi_ssid="", port=None, **cfg):
    defaults = {"WIFI_SSID": wifi_ssid, "API_HOST": "127.0.0.1", "API_PORT": port or 1,
                "IR_STUCK_MS": 60000}
    defaults.update(cfg)
    for k, v in defaults.items():
        setattr(config, k, v)
    PINS.clear()
    ECHO_CM.clear()
    WIFI["up"] = True
    a = app.App()
    for site in a.sites.values():
        site.display = _Screen()
    return a


def run(a, start, ms, step=100):
    now = start
    while now < start + ms:
        now += step
        a.step_slots(now)
        a.step_gates(now)
        a.step_servos(now)
        a.step_net(now)
        a.step_display(now)
    return now


def test_repark_inside_site_does_not_open_the_gate():
    a = make_app()
    ECHO_CM.update({A1: CAR, A2: FREE, B1: CAR})
    gate = a.sites["A"].gate
    t = run(a, 0, 2000)
    ECHO_CM[A1] = FREE                     # a car leaves A1 ...
    t = run(a, t, 1500)
    assert gate.exits == 1
    ECHO_CM[A2] = CAR                      # ... and parks in A2 without passing the gate
    t = run(a, t, 1500)
    assert gate.exits == 0
    run(a, t, 6000)
    assert gate.position == "CLOSED"


def test_unplugged_sensor_becomes_unknown():
    a = make_app(SENSOR_FAULT_READS=5)
    ECHO_CM.update({A1: CAR, A2: FREE, B1: FREE})
    t = run(a, 0, 2000)
    ECHO_CM[A1] = None                     # wire off: no echo at all
    run(a, t, 3000)
    a1 = a.slots[0]
    assert a1.filter.label() == "UNKNOWN"
    assert a.sites["A"].display.last[3] == "A1:? A2:o"


def test_stuck_ir_lets_the_gate_close_and_shows_fault():
    a = make_app(IR_STUCK_MS=3000)
    ECHO_CM.update({A1: FREE, A2: FREE, B1: FREE})
    t = run(a, 0, 1500)                    # slots known: site A available
    PINS[IR_A] = 0                         # IR A reads "car" forever
    t = run(a, t, 1000)
    assert a.sites["A"].gate.position == "OPEN"
    run(a, t, 6000)
    assert a.sites["A"].gate.position == "CLOSED"
    assert a.sites["A"].display.last[4] == "IR FAULT"


def test_online_then_offline_when_wifi_is_lost():
    api = MockApi(host="127.0.0.1", verbose=False)
    try:
        a = make_app(wifi_ssid="test", port=api.port)
        t = run(a, 0, 1000)
        assert [s.display.last[1] for s in a.sites.values()] == ["ONLINE", "ONLINE"]
        WIFI["up"] = False
        run(a, t, 200)
        assert [s.display.last[1] for s in a.sites.values()] == ["OFFLINE", "OFFLINE"]
    finally:
        api.close()
        WIFI["up"] = True


if __name__ == "__main__":
    from test_firmware import run_tests
    run_tests(globals())
