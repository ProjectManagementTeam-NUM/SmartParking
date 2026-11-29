"""Networking for the site controller: Wi-Fi, POST /api/ingest, WebSocket /ws/device.
Uses only socket/select/json/hashlib so it also runs on desktop CPython (tests)."""
import json
import select
import socket

try:
    import ubinascii as binascii
except ImportError:
    import binascii
try:
    import os
    urandom = os.urandom
except AttributeError:  # very old MicroPython builds
    import urandom as _ur
    urandom = lambda n: bytes(_ur.getrandbits(8) for _ in range(n))  # noqa: E731
import hashlib

from logic import ticks_add, ticks_diff, ticks_ms

WS_GUID = b"258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


class ProtocolError(Exception):
    """The host answered, but not as expected (bad HTTP, failed WS handshake). Unlike
    OSError (timeout, refused, no route) it does not mean the host is unreachable."""


class HostHealth:
    """Shared by the links to one API host: after a network error nobody tries the
    host for skip_ms, so a dead host costs one timeout, not one per link per loop."""

    def __init__(self, skip_ms=5000):
        self.skip_ms, self._until = skip_ms, None

    def usable(self, now):
        return self._until is None or ticks_diff(now, self._until) >= 0

    def failed(self, now):
        self._until = ticks_add(now, self.skip_ms)

    def ok(self):
        self._until = None


class Wifi:
    """Non-blocking station connect with backoff. ensure() is cheap to call every loop."""

    def __init__(self, ssid, password, retry_ms=10000):
        self.ssid, self.password, self.retry_ms = ssid, password, retry_ms
        self._sta = None
        self._last_try = None

    def enabled(self):
        return bool(self.ssid)

    def connected(self):
        return self._sta is not None and self._sta.isconnected()

    def ensure(self, now):
        if not self.enabled():
            return False
        if self._sta is None:
            import network
            self._sta = network.WLAN(network.STA_IF)
            self._sta.active(True)
        if self._sta.isconnected():
            return True
        if self._last_try is None or ticks_diff(now, self._last_try) >= self.retry_ms:
            self._last_try = now
            try:
                self._sta.disconnect()
            except OSError:
                pass
            print("wifi: connecting to", self.ssid)
            self._sta.connect(self.ssid, self.password)
        return False

    def ip(self):
        return self._sta.ifconfig()[0] if self.connected() else None


def _connect(host, port, timeout_s):
    addr = socket.getaddrinfo(host, port, 0, socket.SOCK_STREAM)[0][-1]
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(timeout_s)
    try:
        s.connect(addr)
    except Exception:
        s.close()
        raise
    return s


def _send_all(s, data):
    view = memoryview(data)
    while view:
        n = s.send(view)
        if n is None:   # MicroPython non-blocking may return None
            n = 0
        view = view[n:]


def _read_head(s, limit=4096):
    """Read up to the end of the HTTP headers. Returns (status, headers bytes, rest)."""
    buf = b""
    while b"\r\n\r\n" not in buf:
        chunk = s.recv(512)
        if not chunk:
            break
        buf += chunk
        if len(buf) > limit:
            raise ProtocolError("http: header too long")
    head, _, rest = buf.partition(b"\r\n\r\n")
    line = head.split(b"\r\n", 1)[0]
    parts = line.split(b" ")
    if len(parts) < 2 or not parts[0].startswith(b"HTTP/"):
        raise ProtocolError("http: bad status line")
    return int(parts[1]), head, rest


def http_post_json(host, port, path, body, headers=None, timeout_s=1):
    """POST a JSON body. Returns the HTTP status code; raises OSError on network errors
    and ProtocolError on a malformed answer."""
    data = json.dumps(body).encode()
    req = "POST %s HTTP/1.1\r\nHost: %s:%d\r\nContent-Type: application/json\r\n" \
          "Content-Length: %d\r\nConnection: close\r\n" % (path, host, port, len(data))
    for k, v in (headers or {}).items():
        req += "%s: %s\r\n" % (k, v)
    s = _connect(host, port, timeout_s)
    try:
        _send_all(s, req.encode() + b"\r\n" + data)
        status, _, _ = _read_head(s)
        return status
    finally:
        s.close()


