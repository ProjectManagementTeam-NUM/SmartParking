"""Smart Parking site controller: one ESP32 runs site A (slots A1, A2) and site B (slot B1).
Local logic always works; the backend link (net.py) is used when Wi-Fi is configured."""
import time

import framebuf
from machine import I2C, PWM, Pin, time_pulse_us

import logic
from logic import Debounce, Gate, ServoScheduler, SlotFilter, StuckGuard, ticks_diff, ticks_ms

try:
    import config
except ImportError:
    import config_example as config
    print("config.py not found: using config_example.py (local mode)")


def log(*args):
    print("[%7d]" % (ticks_ms() % 10000000), *args)


# ---------------------------------------------------------------- hardware wrappers
class UltrasonicSlot:
    def __init__(self, slot_id, site, trig, echo, green, red, threshold):
        self.id, self.site = slot_id, site
        self.trig = Pin(trig, Pin.OUT, value=0)
        self.echo = Pin(echo, Pin.IN)
        self.green = Pin(green, Pin.OUT, value=0)
        self.red = Pin(red, Pin.OUT, value=0)
        self.filter = SlotFilter(threshold, config.STABLE_READS,
                                 getattr(config, "SENSOR_FAULT_READS", 30))

    def measure(self):
        self.trig.value(0)
        time.sleep_us(4)
        self.trig.value(1)
        time.sleep_us(12)
        self.trig.value(0)
        return logic.echo_to_cm(time_pulse_us(self.echo, 1, 30000))

    def show(self):
        state = self.filter.state
        self.green.value(state is False)
        self.red.value(state is True)


class Display:
    def __init__(self, bus_id, sda, scl):
        self.d = None
        try:
            from ssd1306 import SSD1306_I2C
            bus = I2C(bus_id, sda=Pin(sda), scl=Pin(scl), freq=400000)
            if 0x3C in bus.scan():
                self.d = SSD1306_I2C(128, 64, bus, addr=0x3C)
            else:
                log("OLED not found on I2C%d (%d/%d)" % (bus_id, sda, scl))
        except Exception as e:
            log("OLED init failed:", e)
        self._last = None

    def big(self, text, x, y):
        w = 8 * len(text)
        buf = framebuf.FrameBuffer(bytearray(w), w, 8, framebuf.MONO_HLSB)
        buf.text(text, 0, 0, 1)
        for py in range(8):
            for px in range(w):
                if buf.pixel(px, py):
                    self.d.fill_rect(x + 2 * px, y + 2 * py, 2, 2, 1)

    def render(self, title, net, headline, line3, line4):
        if self.d is None:
            return
        key = (title, net, headline, line3, line4)
        if key == self._last:      # redraw only on change (I2C is slow)
            return
        self._last = key
        try:
            d = self.d
            d.fill(0)
            d.text(title, 0, 0)
            d.text(net, 128 - 8 * len(net), 0)
            self.big(headline, 0, 16)
            d.text(line3, 0, 40)
            d.text(line4, 0, 54)
            d.show()
        except Exception as e:
            log("OLED write failed:", e)


