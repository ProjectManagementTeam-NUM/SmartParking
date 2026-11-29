# Copy to config.py (git-ignored) and edit. Without config.py the firmware uses these
# defaults: no Wi-Fi -> local mode (gates use the local slot sensors only).

FIRMWARE_VERSION = "0.2.0-mpy"

# ---- Network (empty WIFI_SSID = local mode, no backend) --------------------------
WIFI_SSID = ""
WIFI_PASSWORD = ""
API_HOST = "192.168.1.100"   # laptop running apps/api (same Wi-Fi), not "localhost"
API_PORT = 3000
NET_TIMEOUT_S = 1             # per socket step; one network call blocks the loop at most ~this
# Device id -> key. Must match DEVICE_KEY_ESP32_A / _B in apps/api/.env (dev values below
# are the ones from apps/api/.env.example).
DEVICE_KEYS = {"esp32-a": "dev-esp32-a", "esp32-b": "dev-esp32-b"}

# ---- Slots: (slot id in the API, site, TRIG gpio, ECHO gpio, green LED, red LED) ----
SLOTS = (
    ("A1", "A", 25, 34, 4, 13),
    ("A2", "A", 26, 35, 16, 14),
    ("B1", "B", 27, 32, 17, 23),
)
# Occupied when the measured distance is below this (cm), per slot in SLOTS order.
# Calibrate on the model with tools/calibrate.py (empty vs. car) and put the midpoint here.
OCCUPIED_BELOW_CM = (10, 10, 10)
STABLE_READS = 3              # consistent readings before a slot changes state
SENSOR_FAULT_READS = 30       # this many invalid readings in a row (~9 s) = UNKNOWN (unplugged)

# ---- Sites: IR gate sensor, servo, OLED (I2C id, SDA, SCL) ------------------------
SITES = {
    "A": {"device": "esp32-a", "ir": 36, "servo": 18, "i2c": (0, 21, 22)},
    "B": {"device": "esp32-b", "ir": 39, "servo": 19, "i2c": (1, 33, 5)},
}
# Servo angles (deg, 0..180). Servo A is mounted mirrored (issue I-12): it opens by
# turning the other way. Check with tools/calibrate.py servo test before the demo.
SERVO_ANGLES = {"A": {"closed": 90, "open": 0}, "B": {"closed": 0, "open": 90}}
IR_ACTIVE_LOW = True          # IR module output LOW = object detected
IR_ON_MS = 150                # car must be seen this long at the gate
IR_OFF_MS = 400               # and gone this long before it counts as passed
IR_STUCK_MS = 60000           # "car" longer than this = jammed sensor: ignored, OLED "IR FAULT"
GATE_CLOSE_DELAY_MS = 2000    # barrier closes this long after the car has passed
# Exit: no sensor inside the gate, so a slot turning OCCUPIED -> FREE counts one exiting car.
# The barrier opens EXIT_OPEN_DELAY_MS later and stays open until the exiting car has passed
# the IR (+ GATE_CLOSE_DELAY_MS), or at most EXIT_MAX_OPEN_MS if no car comes.
EXIT_OPEN_DELAY_MS = 5000
EXIT_MAX_OPEN_MS = 30000

# ---- Power (issue I-10) -----------------------------------------------------------
SERVO_GAP_MS = 400            # never start two servo moves closer than this
SERVO_HOLD_MS = 800           # PWM off after the move (no stall current while idle)

LOOP_MS = 100
WATCHDOG_MS = 30000           # reset the board if the main loop hangs; 0 = off
