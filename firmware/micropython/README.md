# Firmware (MicroPython)

Site controller for the physical model: **one ESP32 runs both sites** — site A (slots A1, A2)
and site B (slot B1). Each site has an IR gate sensor, a barrier servo and an OLED; each slot
has an HC-SR04 and a green/red LED. Decision D-09/D-14: MicroPython. The PlatformIO project in
`../src` is the old skeleton.

| File | Purpose |
|---|---|
| `main.py` | Entry point (runs on boot); resets the board on an unexpected crash |
| `app.py` | Hardware and main loop (slots, gates, servos, network, OLED) |
| `logic.py` | Hardware-free logic: distance filter, slot debounce, gate state machine, servo scheduler |
| `net.py` | Wi-Fi, `POST /api/ingest`, WebSocket `/ws/device` (see `../PROTOCOL.md`) |
| `config_example.py` | Pins, thresholds, servo angles, Wi-Fi/API settings — copy to `config.py` |
| `ssd1306.py` | OLED driver (MicroPython library) |
| `tools/calibrate.py` | Live distances + IR view; servo angle test |
| `tools/mock_api.py` | Desktop stand-in for `apps/api` (no DB) for Wi-Fi testing |
| `tests/` | Desktop tests (`logic`, WebSocket framing, link against the mock API) |

## Behaviour

- Slot: one HC-SR04 reading per loop (round-robin). Distance < `OCCUPIED_BELOW_CM` = occupied;
  state changes after `STABLE_READS` consistent readings. Invalid readings (no echo, < 2 cm,
  > 400 cm — the newer module type returns ~825 cm when nothing echoes) are ignored, never
  counted as FREE; `SENSOR_FAULT_READS` of them in a row (sensor unplugged) make the slot
  not known again. LEDs: green = free, red = occupied, both off = not known. A not-known
  slot is left out of the POST (the protocol reports only FREE/OCCUPIED).
- Gate: car at the IR sensor → open if the parking is available, otherwise keep closed and
  report `DENIED` once; close `GATE_CLOSE_DELAY_MS` after the car has gone. A refused car that
  is still waiting gets in as soon as a slot frees. An IR that reads "car" for longer than
  `IR_STUCK_MS` is treated as jammed: ignored until it reads clear, OLED `IR FAULT`.
- Exit: there is no sensor inside the gate. When a slot goes OCCUPIED → FREE, one exiting
  car is expected: the barrier opens `EXIT_OPEN_DELAY_MS` later (even if the site is FULL),
  or at once if the car reaches the IR earlier, and closes `GATE_CLOSE_DELAY_MS` after it has
  passed (at most `EXIT_MAX_OPEN_MS` if no car comes). The IR cannot tell direction, so a car
  arriving while an exit is expected counts as that exit. A slot turning OCCUPIED without a
  car having come in through the gate (re-park, sensor glitch) cancels one expected exit, so
  no phantom exit opens a FULL site. Exits are not reported to the API (the protocol only
  has `OPENED`/`DENIED` for entries).
- Network: socket steps time out after `NET_TIMEOUT_S`; after a network error the API host
  is skipped for 5 s; at most one blocking network call per loop; 404/5xx answers back off
  0.5 s → 4 s; the OLED shows ONLINE only if an ingest succeeded within the last 15 s. A
  WebSocket with no frame (not even a pong) for 45 s is closed and reopened. While it is
  down the POST goes first, so the availability sent on connect already has our slots.
  At most 10 gate events are kept while offline (newest).
- Availability: the server's last `availability` message (kept while the socket is down, as
  the protocol says); before the first message, the local slot sensors.
- Power: servo moves are spaced by `SERVO_GAP_MS` and the PWM is switched off after
  `SERVO_HOLD_MS` (two servos starting together caused brownout resets).
- Backend: the board acts as **two API devices**, `esp32-a` and `esp32-b`, each with its own
  heartbeat POST (every 4 s and on change, all known slots) and WebSocket. This matches the
  current seed in `apps/api` without server changes.
- No `WIFI_SSID` → local mode (OLED shows `LOCAL`). Network down → `OFFLINE`, retries with
  backoff; the local logic keeps running. A watchdog resets the board if the loop hangs.

## Flash and run

```sh
pip install esptool mpremote
esptool --port /dev/ttyUSB0 erase-flash
esptool --port /dev/ttyUSB0 --baud 460800 write-flash -z 0x1000 ESP32_GENERIC-<version>.bin
cd firmware/micropython
cp config_example.py config.py        # edit Wi-Fi, API_HOST (laptop IP), thresholds, angles
mpremote cp logic.py net.py app.py config_example.py config.py ssd1306.py tools/calibrate.py :
mpremote cp main.py : + reset           # main.py last: it starts on boot
mpremote repl                           # log output; Ctrl-C stops the loop
```

## Calibrate on the model

```sh
mpremote run tools/calibrate.py                                   # 20 s of distances and IR
mpremote exec "import calibrate; calibrate.servo('A', 90)"        # try barrier angles
```

Put the midpoint between the empty and occupied distance of each slot in `OCCUPIED_BELOW_CM`,
and the closed/open angles of each barrier in `SERVO_ANGLES`.

## Test with the backend

1. Laptop and ESP32 on the same Wi-Fi. Start `apps/api` (repo README) or the mock:
   `python3 tools/mock_api.py --port 3000` (console: `full A`, `available A 3`).
2. `config.py`: `WIFI_SSID`, `WIFI_PASSWORD`, `API_HOST` = laptop IP, keys = `apps/api/.env`.
3. Expected: OLED `ONLINE`, the mock prints an ingest every ~4 s per device; `full A` keeps the
   site A barrier closed and the board reports `DENIED`.

Desktop tests: `python3 -m pytest firmware/micropython/tests -q`, or without pytest
`python3 firmware/micropython/tests/test_firmware.py` and `.../test_app.py` (app.py with
`machine`/`network` stubbed). CI runs all of them (job `firmware`).

## Demo checklist

1. Power: 45 W USB-C PD adapter into the extension board (not the laptop).
2. Phone hotspot on; laptop joined; laptop IP = `API_HOST` in the board's `config.py`
   (if it changed, edit `config.py` and `mpremote cp config.py : + reset`).
3. `npm run db:up`, `SEED_SIMULATED_STATE=OCCUPIED npm run db:seed`, then start the API.
4. Board boots: both OLEDs show `ONLINE`; no `IR FAULT`; every slot LED green or red.
5. Run the wow case once before the audience (FULL → `DENIED`, slot frees → car gets in).
