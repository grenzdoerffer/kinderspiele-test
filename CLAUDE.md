# Projekt Kinderspiele

Einfache Browser-Spiele (nur HTML, CSS, JavaScript, keine externen Bibliotheken) für ein Kind im Grundschulalter, nur privat. Auslieferung über GitHub Pages. Der Auftraggeber kann nicht programmieren, testet auf dem iPad und meldet Ergebnisse zurück. Die Planung läuft in einem separaten Chat.

## Gerät
- iPad 11. Generation, iPadOS 26.6.1, nur Touch. Start als Web-App vom Home-Bildschirm.
- Keine Safari-Funktionen, die nur in den neuesten Versionen laufen. Bei neuen Funktionen die nötige Mindestversion nennen.

## Datenschutz und Inhalte
- Kein Konto, keine Werbung, keine Käufe, keine Datenerfassung, keine Netzwerkzugriffe beim Spielen. Spielstände und Bestwerte nur lokal auf dem Gerät.
- Öffentliches Repository: keine Namen, Fotos oder persönlichen Daten in Code, Inhalten oder Commits. Commits mit der noreply-Adresse.
- Musik und Grafik nur selbst erzeugt oder lizenzfrei. Gekaufte MP3s nie ins Repository.
- Keine Nachbauten bekannter Spiele, Figuren oder Marken (auch nicht Minecraft). Keine Pixel-Optik.

## Spiele
- Texte auf Deutsch, kurz und einfach. Nur Text und Sound, keine Sprachausgabe.
- Audio erst nach der ersten Berührung starten (iOS).
- Mindestens drei Schwierigkeitsstufen (leicht, mittel, schwer), große Touch-Flächen, klares Feedback.
- Bei Rhythmus- und Reaktionsspielen Touch-Verzögerung und Timing auf dem iPad beachten.

## Arbeitsweise
- Vor jeder Arbeit den Stand von GitHub holen (`git fetch`). Bei unerwarteten Commits anhalten und nachfragen, nichts zurücksetzen.
- Kleine Schritte, nach jedem Schritt ein lauffähiger Stand. Bei jeder Änderung die Versionsnummer erhöhen, und zwar nur mit `python version-setzen.py X.Y` (nie von Hand): Das Skript setzt die Version überall und hängt `?v=X.Y` an alle Datei- und Seitenlinks, damit das iPad nach jedem Update alle Dateien neu lädt (Safari-Zwischenspeicher). Neue Dateien und Links in HTML-Seiten einfach schreiben, das Skript ergänzt das Anhängsel; Links in JavaScript auf `.html`-Seiten brauchen es von Anfang an (`'…index.html?v=X.Y'`). Vor jedem Commit `python version-setzen.py` ohne Nummer ausführen, es muss "OK" melden.
- Am Ende eine kurze Erklärung ohne Fachjargon und eine Testanleitung für das iPad in einfachen Schritten.
- Offline-Fähigkeit gibt es vorerst nicht, sie kommt später bei Bedarf. Die Datei `sw.js` meldet alte Service Worker ab, bleibt vorerst liegen und kann später gelöscht werden.
- Einfache Aufgaben erledigt teilweise ein lokales Modell (qwen3-coder über Ollama) auf einem eigenen Zweig. Das normale Claude Code prüft diese Änderungen vor der Übernahme.
- Laufmappe: Am Ende jeder Aufgabe den Abschlussbericht zusätzlich als Datei in `C:\SPIELE-LAUFMAPPE\berichte\` ablegen (eigenes, privates Repository), dort committen und pushen. Dateiname `JJJJ-MM-TT_HHMM_kurzer-titel.md`. Der Bericht enthält: Aufgabe, was gemacht wurde, was geprüft wurde, offene Fragen, Testanleitung. Am Anfang steht, wer berichtet: "Claude Code" oder "lokale KI". Keine persönlichen Daten im Bericht.

## Begleiter im Rhythmusspiel
Der Begleiter neben den Spuren ist auf dem Startbildschirm wählbar (Wahl lokal gespeichert, Schlüssel `kinderspiele.rhythmus.begleiter`). Neuen Begleiter ergänzen:
1. Ordner `bilder/begleiter/<ordner>/` (Kleinbuchstaben, ohne Umlaute) mit genau diesen sechs Bildern, je PNG (bevorzugt) oder SVG, quadratisch: `normal`, `froh`, `sehr-gluecklich`, `traurig`, `sehr-traurig`, `streicheln` (die Hand, die über den Kopf streicht).
2. In `spiele/rhythmus/begleiter.js` eine Zeile `{ name: 'Anzeigename', ordner: '<ordner>' }` anfügen.
3. `python version-setzen.py X.Y`, danach ohne Nummer prüfen. Verhalten und Code bleiben für alle Begleiter gleich. Keine Begleiter nach bekannten Figuren.
Anleitung für die Zeichnungen: `C:\SPIELE-LAUFMAPPE\grafik\begleiter-anleitung.md`.

## Liedeinträge der lokalen KI prüfen
Die lokale KI zählt unzuverlässig und meldet Vorgaben als erfüllt, die sie nicht erfüllt hat. Deshalb beurteilt sie ihre Liedeinträge nicht selbst, sondern prüft sie mit `python werkzeuge/lied-pruefen.py DATEI` (Optionen: `--soll "Ton:Länge ..."` oder `--soll-datei` für eine vorgegebene Melodie, `--bericht DATEI.md` für den Berichtsnamen). Das Werkzeug prüft Format samt Begleitung, zählt Noten und Dauer, bewertet die Spielbarkeit und lässt den Test-Automaten im Spiel laufen.
- Die lokale KI überarbeitet den Liedeintrag, bis das Werkzeug `GESAMT: OK` meldet, und übernimmt die Ausgabe des Werkzeugs wörtlich in ihren Bericht.
- Eigene Zählungen oder Aussagen wie "die Melodie stimmt" sind nicht erlaubt; es gilt nur, was das Werkzeug ausgibt.
- Fertige Lieder im Spiel prüft man mit `--lied ID` auf `spiele/rhythmus/lieder.js`; Spielbarkeitswarnungen erscheinen dort nur als Hinweis, weil diese Lieder auf dem iPad abgenommen sind.
- Begleitstile (Feld `begleitung.stil`): `feierlich` (ruhig), `flott` (Jingle Bells) und `wiegend` (Wiegenlied im 3/4-Takt: weicher Bass auf Schlag 1, leiser Akkord auf 2 und 3, kein Schlagzeug, ruhiger Schluss). `wiegend` verlangt `takt: 3`; das Prüfwerkzeug meldet sonst einen Fehler. Akkorde dürfen lang sein, das Muster beginnt in jedem Takt neu.
- Notennamen sind deutsch: C D E F G A H (H = Ton unter dem C, in Stille Nacht Absicht), dazu die Oktave. `B` ist ein Halbton tiefer als H und fast immer ein Tippfehler; das Prüfwerkzeug gibt bei B einen HINWEIS aus ("ist das gewollt?").
- Jeder Liedeintrag kann ein Feld `hintergrund` haben (`'sterne'` oder `'winter'`, gezeichnet in `spiele/rhythmus/hintergruende.js`; ohne Angabe `'sterne'`). Das Prüfwerkzeug kennt das Feld. Neuer Hintergrund: dort eintragen und im Werkzeug bei `HINTERGRUENDE` ergänzen.
