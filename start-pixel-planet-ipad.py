"""Serve Pixel Planet to devices on the same private Wi-Fi network."""

from __future__ import annotations

import argparse
import io
import json
import re
import secrets
import socket
import time
from dataclasses import dataclass
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


PORT = 8765
TRANSFER_PREFIX = "/happishows-transfer/"


@dataclass(frozen=True)
class SeriesShare:
    tokens: frozenset[str]
    pack: Path
    expires: float
    manifest: bytes
    episodes: tuple[tuple[int, int], ...]


def open_series_share(pack: Path, tokens: frozenset[str]) -> SeriesShare:
    with pack.open("rb") as file:
        header = file.read(8)
        size = int.from_bytes(header[4:], "little")
        if header[:4] != b"HS01" or not 1 <= size <= 65536:
            raise ValueError("Invalid HappiShows series pack header.")
        manifest = file.read(size)
        entries = json.loads(manifest)["episodes"]
        if not isinstance(entries, list) or not 1 <= len(entries) <= 99:
            raise ValueError("Invalid HappiShows episode list.")
        offset = 8 + size
        episodes = []
        for entry in entries:
            length = entry["size"]
            if type(length) is not int or length < 12:
                raise ValueError("Invalid HappiShows episode size.")
            episodes.append((offset, length))
            offset += length
        if offset != file.seek(0, 2):
            raise ValueError("Incomplete HappiShows series pack.")
    return SeriesShare(tokens, pack, time.monotonic() + 8 * 3600, manifest, tuple(episodes))


def byte_range(header: str, size: int) -> tuple[int, int] | None:
    match = re.fullmatch(r"bytes=([0-9]{0,20})-([0-9]{0,20})", header)
    if not match or not any(match.groups()):
        return None
    first, last = match.groups()
    if not first:
        return (max(0, size - int(last)), size - 1) if int(last) else None
    start = int(first)
    end = min(int(last), size - 1) if last else size - 1
    return (start, end) if start <= end else None


def private_wifi_address() -> str:
    """Ask Windows which address it would use for an ordinary network route."""
    probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        # UDP connect selects a route without sending data to this documentation IP.
        probe.connect(("192.0.2.1", 80))
        address = probe.getsockname()[0]
    finally:
        probe.close()

    if not address.startswith(("10.", "172.", "192.168.")):
        raise RuntimeError("No private Wi-Fi address was found. Connect the laptop to Wi-Fi and try again.")
    return address


class PixelPlanetHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, series_pack=None, **kwargs):
        self.series_pack = series_pack
        self.episode_bytes = None
        super().__init__(*args, **kwargs)

    def send_head(self):
        path = urlsplit(self.path).path
        if not path.startswith(TRANSFER_PREFIX):
            return super().send_head()
        share = self.series_pack
        token, _, resource = path.removeprefix(TRANSFER_PREFIX).partition("/")
        if share is None or token not in share.tokens or time.monotonic() >= share.expires:
            self.send_error(404)
            return None
        if resource == "episodes.json":
            self.send_download_headers(200, "application/json", len(share.manifest))
            self.end_headers()
            return io.BytesIO(share.manifest)
        if resource:
            match = re.fullmatch(r"episode/([1-9][0-9]?)\.mp4", resource)
            if not match or int(match[1]) > len(share.episodes):
                self.send_error(404)
                return None
            return self.send_episode(share, int(match[1]) - 1)
        try:
            pack = share.pack.open("rb")
        except OSError:
            self.send_error(404)
            return None
        try:
            size = pack.seek(0, 2)
            pack.seek(0)
            self.send_download_headers(200, "application/octet-stream", size)
            self.end_headers()
            return pack
        except BaseException:
            pack.close()
            raise

    def send_download_headers(self, status, mime_type, length):
        self.send_response(status)
        self.send_header("Content-Type", mime_type)
        self.send_header("Content-Length", str(length))
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("X-Content-Type-Options", "nosniff")

    def send_episode(self, share, index):
        offset, size = share.episodes[index]
        requested = self.headers.get("Range")
        interval = byte_range(requested, size) if requested is not None else (0, size - 1)
        if interval is None:
            self.send_download_headers(416, "video/mp4", 0)
            self.send_header("Content-Range", f"bytes */{size}")
            self.send_header("Accept-Ranges", "bytes")
            self.end_headers()
            return None
        try:
            file = share.pack.open("rb")
        except OSError:
            self.send_error(404)
            return None
        try:
            first, last = interval
            file.seek(offset + first)
            self.episode_bytes = last - first + 1
            self.send_download_headers(206 if requested is not None else 200, "video/mp4", self.episode_bytes)
            self.send_header("Accept-Ranges", "bytes")
            if requested is not None:
                self.send_header("Content-Range", f"bytes {first}-{last}/{size}")
            self.end_headers()
            return file
        except BaseException:
            file.close()
            raise

    def copyfile(self, source, outputfile):
        remaining = self.episode_bytes
        if remaining is None:
            return super().copyfile(source, outputfile)
        try:
            while remaining:
                chunk = source.read(min(65536, remaining))
                if not chunk:
                    break
                outputfile.write(chunk)
                remaining -= len(chunk)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            # The video player may cancel a request when seeking or closing.
            pass

    def log_message(self, format, *args):
        path = getattr(self, "path", "")
        if not path.startswith(TRANSFER_PREFIX) and "series-transfer=" not in path and "series-watch=" not in path:
            super().log_message(format, *args)


class PixelPlanetServer(ThreadingHTTPServer):
    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.allow_reuse_address = False
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--series-pack", type=Path, help="Make a private series pack available using a temporary link.")
    parser.add_argument("--transfer-token", help="Keep a previously shared series link when restarting.")
    parser.add_argument("--loopback", action="store_true", help="Only serve this computer.")
    parser.add_argument("--port", type=int, default=PORT)
    options = parser.parse_args()
    address = "127.0.0.1" if options.loopback else private_wifi_address()
    root = Path(__file__).resolve().parent
    transfer = None
    if options.series_pack:
        pack = options.series_pack.resolve()
        if not pack.is_file() or pack.is_relative_to(root):
            parser.error("Choose a series pack saved outside the Pixel Planet folder.")
        token = options.transfer_token or secrets.token_urlsafe(18)
        if not re.fullmatch(r"[A-Za-z0-9_-]{24}", token):
            parser.error("A transfer token must be 24 URL-safe characters.")
        code = "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(10))
        try:
            transfer = open_series_share(pack, frozenset((token, code)))
        except (OSError, ValueError, KeyError, TypeError) as error:
            parser.error(f"Could not read the series pack: {error}")
    handler = partial(PixelPlanetHandler, directory=str(root), series_pack=transfer)
    server = PixelPlanetServer((address, options.port), handler)

    print()
    print("PIXEL PLANET IS READY FOR THE IPAD")
    print(f"Open: http://{address}:{server.server_port}/")
    if transfer:
        print(f"Private series import: http://{address}:{server.server_port}/happishows.html"
              f"?v=20261226-play&series-transfer={token}")
        print(f"Watch on home Wi-Fi: http://{address}:{server.server_port}/happishows.html"
              f"?v=20261226-play&series-watch={token}")
        print(f"Transfer code: {code[:5]}-{code[5:]}")
        print("The series link expires after eight hours or when you close this server.")
    print("Keep this window open and keep the laptop awake while the show is on.")
    print("Press Ctrl+C when you are finished.")
    print()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nPixel Planet stopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
