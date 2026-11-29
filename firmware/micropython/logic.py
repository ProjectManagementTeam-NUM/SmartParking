"""Hardware-free logic: distance filtering, slot debouncing, gate state machine, servo
scheduling. Runs on MicroPython and on desktop CPython (tests in tests/)."""
import time

try:
    ticks_ms = time.ticks_ms
    ticks_diff = time.ticks_diff
    ticks_add = time.ticks_add
except AttributeError:  # CPython (tests)
    def ticks_ms():
        return int(time.monotonic() * 1000)

    def ticks_diff(a, b):
        return a - b

    def ticks_add(a, b):
        return a + b

MAX_VALID_CM = 400   # HC-SR04 spec; longer = "no echo" (the newer module type returns ~825 cm)
MIN_VALID_CM = 2


def echo_to_cm(us):
    """time_pulse_us() result -> cm, or None when the reading is not usable.
    -2 = echo never went high, -1 = echo stayed high (no echo came back)."""
    if us is None or us < 0:
        return None
    cm = us / 58.0
    if cm < MIN_VALID_CM or cm > MAX_VALID_CM:
        return None
    return cm


def median(values):
    """Median of the valid readings, or None if none are valid."""
    ok = sorted(v for v in values if v is not None)
    if not ok:
        return None
    return ok[len(ok) // 2]


class SlotFilter:
    """Occupied when the distance is below threshold_cm. The state changes only after
    `stable` consistent valid readings. Invalid readings (None) are ignored, but
    `max_invalid` of them in a row (sensor unplugged) make the state unknown again.
    state: None = not known, True = OCCUPIED, False = FREE."""

    def __init__(self, threshold_cm, stable=3, max_invalid=30):
        self.threshold = threshold_cm
        self.stable = stable
        self.max_invalid = max_invalid
        self.state = None
        self.last_cm = None
        self._candidate = None
        self._count = 0
        self._invalid = 0

    def update(self, cm):
        """Feed one reading. Returns True when the state changed."""
        if cm is None:
            self._invalid += 1
            if self.max_invalid and self._invalid == self.max_invalid and self.state is not None:
                self.state, self._candidate, self._count = None, None, 0
                return True
            return False
        self._invalid = 0
        self.last_cm = cm
        occupied = cm < self.threshold
        if occupied == self.state:
            self._candidate, self._count = None, 0
            return False
        if occupied == self._candidate:
            self._count += 1
        else:
            self._candidate, self._count = occupied, 1
        if self._count >= self.stable:
            self.state = occupied
            self._candidate, self._count = None, 0
            return True
        return False

    def label(self):
        return "UNKNOWN" if self.state is None else ("OCCUPIED" if self.state else "FREE")


class Debounce:
    """A boolean input that must hold for `on_ms` before it reads True and for
    `off_ms` before it reads False again."""

    def __init__(self, on_ms, off_ms):
        self.on_ms, self.off_ms = on_ms, off_ms
        self.value = False
        self._since = None

    def update(self, raw, now):
        if raw == self.value:
            self._since = None
            return self.value
        if self._since is None:
            self._since = now
        if ticks_diff(now, self._since) >= (self.on_ms if raw else self.off_ms):
            self.value, self._since = raw, None
        return self.value


class StuckGuard:
    """An input that has read True for longer than limit_ms is treated as False (a
    jammed or badly mounted sensor) until it reads False again. limit_ms 0 = off."""

    def __init__(self, limit_ms):
        self.limit_ms, self.stuck, self._since = limit_ms, False, None

    def update(self, value, now):
        if not value:
            self._since, self.stuck = None, False
            return False
        if self._since is None:
            self._since = now
        if self.limit_ms and ticks_diff(now, self._since) >= self.limit_ms:
            self.stuck = True
        return not self.stuck


OPEN, CLOSED = "OPEN", "CLOSED"


class Gate:
    """Barrier state machine (firmware/PROTOCOL.md section 3).
    update() returns the actions to carry out: "open", "close", and the events:
    "OPENED", "DENIED" (reported to the API) and "EXIT" (local only).

    Exit (no sensor inside the gate): a slot turning FREE means a car is driving out,
    so request_exit() adds one exit credit. exit_delay_ms later the barrier opens,
    whatever the availability. A car reaching the IR while credits are left is an
    exiting car: the barrier opens at once if still closed, no OPENED/DENIED is
    reported, and one credit is used when it has passed. The barrier closes
    close_delay_ms after the last exiting car passed, or exit_max_ms after it opened
    for an exit if no car came (fallback).

    slot_taken() is called when a slot turns OCCUPIED: if a car came in through the
    gate it has parked; otherwise a car moved to another slot (or the sensor glitched),
    so one exit credit is void and no phantom exit opens the barrier."""

    def __init__(self, close_delay_ms, exit_delay_ms=5000, exit_max_ms=30000):
        self.close_delay_ms = close_delay_ms
        self.exit_delay_ms, self.exit_max_ms = exit_delay_ms, exit_max_ms
        self.position = CLOSED
        self.car = False
        self.denied = False       # the car now at the gate was refused
        self.exits = 0            # exit credits: cars that left a slot and are not out yet
        self.entries = 0          # cars that came in through the gate and have not parked yet
        self._exiting = False     # the car now at the IR is an exiting car
        self._clear_since = None
        self._exit_at = None      # open for the first pending exit at this time
        self._exit_until = None   # open for exits: fallback close at this time

    def request_exit(self, now):
        self.exits += 1
        if self._exit_until is not None:          # already open for exits: wait longer
            until = ticks_add(now, self.exit_delay_ms + self.exit_max_ms)
            if ticks_diff(until, self._exit_until) > 0:
                self._exit_until = until
        elif self._exit_at is None:               # keep the earlier time: first car must not wait
            self._exit_at = ticks_add(now, self.exit_delay_ms)

    def slot_taken(self, now):
        if self.entries > 0:
            self.entries -= 1
        elif self.exits > 0:
            self.exits -= 1
            if self.exits == 0:
                self._exit_at = None              # nobody is leaving after all
                if self._exit_until is not None:
                    self._exit_until = None
                    if not self.car and self._clear_since is None:
                        self._clear_since = now   # close after the normal delay

    def _open_for_exit(self, now, actions):
        self._exit_at = None
        self._exit_until = ticks_add(now, self.exit_max_ms)
        if self.position == CLOSED:
            self.position = OPEN
            actions.append("open")
        actions.append("EXIT")

    def update(self, car_present, available, now):
        actions = []
        if self._exit_at is not None and ticks_diff(now, self._exit_at) >= 0:
            self._open_for_exit(now, actions)
        if car_present:
            self._clear_since = None
            arrived = not self.car
            self.car = True
            if arrived and self.exits > 0:
                self._exiting = True
                if self._exit_until is None:      # early: before the exit timer fired
                    self._open_for_exit(now, actions)
            elif self.position == CLOSED and not self._exiting:
                if available:
                    self.position, self.denied = OPEN, False
                    actions += ["open", "OPENED"]
                elif arrived:
                    self.denied = True
                    actions.append("DENIED")
        else:
            if self.car:
                if self._exiting:
                    self._exiting = False
                    self.exits = max(0, self.exits - 1)
                    if self.exits == 0:
                        self._exit_until = None   # all out: normal close delay
                elif self.position == OPEN:
                    self.entries += 1             # an entering car passed the open gate
                self.car, self.denied = False, False
                self._clear_since = now
            if self.position == OPEN and self._may_close(now):
                self.position = CLOSED
                if self._exit_until is not None:  # fallback: forget exits that never came
                    self.exits = 0
                self._clear_since = self._exit_until = None
                actions.append("close")
        return actions

    def _may_close(self, now):
        if self._exit_at is not None:             # an exit is about to happen
            return False
        if self._exit_until is not None:          # waiting for exiting cars
            return ticks_diff(now, self._exit_until) >= 0
        if self._clear_since is not None:
            return ticks_diff(now, self._clear_since) >= self.close_delay_ms
        return False


class ServoScheduler:
    """Never starts two servo moves within `gap_ms` (two servos starting together
    caused a brownout reset, issue I-10). A servo is released (PWM off) `hold_ms`
    after its move so it does not draw stall current while idle."""

    def __init__(self, gap_ms, hold_ms):
        self.gap_ms, self.hold_ms = gap_ms, hold_ms
        self._pending = []          # [(servo_id, angle)], oldest first
        self._last_start = None
        self._moving = {}           # servo_id -> start time

    def request(self, servo_id, angle):
        self._pending = [p for p in self._pending if p[0] != servo_id]
        self._pending.append((servo_id, angle))

    def tick(self, now):
        """Returns (start, release): start = (servo_id, angle) or None,
        release = servo ids whose hold time is over."""
        release = [s for s, t in self._moving.items() if ticks_diff(now, t) >= self.hold_ms]
        for s in release:
            del self._moving[s]
        start = None
        if self._pending and (self._last_start is None or
                              ticks_diff(now, self._last_start) >= self.gap_ms):
            start = self._pending.pop(0)
            self._last_start = now
            self._moving[start[0]] = now
        return start, release

    def busy(self):
        return bool(self._pending)


def gate_available(local_free, remote):
    """Decide with the server's availability when we have it (cached even if the
    socket dropped, PROTOCOL.md 3.4); before the first message, use local slots."""
    if remote is not None:
        return remote.get("status") == "AVAILABLE"
    return local_free > 0