class Site:
    def __init__(self, name, cfg, angles):
        self.name = name
        self.device = cfg["device"]
        self.ir = Pin(cfg["ir"], Pin.IN)
        self.servo = PWM(Pin(cfg["servo"]), freq=50, duty_u16=0)
        self.angles = angles
        self.display = Display(*cfg["i2c"])
        self.car = Debounce(config.IR_ON_MS, config.IR_OFF_MS)
        self.ir_guard = StuckGuard(getattr(config, "IR_STUCK_MS", 60000))
        self.gate = Gate(config.GATE_CLOSE_DELAY_MS, getattr(config, "EXIT_OPEN_DELAY_MS", 5000),
                         getattr(config, "EXIT_MAX_OPEN_MS", 30000))
        self.slots = []
        self.link = None

    def ir_raw(self):
        v = self.ir.value()
        return v == 0 if config.IR_ACTIVE_LOW else v == 1

    def free_local(self):
        return sum(1 for s in self.slots if s.filter.state is False)

    def servo_write(self, deg):
        self.servo.duty_ns((500 + 1900 * deg // 180) * 1000)

    def servo_release(self):
        self.servo.duty_u16(0)


# ---------------------------------------------------------------- application
class App:
    def __init__(self):
        self.sites = {}
        for name, cfg in config.SITES.items():
            self.sites[name] = Site(name, cfg, config.SERVO_ANGLES[name])
        self.slots = []
        for i, (sid, site, trig, echo, g, r) in enumerate(config.SLOTS):
            slot = UltrasonicSlot(sid, site, trig, echo, g, r, config.OCCUPIED_BELOW_CM[i])
            self.slots.append(slot)
            self.sites[site].slots.append(slot)
        self.servos = ServoScheduler(config.SERVO_GAP_MS, config.SERVO_HOLD_MS)
        self._next_slot = 0
        self._next_link = 0
        self.wifi = None
        self.wdt = None
        self._setup_net()
        # Close both barriers at boot, one after the other (I-10).
        for name in self.sites:
            self.servos.request(name, self.sites[name].angles["closed"])

    def _setup_net(self):
        if not config.WIFI_SSID:
            log("Wi-Fi not configured: local mode")
            return
        import net
        self.wifi = net.Wifi(config.WIFI_SSID, config.WIFI_PASSWORD)
        health = net.HostHealth()       # both links talk to the same host
        for site in self.sites.values():
            key = config.DEVICE_KEYS.get(site.device)
            if key:
                site.link = net.DeviceLink(site.device, key, config.API_HOST, config.API_PORT,
                                           config.FIRMWARE_VERSION,
                                           timeout_s=getattr(config, "NET_TIMEOUT_S", 1),
                                           health=health)

    # -- one step of each part; every part is isolated so one failure does not stop the rest
    def step_slots(self, now):
        slot = self.slots[self._next_slot]
        self._next_slot = (self._next_slot + 1) % len(self.slots)
        cm = slot.measure()
        before = slot.filter.state
        if slot.filter.update(cm):
            log("slot", slot.id, "->", slot.filter.label(),
                "(%.1f cm)" % cm if cm is not None else "(sensor gives no reading)")
            gate = self.sites[slot.site].gate
            if before is True and slot.filter.state is False:     # a car left its slot
                gate.request_exit(now)
                log("gate", slot.site, "exit in", getattr(config, "EXIT_OPEN_DELAY_MS", 5000), "ms")
            elif before is False and slot.filter.state is True:   # a car parked
                gate.slot_taken(now)
            link = self.sites[slot.site].link
            if link:
                link.mark_dirty()
        slot.show()

    def step_gates(self, now):
        for site in self.sites.values():
            stuck = site.ir_guard.stuck
            car = site.ir_guard.update(site.car.update(site.ir_raw(), now), now)
            if site.ir_guard.stuck != stuck:
                log("IR", site.name, "stuck: ignored" if site.ir_guard.stuck else "works again")
            remote = site.link.availability if site.link else None
            available = logic.gate_available(site.free_local(), remote)
            for action in site.gate.update(car, available, now):
                if action == "open":
                    self.servos.request(site.name, site.angles["open"])
                elif action == "close":
                    self.servos.request(site.name, site.angles["closed"])
                else:
                    log("gate", site.name, action)
                    if site.link and action in ("OPENED", "DENIED"):   # EXIT is local only
                        site.link.gate_event(action)

    def step_servos(self, now):
        start, release = self.servos.tick(now)
        for name in release:
            self.sites[name].servo_release()
        if start:
            name, deg = start
            self.sites[name].servo_write(deg)
            log("servo", name, "->", deg)

    def step_net(self, now):
        if self.wifi is None:
            return
        links = [s for s in self.sites.values() if s.link]
        if not self.wifi.ensure(now):
            for site in links:
                site.link.drop()      # OLED shows OFFLINE; WS reconnects once Wi-Fi is back
            return
        # Every link polls its WebSocket (never blocks), but at most one blocking call
        # (WS connect or POST, <= NET_TIMEOUT_S each) per loop: gates stay responsive.
        budget = 1
        for i in range(len(links)):
            site = links[(self._next_link + i) % len(links)]
            known = [{"id": s.id, "state": s.filter.label()} for s in site.slots if s.filter.state is not None]
            budget -= site.link.tick(now, known, budget)
        self._next_link = (self._next_link + 1) % max(1, len(links))

    def step_display(self, now):
        for site in self.sites.values():
            if self.wifi is None:
                net_label = "LOCAL"
            elif site.link and site.link.online(now):
                net_label = "ONLINE"
            else:
                net_label = "OFFLINE"
            remote = site.link.availability if site.link else None
            if remote is not None:
                free = remote.get("freeCount", 0)
            else:
                free = site.free_local()
            headline = "FULL" if free == 0 else "%d free" % free
            slots = " ".join("%s:%s" % (s.id, {None: "?", True: "X", False: "o"}[s.filter.state])
                             for s in site.slots)
            gate = "IR FAULT" if site.ir_guard.stuck else "GATE " + site.gate.position
            site.display.render("SITE " + site.name, net_label, headline, slots, gate)

    def run(self):
        import machine
        causes = {getattr(machine, k, None): k for k in ("PWRON_RESET", "HARD_RESET", "WDT_RESET",
                                                          "DEEPSLEEP_RESET", "SOFT_RESET")}
        log("Smart Parking", config.FIRMWARE_VERSION, "started; reset cause:",
            causes.get(machine.reset_cause(), machine.reset_cause()))
        if config.WATCHDOG_MS:
            from machine import WDT
            self.wdt = WDT(timeout=config.WATCHDOG_MS)
        steps = (("slots", self.step_slots), ("gates", self.step_gates),
                 ("servos", self.step_servos), ("net", self.step_net),
                 ("display", self.step_display))
        errors = {}
        while True:
            started = ticks_ms()
            for name, fn in steps:
                try:
                    fn(ticks_ms())
                except Exception as e:      # keep the controller alive; log once per kind
                    key = name + repr(e)
                    if errors.get(key, 0) % 50 == 0:
                        log("error in", name, ":", repr(e))
                    errors[key] = errors.get(key, 0) + 1
            if self.wdt:
                self.wdt.feed()
            spent = ticks_diff(ticks_ms(), started)
            if spent < config.LOOP_MS:
                time.sleep_ms(config.LOOP_MS - spent)
