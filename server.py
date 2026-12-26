"""Local game server: serves this folder and saves game logs to src/logs."""
import json
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LOGS = ROOT / "src" / "logs"
PORT = 8000
ORIGINS = {f"http://localhost:{PORT}", f"http://127.0.0.1:{PORT}"}


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Always load the newest code after an edit.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def add_history(self):
        """One line of the war record per finished game."""
        if self.headers.get("Origin") not in ORIGINS:
            return self.send_error(403)
        game = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        LOGS.mkdir(parents=True, exist_ok=True)
        path = LOGS / "history.json"
        try:
            games = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            games = []
        games = [g for g in games if g.get("id") != game.get("id")] + [game]
        path.write_text(json.dumps(games[-100:]), encoding="utf-8")
        self.send_response(204)
        self.end_headers()

    def save_layout(self):
        """Where the strongpoints have been dragged to on the map."""
        if self.headers.get("Origin") not in ORIGINS:
            return self.send_error(403)
        layout = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        (ROOT / "src" / "data" / "layout.json").write_text(json.dumps(layout), encoding="utf-8")
        self.send_response(204)
        self.end_headers()

    def do_POST(self):
        if self.path == "/history":
            return self.add_history()
        if self.path == "/layout":
            return self.save_layout()
        match = re.fullmatch(r"/log(-append)?/(game-[0-9TZ-]+)", self.path)
        if not match or self.headers.get("Origin") not in ORIGINS:
            return self.send_error(403)
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        LOGS.mkdir(parents=True, exist_ok=True)
        name = match.group(2)
        if match.group(1):
            # Only the new lines arrive: keep what is saved up to where they start.
            try:
                entries = json.loads((LOGS / f"{name}.json").read_text(encoding="utf-8"))
            except (OSError, ValueError):
                return self.send_error(409)
            if not 0 <= body["from"] <= len(entries):
                return self.send_error(409)
            entries[body["from"]:] = body["entries"]
        else:
            entries = body
        (LOGS / f"{name}.json").write_text(json.dumps(entries), encoding="utf-8")
        # A short readable copy for quick bug checks, newest step first.
        lines, group = [], None
        for e in reversed(entries):
            key = (e['turn'], e.get('stage', ''))
            if key != group:
                group = key
                lines.append(f"\n=== Turn {key[0]} : {key[1]} ===")
            lines.append(f"#{e['n']} [{e['phase']}] {e['text']} {json.dumps(e['data']) if e['data'] else ''}")
        (LOGS / f"{name}.txt").write_text("\n".join(lines), encoding="utf-8")
        self.send_response(204)
        self.end_headers()


if __name__ == "__main__":
    print(f"Valley of Iron: http://localhost:{PORT}\nLogs are saved to {LOGS}")
    ThreadingHTTPServer(("127.0.0.1", PORT), partial(Handler, directory=str(ROOT))).serve_forever()