def ws_accept_key(key_b64):
    return binascii.b2a_base64(hashlib.sha1(key_b64 + WS_GUID).digest()).strip()


def ws_frame(opcode, payload, mask=True):
    """Encode one final frame. Clients must mask (RFC 6455 5.3)."""
    n = len(payload)
    head = bytearray([0x80 | opcode])
    mbit = 0x80 if mask else 0
    if n < 126:
        head.append(mbit | n)
    elif n < 65536:
        head.append(mbit | 126)
        head += bytes([n >> 8, n & 0xFF])
    else:
        head.append(mbit | 127)
        head += n.to_bytes(8, "big")
    if not mask:
        return bytes(head) + payload
    key = urandom(4)
    body = bytearray(payload)
    for i in range(n):
        body[i] ^= key[i & 3]
    return bytes(head) + key + bytes(body)


def ws_parse(buf):
    """Parse one frame from buf. Returns (opcode, payload, consumed) or None if incomplete."""
    if len(buf) < 2:
        return None
    opcode = buf[0] & 0x0F
    masked = buf[1] & 0x80
    n = buf[1] & 0x7F
    i = 2
    if n == 126:
        if len(buf) < 4:
            return None
        n = (buf[2] << 8) | buf[3]
        i = 4
    elif n == 127:
        if len(buf) < 10:
            return None
        n = int.from_bytes(bytes(buf[2:10]), "big")
        i = 10
    key = None
    if masked:
        if len(buf) < i + 4:
            return None
        key = buf[i:i + 4]
        i += 4
    if len(buf) < i + n:
        return None
    payload = bytearray(buf[i:i + n])
    if key:
        for j in range(n):
            payload[j] ^= key[j & 3]
    return opcode, bytes(payload), i + n


class WsClient:
    """Minimal text WebSocket client. connect() blocks up to timeout_s; poll() never blocks."""

    def __init__(self):
        self.sock = None
        self._poller = None
        self._buf = b""
        self.rx = 0             # chunks received so far (any frame, pongs included)
        self._timeout_s = 1

    def connected(self):
        return self.sock is not None

    def connect(self, host, port, path, headers=None, timeout_s=1):
        self.close()
        self._timeout_s = timeout_s
        key = binascii.b2a_base64(urandom(16)).strip()
        req = "GET %s HTTP/1.1\r\nHost: %s:%d\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n" \
              "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n" % (path, host, port, key.decode())
        for k, v in (headers or {}).items():
            req += "%s: %s\r\n" % (k, v)
        s = _connect(host, port, timeout_s)
        try:
            _send_all(s, req.encode() + b"\r\n")
            status, head, rest = _read_head(s)
            if status != 101:
                raise ProtocolError("ws: handshake status %d" % status)
            if ws_accept_key(key) not in head:
                raise ProtocolError("ws: bad Sec-WebSocket-Accept")
        except Exception:
            s.close()
            raise
        s.setblocking(False)
        self.sock, self._buf = s, rest
        self._poller = select.poll()
        self._poller.register(s, select.POLLIN)

    def poll(self):
        """Returns received text messages. Raises OSError when the connection is gone."""
        if self.sock is None:
            raise OSError("ws: not connected")
        while self._poller.poll(0):
            try:
                chunk = self.sock.recv(1024)
            except OSError as e:
                if e.args and e.args[0] in (11, 35):  # EAGAIN / EWOULDBLOCK
                    break
                raise
            if not chunk:
                self.close()
                raise OSError("ws: closed by server")
            self.rx += 1
            self._buf += chunk
            if len(self._buf) > 8192:
                self.close()
                raise OSError("ws: buffer overflow")
        out = []
        while True:
            frame = ws_parse(self._buf)
            if frame is None:
                break
            opcode, payload, used = frame
            self._buf = self._buf[used:]
            if opcode == 0x1:
                out.append(payload.decode())
            elif opcode == 0x9:                  # ping -> pong
                self._send(0xA, payload)
            elif opcode == 0x8:
                self.close()
                raise OSError("ws: close frame")
        return out

    def ping(self):
        self._send(0x9, b"")

    def _send(self, opcode, payload):
        s = self.sock
        s.setblocking(True)
        s.settimeout(self._timeout_s)
        try:
            _send_all(s, ws_frame(opcode, payload))
        finally:
            s.setblocking(False)

    def close(self):
        if self.sock is not None:
            try:
                self.sock.close()
            except OSError:
                pass
        self.sock, self._poller, self._buf = None, None, b""


