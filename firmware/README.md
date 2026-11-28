# Firmware (Role 3)

**Current firmware: [`micropython/`](micropython/README.md)** — one ESP32 runs both sites and
reports as two devices (`esp32-a`, `esp32-b`). The PlatformIO project below is the original
skeleton, kept for reference. Not part of the npm workspace.

1. Install PlatformIO (VS Code extension or `pip install platformio`).
2. `cp include/config.example.h include/config.h` and fill in Wi-Fi, API host and device key.
3. `pio run -t upload && pio device monitor`

The message format is defined in [PROTOCOL.md](PROTOCOL.md). Changing it means changing `packages/shared/src/protocol.ts` in the same PR.
