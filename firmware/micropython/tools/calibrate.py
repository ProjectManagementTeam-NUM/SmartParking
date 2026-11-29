"""Bench helpers (run from the REPL / mpremote, not used by main.py).

    mpremote run tools/calibrate.py            -> 20 s live view of slots and IR
    mpremote exec "import calibrate; calibrate.servo('A', 90)"   (after copying to the board)
"""
import time

from machine import PWM, Pin, time_pulse_us

try:
    import config
except ImportError:
    import config_example as config


def _cm(trig, echo):
    trig.value(0)
    time.sleep_us(4)
    trig.value(1)
    time.sleep_us(12)
    trig.value(0)
    us = time_pulse_us(echo, 1, 30000)
    return "%6.1f" % (us / 58) if us >= 0 else ("noecho" if us == -1 else "  none")


def live(seconds=20):
    """Distances (cm) of every slot sensor and the IR gate inputs, ~3 times a second."""
    us = [(s[0], Pin(s[2], Pin.OUT, value=0), Pin(s[3], Pin.IN)) for s in config.SLOTS]
    irs = [(n, Pin(c["ir"], Pin.IN)) for n, c in config.SITES.items()]
    end = time.ticks_add(time.ticks_ms(), seconds * 1000)
    print("thresholds (cm):", dict(zip([s[0] for s in config.SLOTS], config.OCCUPIED_BELOW_CM)))
    while time.ticks_diff(end, time.ticks_ms()) > 0:
        row = []
        for sid, t, e in us:
            row.append("%s %s" % (sid, _cm(t, e)))
            time.sleep_ms(40)
        for name, p in irs:
            car = (p.value() == 0) if config.IR_ACTIVE_LOW else (p.value() == 1)
            row.append("IR-%s %s" % (name, "CAR" if car else "-  "))
        print(" | ".join(row))
        time.sleep_ms(150)


def servo(site, deg, hold_ms=1000):
    """Move one site's servo to deg, hold, then release the PWM."""
    p = PWM(Pin(config.SITES[site]["servo"]), freq=50)
    p.duty_ns((500 + 1900 * deg // 180) * 1000)
    time.sleep_ms(hold_ms)
    p.duty_u16(0)
    print("servo", site, "->", deg)


if __name__ == "__main__":
    live()
