// Pruefwerkzeug (wird im Spiel NICHT geladen): die Bremswirkung neben der Strasse waechst mit der Zeit.
// Geprueft bei 30, 60 und 120 Bildern je Sekunde: Richtwerte mit Vollgas ab Hoechsttempo, Zurueckzaehlen auf der Strasse,
// Hin und Her, schwache Beschleunigung danach, Sprung, Start.
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-bremse.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const w = { console, Math, Uint8Array };
w.window = w;
vm.createContext(w);
['werkzeug', 'fahren'].forEach(d => vm.runInContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), w, { filename: d }));
const R = w.Rennen, T = R.Technik;
R.Rampen = { LUFT_LENKEN: 0.3, zeit() {}, nachFahrt() {}, zustandNeu() {}, sterneSenken() {} };   // Spruenge hier nur ueber z.flug
R.Strecke = { finde: () => ({ kurve: 0 }) };     // gerade Strasse, hier zaehlt nur die Fahrregel
const strecke = { ziellinie: 0, segLaenge: T.segmentLaenge, laenge: 1e7, daten: { horizont: [], wolkenTempo: 0 } };
const regeln = { fliehkraft: 0, rutschZeit: 1, turbo: { faktor: 1.3 } };
const gas = { gas: true };
let fehler = 0;
function pruefe(text, wert, soll, toleranz) {
  const ok = Math.abs(wert - soll) <= toleranz;
  if (!ok) fehler++;
  console.log((ok ? '  OK     ' : '  FEHLER ') + text + ': ' + wert.toFixed(3) + ' (soll ' + soll + ')');
}
const neu = () => { const z = R.Fahren.neu(strecke, regeln, 0, 0); z.tempo = T.hoechstTempo; return z; };
function fahre(z, neben, sekunden, fps) {
  for (let i = 0; i < Math.round(sekunden * fps); i++) { z.x = neben ? 1.3 : 0; R.Fahren.aktualisiere(z, gas, 1 / fps); }
  return z;
}
const anteil = z => z.tempo / T.hoechstTempo;

[30, 60, 120].forEach(fps => {
  console.log(fps + ' Bilder je Sekunde:');
  [[0.25, 0.93, 0.01], [0.5, 0.80, 0.01], [1, 0.34, 0.015], [1.3, 0.10, 0.001], [3, 0.10, 0.001]].forEach(r => {
    // 0,25 s sind bei 30 Bildern keine ganze Zahl von Bildern: in 120stel-Schritten bis zum Zeitpunkt
    const z = neu(), n = Math.floor(r[0] * fps + 1e-9), rest = r[0] - n / fps;
    fahre(z, true, n / fps, fps);
    if (rest > 1e-9) { z.x = 1.3; R.Fahren.aktualisiere(z, gas, rest); }
    pruefe('Tempo nach ' + r[0] + ' s neben der Bahn', anteil(z), r[1], r[2]);
  });
  let z = fahre(neu(), true, 1, fps);
  pruefe('gezaehlte Zeit nach 1 s daneben', z.grasZeit, 1, 1e-6);
  fahre(z, false, 0.5, fps);
  pruefe('nach 0,5 s zurueck auf der Bahn', z.grasZeit, 0.5, 1e-6);
  fahre(z, false, 1, fps);
  pruefe('nach weiteren 1 s', z.grasZeit, 0, 1e-6);
  // Nach einem langen Abstecher ist bei 1,5 s Schluss: zurueck auf der Bahn ist nach 1,5 s alles vergessen,
  // und ein kurzer Ausrutscher danach bremst nicht voll
  z = fahre(neu(), true, 10, fps);
  pruefe('gezaehlte Zeit nach 10 s daneben (Hoechstwert)', z.grasZeit, 1.5, 1e-6);
  fahre(z, false, 1.5, fps);
  pruefe('1,5 s nach dem Abstecher', z.grasZeit, 0, 1e-6);
  z = fahre(neu(), true, 10, fps); fahre(z, false, 1.4, fps); z.tempo = T.hoechstTempo; fahre(z, true, 0.1, fps);
  pruefe('kurzer Ausrutscher kurz danach: Tempoverlust in 0,1 s (nicht voll)', (T.hoechstTempo - z.tempo) / T.hoechstTempo, 0.031, 0.003);
  // Hin und Her: 6 mal 0,3 s daneben und 0,1 s auf der Bahn zaehlt sich auf
  z = neu();
  for (let i = 0; i < 6; i++) { fahre(z, true, 0.3, fps); fahre(z, false, 0.1, fps); }
  pruefe('Hin und Her: gezaehlte Zeit', z.grasZeit, 1.2, 1e-6);
  const vor = (z.tempo = T.hoechstTempo); fahre(z, true, 0.1, fps);
  pruefe('Hin und Her: Tempoverlust in den naechsten 0,1 s (sofort stark)', (vor - z.tempo) / T.hoechstTempo, 0.141, 0.001);
  [[0.2, 0.4], [0.5, 1], [2, 2.5]].forEach(p => pruefe('schwache Beschleunigung nach ' + p[0] + ' s daneben', fahre(neu(), true, p[0], fps).grasNach, p[1], 1e-6));
  z = fahre(neu(), true, 1, fps); z.flug = {}; z.tempo = T.hoechstTempo; fahre(z, true, 0.6, fps);
  pruefe('im Sprung zaehlt keine Zeit (vorher 1 s, 0,6 s Flug)', z.grasZeit, 0.4, 1e-6);
  pruefe('im Sprung bleibt das Tempo', anteil(z), 1, 1e-9);
});
pruefe('Start und Neustart: Zaehler', R.Fahren.neu(strecke, regeln, 0, 0).grasZeit, 0, 0);
console.log(fehler ? 'GESAMT: ' + fehler + ' FEHLER' : 'GESAMT: OK');
process.exitCode = fehler ? 1 : 0;
