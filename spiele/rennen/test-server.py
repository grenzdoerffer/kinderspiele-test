#!/usr/bin/env python3
# Testserver fuer das iPad: liefert den ganzen Projektordner im WLAN aus, ohne Zwischenspeicher.
# Nur Python-Standardbibliothek. Start (im Ordner spiele\rennen oder irgendwo sonst):
#     python spiele\rennen\test-server.py
# Beenden: Strg+C im Fenster.
# Wahlweise ein anderer Port: python test-server.py 8123

import http.server
import os
import socket
import sys
import functools

PORT = 8000
WURZEL = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class OhneZwischenspeicher(http.server.SimpleHTTPRequestHandler):
    extensions_map = dict(http.server.SimpleHTTPRequestHandler.extensions_map)
    extensions_map.update({
        '.js': 'text/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.html': 'text/html; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.mp3': 'audio/mpeg',
    })

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def do_GET(self):
        # Nachfragen "hat sich etwas geaendert?" nie mit "nein" beantworten
        for kopf in ('If-Modified-Since', 'If-None-Match'):
            if kopf in self.headers:
                del self.headers[kopf]
        super().do_GET()

    def do_HEAD(self):
        for kopf in ('If-Modified-Since', 'If-None-Match'):
            if kopf in self.headers:
                del self.headers[kopf]
        super().do_HEAD()

    def log_message(self, format, *args):
        sys.stdout.write('  %s  %s\n' % (self.address_string(), format % args))


class Server(http.server.ThreadingHTTPServer):
    # Unter Windows wuerde die Voreinstellung erlauben, einen schon belegten Port
    # still mitzubenutzen. Hier soll stattdessen der naechste freie Port genommen werden.
    allow_reuse_address = False
    daemon_threads = True

    def server_bind(self):
        if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def port_belegt(port):
    """Antwortet unter dieser Nummer (IPv4 oder IPv6) schon ein anderes Programm?"""
    for adresse in ('127.0.0.1', '::1'):
        familie = socket.AF_INET6 if ':' in adresse else socket.AF_INET
        s = socket.socket(familie, socket.SOCK_STREAM)
        s.settimeout(0.3)
        try:
            if s.connect_ex((adresse, port)) == 0:
                return True
        except OSError:
            pass
        finally:
            s.close()
    return False


def lokale_adressen():
    """Adressen dieses Rechners im Heimnetz (zum Beispiel 192.168.x.x)."""
    gefunden = []

    def merken(a):
        if a and a not in gefunden and not a.startswith(('127.', '169.254.')):
            gefunden.append(a)

    # Die Adresse der Netzverbindung nach aussen (es wird nichts gesendet)
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('10.255.255.255', 1))
        merken(s.getsockname()[0])
        s.close()
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            merken(info[4][0])
    except OSError:
        pass
    return gefunden


def main():
    port = PORT
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            sys.exit('Der Port muss eine Zahl sein, zum Beispiel 8000.')

    handler = functools.partial(OhneZwischenspeicher, directory=WURZEL)
    server = None
    for versuch in range(port, port + 20):
        if port_belegt(versuch):
            continue
        try:
            server = Server(('0.0.0.0', versuch), handler)
            port = versuch
            break
        except OSError:
            continue
    if server is None:
        sys.exit('Kein freier Port gefunden. Ist der Server schon gestartet?')

    try:
        sys.stdout.reconfigure(errors='replace')
    except Exception:
        pass

    print()
    print('Testserver laeuft. Ordner: ' + WURZEL)
    print()
    print('  Am PC:    http://localhost:%d/spiele/rennen/' % port)
    adressen = lokale_adressen()
    if adressen:
        for a in adressen:
            print('  Am iPad:  http://%s:%d/spiele/rennen/' % (a, port))
        print('  (iPad und PC muessen im selben WLAN sein. Welche Adresse passt, siehe Anleitung.)')
    else:
        print('  Am iPad:  keine Netzadresse gefunden. Ist der PC mit dem WLAN verbunden?')
    print()
    print('Beenden mit Strg+C. Zwischenspeichern ist abgeschaltet.')
    print()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nServer beendet.')
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
