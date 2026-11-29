"""Tiny stand-in for apps/api (desktop Python 3, no dependencies) to test the ESP32 over
Wi-Fi without Postgres/Node. Implements POST /api/ingest and WS /ws/device.

    python3 firmware/micropython/tools/mock_api.py --port 3000
    then in the console:  full A   |   available A 3   |   quit

Prints every ingest body. Keys: dev-esp32-a, dev-esp32-b (as in apps/api/.env.example)."""
import argparse
import base64
import hashlib
import json
import socket
import threading

KEYS = {"esp32-a": "dev-esp32-a", "esp32-b": "dev-esp32-b"}
PARKING = {"esp32-a": "A", "esp32-b": "B"}
GUID = b"258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


class MockApi:
    def __init__(self, host="0.0.0.0", port=0, verbose=True):
        self.verbose = verbose
        self.ingests = []                       # (device_id, body) for tests
        self.requests = 0                       # every POST /api/ingest, answered or not
        self.force_status = None                # tests: answer every ingest with this status
        self.ws_upgrades = 0                    # accepted WebSocket connections
        self.answer_pings = True                # tests: False = a peer that went silent
        self.availability = {"A": ("AVAILABLE", 4), "B": ("AVAILABLE", 5)}
        self._ws = []                           # (conn, parking)
        self._lock = threading.Lock()
        self.srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.srv.bind((host, port))
        self.srv.listen(8)
        self.port = self.srv.getsockname()[1]
        threading.Thread(target=self._accept, daemon=True).start()

    def log(self, *a):
        if self.verbose:
            print(*a, flush=True)

    def _accept(self):
        while True:
            try:
                conn, _ = self.srv.accept()
            except OSError:
                return
            threading.Thread(target=self._handle, args=(conn,), daemon=True).start()

    def _handle(self, conn):
        try:
            buf = b""
            while b"\r\n\r\n" not in buf:
                chunk = conn.recv(1024)
                if not chunk:
                    return
                buf += chunk
            head, _, body = buf.partition(b"\r\n\r\n")
            lines = head.decode().split("\r\n")
            method, path, _ = lines[0].split(" ", 2)
            hdr = {k.strip().lower(): v.strip() for k, v in (ln.split(":", 1) for ln in lines[1:] if ":" in ln)}
            if method == "POST" and path == "/api/ingest":
                n = int(hdr.get("content-length", "0"))
                while len(body) < n:
                    body += conn.recv(1024)
                self._ingest(conn, hdr, body[:n])
            elif method == "GET" and path.startswith("/ws/device"):
                self._ws_upgrade(conn, hdr, path)
                return                          # keep the socket open
            else:
                conn.sendall(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")
            conn.close()
        except Exception as e:
            self.log("mock: handler error", e)
            conn.close()

    def _ingest(self, conn, hdr, raw):
        self.requests += 1
        if self.force_status:
            conn.sendall(b"HTTP/1.1 %d Forced\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
                         % self.force_status)
            return
        try:
            body = json.loads(raw)
        except ValueError:
            conn.sendall(b"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n")
            return
        dev = body.get("deviceId")
        if KEYS.get(dev) != hdr.get("x-device-key"):
            conn.sendall(b"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n")
            return
        prefix = PARKING[dev]
        if any(not s["id"].startswith(prefix) for s in body.get("slots", [])):
            conn.sendall(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n")
            return
        self.ingests.append((dev, body))
        self.log("ingest", json.dumps(body))
        conn.sendall(b"HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n")

    def _ws_upgrade(self, conn, hdr, path):
        query = dict(p.split("=", 1) for p in path.partition("?")[2].split("&") if "=" in p)
        dev = query.get("deviceId", "")
        if KEYS.get(dev) != (hdr.get("x-device-key") or query.get("key")):
            conn.sendall(b"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")
            conn.close()
            return
        accept = base64.b64encode(hashlib.sha1(hdr["sec-websocket-key"].encode() + GUID).digest())
        self.ws_upgrades += 1                   # before the 101: the client may check at once
        conn.sendall(b"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                     b"Sec-WebSocket-Accept: " + accept + b"\r\n\r\n")
        parking = PARKING[dev]
        with self._lock:
            self._ws.append((conn, parking))
        self.log("ws connected", dev)
        self._send(conn, parking)
        threading.Thread(target=self._ws_reader, args=(conn,), daemon=True).start()

    def _ws_reader(self, conn):
        try:
            while True:
                data = conn.recv(1024)
                if not data:
                    break
                if data[0] & 0x0F == 0x9 and self.answer_pings:   # ping -> pong
                    conn.sendall(bytes([0x8A, 0]))
        except OSError:
            pass
        with self._lock:
            self._ws = [w for w in self._ws if w[0] is not conn]

    def _send(self, conn, parking):
        status, free = self.availability[parking]
        msg = json.dumps({"type": "availability", "parkingId": parking, "status": status,
                          "freeCount": free}).encode()
        conn.sendall(bytes([0x81, len(msg)]) + msg)

    def set_availability(self, parking, status, free):
        self.availability[parking] = (status, free)
        with self._lock:
            for conn, p in list(self._ws):
                if p == parking:
                    try:
                        self._send(conn, parking)
                    except OSError:
                        pass

    def ws_count(self):
        with self._lock:
            return len(self._ws)

    def close(self):
        self.srv.close()
        with self._lock:
            for conn, _ in self._ws:
                conn.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=3000)
    args = ap.parse_args()
    api = MockApi(port=args.port)
    print("mock API on port", api.port, "- commands: full A | available A 3 | quit")
    while True:
        cmd = input().split()
        if not cmd:
            continue
        if cmd[0] == "quit":
            break
        if cmd[0] == "full" and len(cmd) == 2:
            api.set_availability(cmd[1], "FULL", 0)
        elif cmd[0] == "available" and len(cmd) == 3:
            api.set_availability(cmd[1], "AVAILABLE", int(cmd[2]))
        else:
            print("?")


if __name__ == "__main__":
    main()
