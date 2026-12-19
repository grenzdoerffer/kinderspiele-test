# Lizenzen

## Klavier-Töne (klang/klavier/)

- Werk: Salamander Grand Piano V3, Yamaha C5, aufgenommen von Alexander Holm
- Lizenz: Creative Commons Namensnennung 3.0 (CC BY 3.0), https://creativecommons.org/licenses/by/3.0/
- Originalquelle: https://archive.org/details/SalamanderGrandPianoV3
- Verwendet werden neun einzelne Töne (C3, D#3, F#3, A3, C4, D#4, F#4, A4, C5) in der MP3-Fassung der Sammlung von Tone.js (https://tonejs.github.io/audio/salamander/). Sie wurden unverändert übernommen; die Zwischentöne entstehen im Spiel durch Tonhöhenverschiebung.
- Die Namensnennung steht auch auf dem Startbildschirm des Rhythmusspiels.

## Strassentechnik des Rennspiels (spiele/rennen/)

- Werk: javascript-racer von Jake Gordon, https://github.com/jakesgordon/javascript-racer
- Lizenz: MIT-Lizenz (vollstaendiger Text unten)
- Verwendet wird nur das Verfahren der Strassentechnik (Strasse aus Teilstuecken mit Kurve und Hoehe, Projektion auf den Bildschirm, Zeichnen von hinten nach vorne, Fahrverhalten mit Fliehkraft). Es lehnt sich an die Dateien v3.hills.html, v4.final.html und common.js der Vorlage an; der Code ist neu und in eigenen Dateien geschrieben (werkzeug.js, strecke.js, fahren.js, zeichnen.js).
- Nicht uebernommen: die Bilder (images/), die Musik (music/) und stats.js der Vorlage. Alle Bilder des Rennspiels sind im Spiel selbst gezeichnet.

```
Copyright (c) 2012, 2013, 2014, 2015, 2016 Jake Gordon and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
## Schlagzeug, Bass, Schellenkranz und Hall (spiele/rhythmus/begleitung.js)

- Alles selbst erzeugt: Bassdrum, Snare, Besen, Hi-Hat, Schellenkranz und Bass entstehen beim Spielen aus einfachen Schwingungen und Rauschen (Web Audio), der Raumklang aus selbst berechnetem Rauschen. Es wird keine fremde Aufnahme verwendet, deshalb ist keine Namensnennung nötig.
- Die Begleit-Akkorde (linke Hand) spielen dieselben Klavier-Töne wie oben (Salamander Grand Piano, CC BY 3.0).
