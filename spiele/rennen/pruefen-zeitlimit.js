// Gemeinsames Zeitlimit fuer die Pruefwerkzeuge (wird im Spiel NICHT geladen). Ein zweiter Faden zaehlt alle 10 s und bricht nach 90 s ab,
// auch wenn das Skript gerade rechnet. (Von aussen laesst sich ein Lauf unter Windows nicht sicher abbrechen.)
const { Worker } = require('worker_threads');
new Worker(`
  const fs = require('fs');
  let s = 0;
  setInterval(() => {
    s += 10;
    if (s >= 90) { fs.writeSync(1, 'ABBRUCH: Zeitlimit 90 s erreicht. Kleinere Stichprobe waehlen.\\n'); process.kill(process.pid); }
    else fs.writeSync(1, '  ... laeuft seit ' + s + ' s\\n');
  }, 10000);
`, { eval: true }).unref();