class DeviceLink:
    """One logical device of the API (esp32-a or esp32-b). The single physical ESP32
    runs one link per site, so the existing seed (two devices) works unchanged."""

    HEARTBEAT_MS = 4000       # protocol: at least every 5 s
    WS_PING_MS = 20000
    BACKOFF_MS = (1000, 2000, 5000, 10000, 20000)
    POST_BACKOFF_MS = (500, 1000, 2000, 4000)   # 404/5xx: the server is up but failing
    ONLINE_MS = 15000                            # online = an ingest succeeded this recently
    WS_DEAD_MS = 45000                           # no frame (not even a pong) this long = dead
    MAX_GATE_EVENTS = 10                         # offline for long: keep only the newest

    def __init__(self, device_id, key, host, port, firmware_version, timeout_s=1, health=None):
        self.device_id, self.key = device_id, key
        self.host, self.port, self.fw = host, port, firmware_version
        self.ws = WsClient()
        self.availability = None      # last {"status", "freeCount"} from the server
        self.post_ok = False
        self._last_post = None
        self._dirty = True
        self._gate_events = []
        self._ws_fail = 0
        self._ws_next = None
        self._ws_last_ping = None
        self._ws_rx_at = None
        self._ws_rx = 0
        self._post_next = None
        self._post_fail = 0
        self.last_ok = None
        self.timeout_s = timeout_s
        self.health = health or HostHealth()

    def online(self, now=None):
        """WS up and an ingest succeeded within ONLINE_MS."""
        now = ticks_ms() if now is None else now
        return self.ws.connected() and self.last_ok is not None and \
            ticks_diff(now, self.last_ok) < self.ONLINE_MS

    def drop(self):
        """Wi-Fi is gone: forget the connection (OLED shows OFFLINE; the cached
        availability is kept, PROTOCOL.md 3.4). Cheap to call every loop."""
        self.ws.close()
        self.post_ok, self.last_ok, self._ws_next = False, None, None

    def mark_dirty(self):
        self._dirty = True

    def gate_event(self, event):
        self._gate_events.append(event)
        if len(self._gate_events) > self.MAX_GATE_EVENTS:
            self._gate_events.pop(0)

    def tick(self, now, slots, budget=2):
        """slots: list of {"id", "state"} with known states only. Polls the WebSocket
        (never blocks), then makes at most `budget` blocking calls (WS connect, POST),
        each bounded by timeout_s. Returns how many it made.
        While the WebSocket is down the POST goes first: the server then has our slots
        before it sends the availability on connect (no stale FULL after an outage)."""
        used = 0
        if budget > 0 and not self.ws.connected() and self._tick_post(now, slots):
            used += 1
        if self._tick_ws(now, used < budget):
            used += 1
        if used < budget and self._tick_post(now, slots):
            used += 1
        return used

    def _tick_ws(self, now, may_block):
        if self.ws.connected():
            try:
                for text in self.ws.poll():
                    self._on_message(text)
                if self.ws.rx != self._ws_rx:
                    self._ws_rx, self._ws_rx_at = self.ws.rx, now
                elif ticks_diff(now, self._ws_rx_at) >= self.WS_DEAD_MS:
                    raise OSError("ws: no frame for %d ms" % self.WS_DEAD_MS)
                if self._ws_last_ping is None or ticks_diff(now, self._ws_last_ping) >= self.WS_PING_MS:
                    self._ws_last_ping = now
                    self.ws.ping()
                return False
            except OSError as e:
                print(self.device_id, "ws lost:", e)
                self.ws.close()
                self._ws_next = now
        if not may_block or not self.health.usable(now):
            return False
        if self._ws_next is not None and ticks_diff(now, self._ws_next) < 0:
            return False
        try:
            self.ws.connect(self.host, self.port, "/ws/device?deviceId=" + self.device_id,
                            {"X-Device-Key": self.key}, timeout_s=self.timeout_s)
            print(self.device_id, "ws connected")
            self._ws_fail, self._ws_last_ping = 0, now
            self._ws_rx, self._ws_rx_at = self.ws.rx, now
            self.health.ok()
        except Exception as e:
            if not isinstance(e, ProtocolError):
                self.health.failed(now)
            delay = self.BACKOFF_MS[min(self._ws_fail, len(self.BACKOFF_MS) - 1)]
            self._ws_fail += 1
            self._ws_next = ticks_add(now, delay)
            print(self.device_id, "ws connect failed:", e, "retry in", delay, "ms")
        return True

    def _on_message(self, text):
        try:
            msg = json.loads(text)
        except ValueError:
            return
        if msg.get("type") == "availability":
            self.availability = {"status": msg.get("status"), "freeCount": msg.get("freeCount")}
            print(self.device_id, "availability", msg.get("parkingId"), msg.get("status"), msg.get("freeCount"))

    def _tick_post(self, now, slots):
        """Returns True when it made a POST (a blocking call)."""
        due = self._dirty or self._gate_events or self._last_post is None or \
            ticks_diff(now, self._last_post) >= self.HEARTBEAT_MS
        if not due or not self.health.usable(now) or \
                (self._post_next is not None and ticks_diff(now, self._post_next) < 0):
            return False
        body = {"deviceId": self.device_id, "firmwareVersion": self.fw}
        if slots:
            body["slots"] = slots
        if self._gate_events:
            body["gate"] = {"event": self._gate_events[0]}
        try:
            status = http_post_json(self.host, self.port, "/api/ingest", body,
                                    {"X-Device-Key": self.key}, timeout_s=self.timeout_s)
        except Exception as e:
            print(self.device_id, "ingest failed:", e)
            if not isinstance(e, ProtocolError):
                self.health.failed(now)
            status = None
        self._after_post(now, status)
        return True

    def _after_post(self, now, status):
        """Every ingest result goes through here. status None = no HTTP answer."""
        self.post_ok = status == 204
        if status is not None:
            self._last_post = now
        if status in (204, 400, 403):
            # sent, or (400/403) will never succeed on retry: drop instead of resending forever
            self._dirty = False
            if self._gate_events:
                self._gate_events.pop(0)
            self._post_fail, self._post_next = 0, None
            if status == 204:
                self.last_ok = now
                self.health.ok()
            else:
                print(self.device_id, "ingest HTTP", status, "- dropped")
            return
        self._post_fail += 1
        if status is None:
            delay = 5000
        elif status == 401:
            delay = 20000                     # wrong key: do not hammer the server
        else:                                 # 404/5xx: 0.5 s, 1 s, 2 s, then every 4 s
            delay = self.POST_BACKOFF_MS[min(self._post_fail, len(self.POST_BACKOFF_MS)) - 1]
        self._post_next = ticks_add(now, delay)
        print(self.device_id, "ingest", status or "failed", "- retry in", delay, "ms")
