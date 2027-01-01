// Farben je Teil: [Farbname, Ton für den Farbpunkt, Datei]. Der erste Eintrag ist das Original aus teile.js.
// Neue Farbe: Bild groß nach bilder/, klein nach bilder/klein/, dann hier EINEN Eintrag anfügen.
// Dateinamen und Farbnamen nie ändern.
// Vierter Wert true: sieht fast aus wie eine andere Farbe und wird nicht mehr angeboten (gespeicherte Looks behalten sie).
var FARBEN = {
  'frisur-bob-braun.webp': [
    ['Braun', '#3b271d', 'frisur-bob-braun.webp'],
    ['Schwarz', '#29262a', 'frisur-bob-braun--schwarz.webp'],
    ['Blond', '#c8a373', 'frisur-bob-braun--blond.webp'],
    ['Kupfer', '#a4471e', 'frisur-bob-braun--kupfer.webp'],
    ['Rosa', '#eb8eb2', 'frisur-bob-braun--rosa.webp'],
    ['Türkis', '#34a7ae', 'frisur-bob-braun--tuerkis.webp'],
    ['Violett', '#7c4aad', 'frisur-bob-braun--violett.webp']
  ],
  'frisur-wellen-braun.webp': [
    ['Braun', '#3b271c', 'frisur-wellen-braun.webp'],
    ['Schwarz', '#29262a', 'frisur-wellen-braun--schwarz.webp'],
    ['Blond', '#c7a272', 'frisur-wellen-braun--blond.webp'],
    ['Kupfer', '#a3471e', 'frisur-wellen-braun--kupfer.webp'],
    ['Rosa', '#eb8db2', 'frisur-wellen-braun--rosa.webp'],
    ['Türkis', '#34a7ae', 'frisur-wellen-braun--tuerkis.webp'],
    ['Violett', '#7b4aad', 'frisur-wellen-braun--violett.webp']
  ],
  'frisur-streng-braun.webp': [
    ['Braun', '#3b281e', 'frisur-streng-braun.webp'],
    ['Schwarz', '#29262a', 'frisur-streng-braun--schwarz.webp'],
    ['Blond', '#c9a373', 'frisur-streng-braun--blond.webp'],
    ['Kupfer', '#a4471e', 'frisur-streng-braun--kupfer.webp'],
    ['Rosa', '#ec8eb3', 'frisur-streng-braun--rosa.webp'],
    ['Türkis', '#34a8af', 'frisur-streng-braun--tuerkis.webp'],
    ['Violett', '#7c4aaf', 'frisur-streng-braun--violett.webp']
  ],
  'frisur-locken-rot.webp': [
    ['Kupfer', '#703118', 'frisur-locken-rot.webp'],
    ['Braun', '#593927', 'frisur-locken-rot--braun.webp'],
    ['Schwarz', '#29262a', 'frisur-locken-rot--schwarz.webp'],
    ['Blond', '#c9a373', 'frisur-locken-rot--blond.webp'],
    ['Rosa', '#ed8eb3', 'frisur-locken-rot--rosa.webp'],
    ['Türkis', '#34a8af', 'frisur-locken-rot--tuerkis.webp'],
    ['Violett', '#7c4aaf', 'frisur-locken-rot--violett.webp']
  ],
  'frisur-glatt-blond.webp': [
    ['Blond', '#a17b54', 'frisur-glatt-blond.webp'],
    ['Braun', '#5a3a28', 'frisur-glatt-blond--braun.webp'],
    ['Schwarz', '#2a272b', 'frisur-glatt-blond--schwarz.webp'],
    ['Kupfer', '#a54820', 'frisur-glatt-blond--kupfer.webp'],
    ['Rosa', '#ee8fb4', 'frisur-glatt-blond--rosa.webp'],
    ['Türkis', '#36a9b0', 'frisur-glatt-blond--tuerkis.webp'],
    ['Violett', '#7d4bb0', 'frisur-glatt-blond--violett.webp']
  ],
  'frisur-hochgesteckt-schwarz.webp': [
    ['Schwarz', '#1b1a17', 'frisur-hochgesteckt-schwarz.webp'],
    ['Braun', '#5a3a28', 'frisur-hochgesteckt-schwarz--braun.webp'],
    ['Blond', '#c9a474', 'frisur-hochgesteckt-schwarz--blond.webp'],
    ['Kupfer', '#a5481f', 'frisur-hochgesteckt-schwarz--kupfer.webp'],
    ['Rosa', '#ed8fb4', 'frisur-hochgesteckt-schwarz--rosa.webp'],
    ['Türkis', '#35a9b0', 'frisur-hochgesteckt-schwarz--tuerkis.webp'],
    ['Violett', '#7d4bb0', 'frisur-hochgesteckt-schwarz--violett.webp']
  ],
  'oberteil-bluse-smaragd.webp': [
    ['Petrol', '#19707c', 'oberteil-bluse-smaragd.webp'],
    ['Bordeaux', '#8c1f3a', 'oberteil-bluse-smaragd--bordeaux.webp'],
    ['Flieder', '#a98bd0', 'oberteil-bluse-smaragd--flieder.webp'],
    ['Champagner', '#dcc19b', 'oberteil-bluse-smaragd--champagner.webp'],
    ['Schwarz', '#2b2a31', 'oberteil-bluse-smaragd--schwarz.webp']
  ],
  'oberteil-lederjacke.webp': [
    ['Schwarz', '#2d2e2c', 'oberteil-lederjacke.webp'],
    ['Braun', '#6a4026', 'oberteil-lederjacke--braun.webp'],
    ['Rot', '#b01c26', 'oberteil-lederjacke--rot.webp'],
    ['Blau', '#2d4a86', 'oberteil-lederjacke--blau.webp'],
    ['Rosa', '#e39ab0', 'oberteil-lederjacke--rosa.webp']
  ],
  'oberteil-samtjacke-weinrot.webp': [
    ['Weinrot', '#430d17', 'oberteil-samtjacke-weinrot.webp'],
    ['Smaragd', '#115d48', 'oberteil-samtjacke-weinrot--smaragd.webp'],
    ['Nachtblau', '#243470', 'oberteil-samtjacke-weinrot--nachtblau.webp'],
    ['Violett', '#5c2b7b', 'oberteil-samtjacke-weinrot--violett.webp'],
    ['Schwarz', '#2a282e', 'oberteil-samtjacke-weinrot--schwarz.webp']
  ],
  'oberteil-strickpullover-creme.webp': [
    ['Creme', '#ddd5c6', 'oberteil-strickpullover-creme.webp'],
    ['Rosa', '#f0b3c4', 'oberteil-strickpullover-creme--rosa.webp'],
    ['Himmelblau', '#a9cbe8', 'oberteil-strickpullover-creme--himmelblau.webp'],
    ['Tannengrün', '#2f6b4f', 'oberteil-strickpullover-creme--tannengruen.webp'],
    ['Rot', '#b8242f', 'oberteil-strickpullover-creme--rot.webp'],
    ['Senfgelb', '#dba632', 'oberteil-strickpullover-creme--senfgelb.webp']
  ],
  'oberteil-paillettentop-gold.webp': [
    ['Gold', '#bf9756', 'oberteil-paillettentop-gold.webp'],
    ['Silber', '#a9afb7', 'oberteil-paillettentop-gold--silber.webp'],
    ['Roségold', '#d99a8e', 'oberteil-paillettentop-gold--rosegold.webp'],
    ['Saphir', '#2c57b4', 'oberteil-paillettentop-gold--saphir.webp'],
    ['Smaragd', '#208a63', 'oberteil-paillettentop-gold--smaragd.webp']
  ],
  'oberteil-blumenbluse-gelb.webp': [
    ['Gelb', '#ebdcb1', 'oberteil-blumenbluse-gelb.webp'],
    ['Rosa', '#ebb9c4', 'oberteil-blumenbluse-gelb--rosa.webp'],
    ['Himmelblau', '#b3d2ea', 'oberteil-blumenbluse-gelb--himmelblau.webp'],
    ['Mint', '#bcead3', 'oberteil-blumenbluse-gelb--mint.webp'],
    ['Flieder', '#d5bfea', 'oberteil-blumenbluse-gelb--flieder.webp']
  ],
  'unterteil-jeans-blau.webp': [
    ['Dunkelblau', '#2e435a', 'unterteil-jeans-blau.webp'],
    ['Hellblau', '#93b4d6', 'unterteil-jeans-blau--hellblau.webp'],
    ['Schwarz', '#2e2f36', 'unterteil-jeans-blau--schwarz.webp'],
    ['Weiß', '#e6e4e0', 'unterteil-jeans-blau--weiss.webp'],
    ['Rosa', '#e0a0b2', 'unterteil-jeans-blau--rosa.webp']
  ],
  'unterteil-rock-altrosa.webp': [
    ['Altrosa', '#b67e7c', 'unterteil-rock-altrosa.webp'],
    ['Creme', '#ead9bd', 'unterteil-rock-altrosa--creme.webp'],
    ['Dunkelgrün', '#2f5e49', 'unterteil-rock-altrosa--dunkelgruen.webp'],
    ['Nachtblau', '#2b3a70', 'unterteil-rock-altrosa--nachtblau.webp'],
    ['Lavendel', '#b3a0d6', 'unterteil-rock-altrosa--lavendel.webp'],
    ['Schwarz', '#2f2d34', 'unterteil-rock-altrosa--schwarz.webp']
  ],
  'unterteil-tuellrock-violett.webp': [
    ['Violett', '#72447b', 'unterteil-tuellrock-violett.webp'],
    ['Rosa', '#ee9dbd', 'unterteil-tuellrock-violett--rosa.webp'],
    ['Türkis', '#3db3b5', 'unterteil-tuellrock-violett--tuerkis.webp'],
    ['Weiß', '#ebe8ec', 'unterteil-tuellrock-violett--weiss.webp'],
    ['Rot', '#b5202f', 'unterteil-tuellrock-violett--rot.webp'],
    ['Schwarz', '#312f38', 'unterteil-tuellrock-violett--schwarz.webp']
  ],
  'unterteil-hose-weiss.webp': [
    ['Weiß', '#e4e1d9', 'unterteil-hose-weiss.webp'],
    ['Beige', '#dac6aa', 'unterteil-hose-weiss--beige.webp'],
    ['Schwarz', '#2d2c33', 'unterteil-hose-weiss--schwarz.webp'],
    ['Marine', '#2a3b6b', 'unterteil-hose-weiss--marine.webp'],
    ['Pink', '#e0679a', 'unterteil-hose-weiss--pink.webp']
  ],
  'unterteil-karorock-rot.webp': [
    ['Rot', '#672523', 'unterteil-karorock-rot.webp'],
    ['Blau', '#224168', 'unterteil-karorock-rot--blau.webp'],
    ['Grün', '#265337', 'unterteil-karorock-rot--gruen.webp'],
    ['Lila', '#533068', 'unterteil-karorock-rot--lila.webp'],
    ['Gelb', '#77602b', 'unterteil-karorock-rot--gelb.webp']
  ],
  'kleid-winterball.webp': [
    ['Dunkelblau', '#1e293f', 'kleid-winterball.webp'],
    ['Rot', '#841f32', 'kleid-winterball--rot.webp'],
    ['Smaragd', '#1b5d4f', 'kleid-winterball--smaragd.webp'],
    ['Violett', '#502e77', 'kleid-winterball--violett.webp'],
    ['Rosa', '#c07c97', 'kleid-winterball--rosa.webp'],
    ['Schwarz', '#2f2e36', 'kleid-winterball--schwarz.webp']
  ],
  'kleid-sommer-koralle.webp': [
    ['Koralle', '#d95d51', 'kleid-sommer-koralle.webp'],
    ['Himmelblau', '#71b2df', 'kleid-sommer-koralle--himmelblau.webp'],
    ['Sonnengelb', '#eac869', 'kleid-sommer-koralle--sonnengelb.webp'],
    ['Mint', '#8bd3b9', 'kleid-sommer-koralle--mint.webp'],
    ['Lila', '#b585df', 'kleid-sommer-koralle--lila.webp']
  ],
  'kleid-gala-rot.webp': [
    ['Rot', '#951f1f', 'kleid-gala-rot.webp'],
    ['Smaragd', '#0f795b', 'kleid-gala-rot--smaragd.webp'],
    ['Nachtblau', '#23408e', 'kleid-gala-rot--nachtblau.webp'],
    ['Schwarz', '#2b2930', 'kleid-gala-rot--schwarz.webp'],
    ['Violett', '#6d2f95', 'kleid-gala-rot--violett.webp'],
    ['Rosa', '#e38ead', 'kleid-gala-rot--rosa.webp']
  ],
  'schuhe-sneaker-weiss.webp': [
    ['Weiß', '#d4d4d0', 'schuhe-sneaker-weiss.webp'],
    ['Rosa', '#f1aabf', 'schuhe-sneaker-weiss--rosa.webp'],
    ['Schwarz', '#39383e', 'schuhe-sneaker-weiss--schwarz.webp'],
    ['Rot', '#c92a33', 'schuhe-sneaker-weiss--rot.webp'],
    ['Himmelblau', '#9dc5e6', 'schuhe-sneaker-weiss--himmelblau.webp']
  ],
  'schuhe-stiefeletten-schwarz.webp': [
    ['Schwarz', '#292926', 'schuhe-stiefeletten-schwarz.webp'],
    ['Braun', '#6e4226', 'schuhe-stiefeletten-schwarz--braun.webp'],
    ['Weinrot', '#7c1d31', 'schuhe-stiefeletten-schwarz--weinrot.webp'],
    ['Weiß', '#dedbd7', 'schuhe-stiefeletten-schwarz--weiss.webp']
  ],
  'schuhe-pumps-rot.webp': [
    ['Rot', '#8a181b', 'schuhe-pumps-rot.webp'],
    ['Schwarz', '#2c282e', 'schuhe-pumps-rot--schwarz.webp'],
    ['Gold', '#d0a263', 'schuhe-pumps-rot--gold.webp'],
    ['Blau', '#2d50a7', 'schuhe-pumps-rot--blau.webp'],
    ['Silber', '#b3b6be', 'schuhe-pumps-rot--silber.webp']
  ],
  'schuhe-ballerinas-rosa.webp': [
    ['Rosa', '#b8817d', 'schuhe-ballerinas-rosa.webp'],
    ['Schwarz', '#353136', 'schuhe-ballerinas-rosa--schwarz.webp'],
    ['Rot', '#bf2b37', 'schuhe-ballerinas-rosa--rot.webp'],
    ['Himmelblau', '#93bbdc', 'schuhe-ballerinas-rosa--himmelblau.webp'],
    ['Gold', '#d2a674', 'schuhe-ballerinas-rosa--gold.webp']
  ],
  'schuhe-sandalen-gold.webp': [
    ['Gold', '#c49071', 'schuhe-sandalen-gold.webp']
  ],
  'oberteil-kapuzenpulli-violett.webp': [
    ['Violett', '#846298', 'oberteil-kapuzenpulli-violett.webp'],
    ['Pink', '#e0659c', 'oberteil-kapuzenpulli-violett--pink.webp'],
    ['Türkis', '#2ba3a8', 'oberteil-kapuzenpulli-violett--tuerkis.webp'],
    ['Rot', '#bf2a35', 'oberteil-kapuzenpulli-violett--rot.webp'],
    ['Schwarz', '#302e36', 'oberteil-kapuzenpulli-violett--schwarz.webp']
  ],
  'oberteil-fransenjacke-jeans.webp': [
    ['Jeansblau', '#4e697e', 'oberteil-fransenjacke-jeans.webp'],
    ['Hellblau', '#9dbddb', 'oberteil-fransenjacke-jeans--hellblau.webp'],
    ['Schwarz', '#34353c', 'oberteil-fransenjacke-jeans--schwarz.webp'],
    ['Rosa', '#e3a3b8', 'oberteil-fransenjacke-jeans--rosa.webp'],
    ['Braun', '#8a5a35', 'oberteil-fransenjacke-jeans--braun.webp']
  ],
  'oberteil-zirkusjacke-rot.webp': [
    ['Rot', '#af211f', 'oberteil-zirkusjacke-rot.webp'],
    ['Blau', '#27479e', 'oberteil-zirkusjacke-rot--blau.webp'],
    ['Violett', '#6a2c92', 'oberteil-zirkusjacke-rot--violett.webp'],
    ['Tannengrün', '#186049', 'oberteil-zirkusjacke-rot--tannengruen.webp'],
    ['Schwarz', '#2d2930', 'oberteil-zirkusjacke-rot--schwarz.webp']
  ],
  'oberteil-winterjacke-hellblau.webp': [
    ['Hellblau', '#aac5d2', 'oberteil-winterjacke-hellblau.webp'],
    ['Rot', '#c02b38', 'oberteil-winterjacke-hellblau--rot.webp'],
    ['Rosa', '#f0a9c0', 'oberteil-winterjacke-hellblau--rosa.webp'],
    ['Senfgelb', '#dda838', 'oberteil-winterjacke-hellblau--senfgelb.webp'],
    ['Violett', '#7c56ab', 'oberteil-winterjacke-hellblau--violett.webp']
  ],
  'schuhe-plateau-bunt.webp': [
    ['Pink-Gelb', '#ce6872', 'schuhe-plateau-bunt.webp'],
    ['Türkis', '#5bb8cd', 'schuhe-plateau-bunt--tuerkis.webp'],
    ['Violett', '#af6bbe', 'schuhe-plateau-bunt--violett.webp'],
    ['Blau', '#6878ce', 'schuhe-plateau-bunt--blau.webp']
  ],
  'schuhe-cowboystiefel-braun.webp': [
    ['Braun', '#82492c', 'schuhe-cowboystiefel-braun.webp'],
    ['Schwarz', '#302c2e', 'schuhe-cowboystiefel-braun--schwarz.webp'],
    ['Rot', '#a8242c', 'schuhe-cowboystiefel-braun--rot.webp'],
    ['Weiß', '#e5ddd1', 'schuhe-cowboystiefel-braun--weiss.webp'],
    ['Rosa', '#e293ad', 'schuhe-cowboystiefel-braun--rosa.webp']
  ],
  'schuhe-lackstiefel-schwarz.webp': [
    ['Schwarz', '#232322', 'schuhe-lackstiefel-schwarz.webp'],
    ['Rot', '#ae1d2a', 'schuhe-lackstiefel-schwarz--rot.webp'],
    ['Weinrot', '#6d192f', 'schuhe-lackstiefel-schwarz--weinrot.webp'],
    ['Violett', '#5e3290', 'schuhe-lackstiefel-schwarz--violett.webp']
  ],
  'schuhe-winterstiefel-weiss.webp': [
    ['Weiß', '#d5ccbf', 'schuhe-winterstiefel-weiss.webp'],
    ['Rosa', '#f0afc3', 'schuhe-winterstiefel-weiss--rosa.webp'],
    ['Himmelblau', '#a6cae6', 'schuhe-winterstiefel-weiss--himmelblau.webp'],
    ['Braun', '#a06f48', 'schuhe-winterstiefel-weiss--braun.webp'],
    ['Schwarz', '#3b3940', 'schuhe-winterstiefel-weiss--schwarz.webp']
  ],
  'unterteil-stufenrock-bunt.webp': [
    ['Bunt', '#c06771', 'unterteil-stufenrock-bunt.webp'],
    ['Beeren', '#874276', 'unterteil-stufenrock-bunt--beeren.webp'],
    ['Meer', '#486e9e', 'unterteil-stufenrock-bunt--meer.webp'],
    ['Pastell', '#cbbfbb', 'unterteil-stufenrock-bunt--pastell.webp']
  ],
  'unterteil-sternenhose-blau.webp': [
    ['Nachtblau', '#212d46', 'unterteil-sternenhose-blau.webp'],
    ['Schwarz', '#27262d', 'unterteil-sternenhose-blau--schwarz.webp'],
    ['Violett', '#512a7e', 'unterteil-sternenhose-blau--violett.webp'],
    ['Weinrot', '#7a1b32', 'unterteil-sternenhose-blau--weinrot.webp'],
    ['Türkis', '#157a82', 'unterteil-sternenhose-blau--tuerkis.webp']
  ],
  'unterteil-tutu-rosa.webp': [
    ['Rosa', '#e9b0b3', 'unterteil-tutu-rosa.webp'],
    ['Weiß', '#f0edf0', 'unterteil-tutu-rosa--weiss.webp'],
    ['Himmelblau', '#a5cbe9', 'unterteil-tutu-rosa--himmelblau.webp'],
    ['Flieder', '#bda3dd', 'unterteil-tutu-rosa--flieder.webp'],
    ['Schwarz', '#35323b', 'unterteil-tutu-rosa--schwarz.webp'],
    ['Pink', '#ea5f9d', 'unterteil-tutu-rosa--pink.webp']
  ],
  'kleid-weltraum-blau.webp': [
    ['Blau', '#2b5589', 'kleid-weltraum-blau.webp'],
    ['Rot', '#b92f3c', 'kleid-weltraum-blau--rot.webp'],
    ['Violett', '#6e3da4', 'kleid-weltraum-blau--violett.webp'],
    ['Pink', '#d45699', 'kleid-weltraum-blau--pink.webp'],
    ['Schwarz', '#2f3039', 'kleid-weltraum-blau--schwarz.webp']
  ],
  'kleid-prinzessin-rosa.webp': [
    ['Rosa', '#e2a3a3', 'kleid-prinzessin-rosa.webp'],
    ['Himmelblau', '#95bee2', 'kleid-prinzessin-rosa--himmelblau.webp'],
    ['Flieder', '#b698d7', 'kleid-prinzessin-rosa--flieder.webp'],
    ['Mint', '#95d1b7', 'kleid-prinzessin-rosa--mint.webp'],
    ['Weiß', '#eee7e7', 'kleid-prinzessin-rosa--weiss.webp'],
    ['Rot', '#b52c3b', 'kleid-prinzessin-rosa--rot.webp']
  ],
  'frisur-flechtzoepfe-braun.webp': [
    ['Braun', '#3d2a1d', 'frisur-flechtzoepfe-braun.webp'],
    ['Schwarz', '#29262a', 'frisur-flechtzoepfe-braun--schwarz.webp'],
    ['Blond', '#c9a373', 'frisur-flechtzoepfe-braun--blond.webp'],
    ['Kupfer', '#a4471e', 'frisur-flechtzoepfe-braun--kupfer.webp'],
    ['Rosa', '#ed8eb3', 'frisur-flechtzoepfe-braun--rosa.webp'],
    ['Türkis', '#34a8af', 'frisur-flechtzoepfe-braun--tuerkis.webp'],
    ['Violett', '#7c4aaf', 'frisur-flechtzoepfe-braun--violett.webp']
  ],
  'frisur-pferdeschwanz-braun.webp': [
    ['Braun', '#482e20', 'frisur-pferdeschwanz-braun.webp'],
    ['Schwarz', '#2a272b', 'frisur-pferdeschwanz-braun--schwarz.webp'],
    ['Blond', '#c7a273', 'frisur-pferdeschwanz-braun--blond.webp'],
    ['Kupfer', '#a4471f', 'frisur-pferdeschwanz-braun--kupfer.webp'],
    ['Rosa', '#ea8eb1', 'frisur-pferdeschwanz-braun--rosa.webp'],
    ['Türkis', '#35a7ad', 'frisur-pferdeschwanz-braun--tuerkis.webp'],
    ['Violett', '#7c4aad', 'frisur-pferdeschwanz-braun--violett.webp']
  ],
  'frisur-flechtkranz-blond.webp': [
    ['Blond', '#976c46', 'frisur-flechtkranz-blond.webp'],
    ['Braun', '#5a3a28', 'frisur-flechtkranz-blond--braun.webp'],
    ['Schwarz', '#2a272b', 'frisur-flechtkranz-blond--schwarz.webp'],
    ['Kupfer', '#a4481f', 'frisur-flechtkranz-blond--kupfer.webp'],
    ['Rosa', '#ed8eb3', 'frisur-flechtkranz-blond--rosa.webp'],
    ['Türkis', '#35a8af', 'frisur-flechtkranz-blond--tuerkis.webp'],
    ['Violett', '#7d4baf', 'frisur-flechtkranz-blond--violett.webp']
  ],
  'kopf-strickmuetze-gelb.webp': [
    ['Gelb', '#d9a63e', 'kopf-strickmuetze-gelb.webp'],
    ['Rot', '#c02b36', 'kopf-strickmuetze-gelb--rot.webp'],
    ['Pink', '#e2679f', 'kopf-strickmuetze-gelb--pink.webp'],
    ['Petrol', '#217f86', 'kopf-strickmuetze-gelb--petrol.webp'],
    ['Schwarz', '#35333b', 'kopf-strickmuetze-gelb--schwarz.webp'],
    ['Weiß', '#eeeae2', 'kopf-strickmuetze-gelb--weiss.webp']
  ],
  'kopf-bommelmuetze-rot.webp': [
    ['Rot', '#a12e2d', 'kopf-bommelmuetze-rot.webp'],
    ['Blau', '#31549e', 'kopf-bommelmuetze-rot--blau.webp'],
    ['Tannengrün', '#25684c', 'kopf-bommelmuetze-rot--tannengruen.webp'],
    ['Rosa', '#de8ba6', 'kopf-bommelmuetze-rot--rosa.webp'],
    ['Violett', '#6e3f96', 'kopf-bommelmuetze-rot--violett.webp']
  ],
  'kopf-baskenmuetze-rot.webp': [
    ['Rot', '#9e2627', 'kopf-baskenmuetze-rot.webp'],
    ['Schwarz', '#2f2d33', 'kopf-baskenmuetze-rot--schwarz.webp'],
    ['Blau', '#2d4f9e', 'kopf-baskenmuetze-rot--blau.webp'],
    ['Rosa', '#e79ab4', 'kopf-baskenmuetze-rot--rosa.webp'],
    ['Senfgelb', '#d8a232', 'kopf-baskenmuetze-rot--senfgelb.webp'],
    ['Creme', '#e8dcc4', 'kopf-baskenmuetze-rot--creme.webp']
  ],
  'kopf-zylinder-schwarz.webp': [
    ['Schwarz', '#252422', 'kopf-zylinder-schwarz.webp'],
    ['Violett', '#562f88', 'kopf-zylinder-schwarz--violett.webp'],
    ['Blau', '#27458d', 'kopf-zylinder-schwarz--blau.webp'],
    ['Weiß', '#e6e2de', 'kopf-zylinder-schwarz--weiss.webp']
  ],
  'kopf-sternenreif-gold.webp': [
    ['Gold', '#ddaf5f', 'kopf-sternenreif-gold.webp']
  ],
  'kopf-diadem-gold.webp': [
    ['Gold', '#b9865e', 'kopf-diadem-gold.webp']
  ],
  'kopf-strohhut-natur.webp': [
    ['Rot', '#c33b36', 'kopf-strohhut-natur.webp'],
    ['Blau', '#3a5aa7', 'kopf-strohhut-natur--blau.webp'],
    ['Schwarz', '#3b2f33', 'kopf-strohhut-natur--schwarz.webp'],
    ['Rosa', '#e87fa7', 'kopf-strohhut-natur--rosa.webp'],
    ['Türkis', '#38a2a5', 'kopf-strohhut-natur--tuerkis.webp']
  ],
  'kopf-cowboyhut-braun.webp': [
    ['Braun', '#b18c62', 'kopf-cowboyhut-braun.webp'],
    ['Schwarz', '#35312f', 'kopf-cowboyhut-braun--schwarz.webp'],
    ['Weiß', '#ece4d6', 'kopf-cowboyhut-braun--weiss.webp'],
    ['Rosa', '#e79db5', 'kopf-cowboyhut-braun--rosa.webp'],
    ['Rot', '#a9272f', 'kopf-cowboyhut-braun--rot.webp']
  ],
  'acc-sonnenbrille-pink.webp': [
    ['Pink', '#b13d62', 'acc-sonnenbrille-pink.webp'],
    ['Schwarz', '#332c32', 'acc-sonnenbrille-pink--schwarz.webp'],
    ['Blau', '#3761b8', 'acc-sonnenbrille-pink--blau.webp'],
    ['Rot', '#c22734', 'acc-sonnenbrille-pink--rot.webp'],
    ['Weiß', '#ebe2e3', 'acc-sonnenbrille-pink--weiss.webp'],
    ['Gold', '#ce9f41', 'acc-sonnenbrille-pink--gold.webp']
  ],
  'acc-brille-gold.webp': [
    ['Gold', '#a17455', 'acc-brille-gold.webp']
  ],
  'acc-kette-stern.webp': [
    ['Gold', '#b7925d', 'acc-kette-stern.webp']
  ],
  'acc-perlenkette.webp': [
    ['Perlweiß', '#c7b299', 'acc-perlenkette.webp']
  ],
  'acc-handtasche-rot.webp': [
    ['Rot', '#932a29', 'acc-handtasche-rot.webp'],
    ['Schwarz', '#342f35', 'acc-handtasche-rot--schwarz.webp'],
    ['Blau', '#3257a3', 'acc-handtasche-rot--blau.webp'],
    ['Rosa', '#e491ab', 'acc-handtasche-rot--rosa.webp'],
    ['Senfgelb', '#d59f38', 'acc-handtasche-rot--senfgelb.webp'],
    ['Violett', '#6f429b', 'acc-handtasche-rot--violett.webp']
  ],
  'acc-strandtasche-bunt.webp': [
    ['Bunt', '#b68064', 'acc-strandtasche-bunt.webp']
  ],
  'acc-abendtasche-gold.webp': [
    ['Gold', '#bc9963', 'acc-abendtasche-gold.webp'],
    ['Silber', '#b4b9c2', 'acc-abendtasche-gold--silber.webp'],
    ['Schwarz', '#34323a', 'acc-abendtasche-gold--schwarz.webp'],
    ['Roségold', '#dc9d91', 'acc-abendtasche-gold--rosegold.webp'],
    ['Saphir', '#2f58b0', 'acc-abendtasche-gold--saphir.webp']
  ],
  'kleid-fee-violett.webp': [
    ['Violett', '#7d79ae', 'kleid-fee-violett.webp'],
    ['Rosenrot', '#b16680', 'kleid-fee-violett--rosenrot.webp'],
    ['Waldgrün', '#669d7a', 'kleid-fee-violett--waldgruen.webp'],
    ['Eisblau', '#82aec1', 'kleid-fee-violett--eisblau.webp'],
    ['Abendrot', '#bf7562', 'kleid-fee-violett--abendrot.webp']
  ],
  'kopf-blumenkranz-bunt.webp': [
    ['Rosa', '#e58fab', 'kopf-blumenkranz-bunt.webp'],
    ['Blau', '#7faee8', 'kopf-blumenkranz-bunt--blau.webp'],
    ['Orange', '#efa75c', 'kopf-blumenkranz-bunt--orange.webp']
  ],
  'kopf-krone-kristall.webp': [
    ['Silber', '#c9ced6', 'kopf-krone-kristall.webp']
  ],
  'kopf-muschelkranz.webp': [
    ['Perlweiß', '#ead6c2', 'kopf-muschelkranz.webp']
  ],
  'kopf-federband.webp': [
    ['Schwarz', '#292c25', 'kopf-federband.webp']
  ],
  'kopf-dreispitz.webp': [
    ['Schwarz', '#26211c', 'kopf-dreispitz.webp']
  ],
  'kopf-safarihut.webp': [
    ['Beige', '#d7c1a5', 'kopf-safarihut.webp']
  ],
  'kopf-schleife-rot.webp': [
    ['Rot', '#b22319', 'kopf-schleife-rot.webp'],
    ['Schwarz', '#2d2a31', 'kopf-schleife-rot--schwarz.webp'],
    ['Rosa', '#ea92b2', 'kopf-schleife-rot--rosa.webp'],
    ['Nachtblau', '#2b3e85', 'kopf-schleife-rot--nachtblau.webp'],
    ['Weiß', '#ede8e7', 'kopf-schleife-rot--weiss.webp'],
    ['Violett', '#713f9e', 'kopf-schleife-rot--violett.webp']
  ],
  'kopf-kirschblueten.webp': [
    ['Rosa', '#f0b6c6', 'kopf-kirschblueten.webp']
  ],
  'acc-maske-blau.webp': [
    ['Nachtblau', '#132c4c', 'acc-maske-blau.webp'],
    ['Weinrot', '#621d34', 'acc-maske-blau--weinrot.webp'],
    ['Violett', '#4c2e78', 'acc-maske-blau--violett.webp'],
    ['Smaragd', '#16574c', 'acc-maske-blau--smaragd.webp'],
    ['Schwarz', '#262933', 'acc-maske-blau--schwarz.webp']
  ],
  'acc-federmaske-rot.webp': [
    ['Rot', '#9c1b18', 'acc-federmaske-rot.webp'],
    ['Violett', '#743e96', 'acc-federmaske-rot--violett.webp'],
    ['Blau', '#3358a2', 'acc-federmaske-rot--blau.webp'],
    ['Schwarz', '#342d34', 'acc-federmaske-rot--schwarz.webp'],
    ['Pink', '#d15c8d', 'acc-federmaske-rot--pink.webp']
  ],
  'acc-herzbrille-rot.webp': [
    ['Rot', '#bf241c', 'acc-herzbrille-rot.webp'],
    ['Pink', '#dd6291', 'acc-herzbrille-rot--pink.webp'],
    ['Sonnengelb', '#e1af3d', 'acc-herzbrille-rot--sonnengelb.webp'],
    ['Weiß', '#e5d5d3', 'acc-herzbrille-rot--weiss.webp'],
    ['Schwarz', '#392a2f', 'acc-herzbrille-rot--schwarz.webp'],
    ['Türkis', '#3d9a9d', 'acc-herzbrille-rot--tuerkis.webp']
  ],
  'acc-katzenbrille-schwarz.webp': [
    ['Schwarz', '#2a3030', 'acc-katzenbrille-schwarz.webp'],
    ['Rot', '#b3202c', 'acc-katzenbrille-schwarz--rot.webp'],
    ['Blau', '#2c56a8', 'acc-katzenbrille-schwarz--blau.webp'],
    ['Rosa', '#e58bab', 'acc-katzenbrille-schwarz--rosa.webp'],
    ['Weiß', '#eee9e4', 'acc-katzenbrille-schwarz--weiss.webp']
  ],
  'acc-fliegerbrille.webp': [
    ['Gold', '#c79a52', 'acc-fliegerbrille.webp'],
    ['Blau', '#3f6fb0', 'acc-fliegerbrille--blau.webp'],
    ['Rosa', '#b8558a', 'acc-fliegerbrille--rosa.webp'],
    ['Violett', '#6a47a8', 'acc-fliegerbrille--violett.webp'],
    ['Grün', '#3b8a5c', 'acc-fliegerbrille--gruen.webp']
  ],
  'acc-collier-saphir.webp': [
    ['Saphir', '#163572', 'acc-collier-saphir.webp'],
    ['Rot', '#891c34', 'acc-collier-saphir--rot.webp'],
    ['Smaragd', '#16745d', 'acc-collier-saphir--smaragd.webp'],
    ['Violett', '#5f3599', 'acc-collier-saphir--violett.webp']
  ],
  'acc-muschelkette.webp': [
    ['Perlweiß', '#efe6d6', 'acc-muschelkette.webp']
  ],
  'acc-bluetenkette-pink.webp': [
    ['Pink', '#b31476', 'acc-bluetenkette-pink.webp'],
    ['Violett', '#8244ae', 'acc-bluetenkette-pink--violett.webp'],
    ['Orange', '#e08236', 'acc-bluetenkette-pink--orange.webp'],
    ['Blau', '#4772c1', 'acc-bluetenkette-pink--blau.webp']
  ],
  'acc-halstuch-rot.webp': [
    ['Rot', '#ae221a', 'acc-halstuch-rot.webp'],
    ['Blau', '#3056a7', 'acc-halstuch-rot--blau.webp'],
    ['Sonnengelb', '#e7be44', 'acc-halstuch-rot--sonnengelb.webp'],
    ['Schwarz', '#2e2c32', 'acc-halstuch-rot--schwarz.webp'],
    ['Rosa', '#e997b4', 'acc-halstuch-rot--rosa.webp'],
    ['Türkis', '#30a2a7', 'acc-halstuch-rot--tuerkis.webp']
  ],
  'acc-federboa-weiss.webp': [
    ['Weiß', '#e1e2e0', 'acc-federboa-weiss.webp'],
    ['Rosa', '#efa8c2', 'acc-federboa-weiss--rosa.webp'],
    ['Rot', '#bd2434', 'acc-federboa-weiss--rot.webp'],
    ['Schwarz', '#34323a', 'acc-federboa-weiss--schwarz.webp'],
    ['Türkis', '#46b3b8', 'acc-federboa-weiss--tuerkis.webp'],
    ['Violett', '#8652b5', 'acc-federboa-weiss--violett.webp']
  ],
  'acc-schal-beige.webp': [
    ['Beige', '#b08753', 'acc-schal-beige.webp'],
    ['Rot', '#b32a35', 'acc-schal-beige--rot.webp'],
    ['Petrol', '#24727b', 'acc-schal-beige--petrol.webp'],
    ['Creme', '#e8deca', 'acc-schal-beige--creme.webp'],
    ['Rosa', '#e8a1b7', 'acc-schal-beige--rosa.webp'],
    ['Schwarz', '#35333a', 'acc-schal-beige--schwarz.webp']
  ],
  'acc-ohrperlen.webp': [
    ['Perlweiß', '#e9e1da', 'acc-ohrperlen.webp']
  ],
  'acc-creolen.webp': [
    ['Gold', '#d8a94a', 'acc-creolen.webp']
  ],
  'acc-sternohrringe.webp': [
    ['Gold', '#d8a63f', 'acc-sternohrringe.webp']
  ],
  'acc-schmetterling-blau.webp': [
    ['Blau', '#1f82cc', 'acc-schmetterling-blau.webp'],
    ['Violett', '#822fcc', 'acc-schmetterling-blau--violett.webp'],
    ['Rosa', '#cb4a88', 'acc-schmetterling-blau--rosa.webp'],
    ['Orange', '#cb6a27', 'acc-schmetterling-blau--orange.webp'],
    ['Grün', '#41cc68', 'acc-schmetterling-blau--gruen.webp']
  ],
  'acc-federfluegel-weiss.webp': [
    ['Weiß', '#d0d2d0', 'acc-federfluegel-weiss.webp'],
    ['Schwarz', '#3a3841', 'acc-federfluegel-weiss--schwarz.webp'],
    ['Rosa', '#efb2c8', 'acc-federfluegel-weiss--rosa.webp'],
    ['Gold', '#d5ab5e', 'acc-federfluegel-weiss--gold.webp'],
    ['Himmelblau', '#a5cbe8', 'acc-federfluegel-weiss--himmelblau.webp']
  ],
  'acc-umhang-schwarz.webp': [
    ['Schwarz', '#131313', 'acc-umhang-schwarz.webp'],
    ['Weinrot', '#7c192f', 'acc-umhang-schwarz--weinrot.webp'],
    ['Nachtblau', '#263679', 'acc-umhang-schwarz--nachtblau.webp'],
    ['Violett', '#5a2e8c', 'acc-umhang-schwarz--violett.webp'],
    ['Smaragd', '#17614b', 'acc-umhang-schwarz--smaragd.webp']
  ],
  'acc-laterne.webp': [
    ['Schwarz', '#3c3424', 'acc-laterne.webp']
  ],
  'acc-blumenkorb.webp': [
    ['Rosa', '#ee9db4', 'acc-blumenkorb.webp']
  ],
  'acc-muscheltasche.webp': [
    ['Perlweiß', '#ece6dc', 'acc-muscheltasche.webp']
  ],
  'acc-abenteuertasche-braun.webp': [
    ['Braun', '#914c29', 'acc-abenteuertasche-braun.webp'],
    ['Schwarz', '#2f2c2f', 'acc-abenteuertasche-braun--schwarz.webp'],
    ['Weinrot', '#7a1c2f', 'acc-abenteuertasche-braun--weinrot.webp'],
    ['Senfgelb', '#d39e37', 'acc-abenteuertasche-braun--senfgelb.webp']
  ],
  'oberteil-rollkragen-rost.webp': [
    ['Kupfer', '#994227', 'oberteil-rollkragen-rost.webp'],
    ['Creme', '#eae1cf', 'oberteil-rollkragen-rost--creme.webp'],
    ['Petrol', '#377b86', 'oberteil-rollkragen-rost--petrol.webp'],
    ['Beeren', '#964069', 'oberteil-rollkragen-rost--beeren.webp'],
    ['Schwarz', '#3d3b40', 'oberteil-rollkragen-rost--schwarz.webp']
  ],
  'oberteil-karohemd-rot.webp': [
    ['Rot', '#8c2b29', 'oberteil-karohemd-rot.webp'],
    ['Blau', '#375c8b', 'oberteil-karohemd-rot--blau.webp'],
    ['Lila', '#72418b', 'oberteil-karohemd-rot--lila.webp'],
    ['Gelb', '#9f8439', 'oberteil-karohemd-rot--gelb.webp']
  ],
  'oberteil-rueschenbluse-creme.webp': [
    ['Creme', '#f0ede0', 'oberteil-rueschenbluse-creme.webp'],
    ['Rosa', '#f0bfce', 'oberteil-rueschenbluse-creme--rosa.webp'],
    ['Himmelblau', '#b5d1e9', 'oberteil-rueschenbluse-creme--himmelblau.webp'],
    ['Flieder', '#c5b1e1', 'oberteil-rueschenbluse-creme--flieder.webp'],
    ['Schwarz', '#45434b', 'oberteil-rueschenbluse-creme--schwarz.webp']
  ],
  'oberteil-norweger-blau.webp': [
    ['Blau', '#2f4c70', 'oberteil-norweger-blau.webp'],
    ['Rot', '#7b3338', 'oberteil-norweger-blau--rot.webp'],
    ['Tannengrün', '#355f4b', 'oberteil-norweger-blau--tannengruen.webp'],
    ['Violett', '#583f70', 'oberteil-norweger-blau--violett.webp']
  ],
  'oberteil-trenchjacke-beige.webp': [
    ['Beige', '#d6c497', 'oberteil-trenchjacke-beige.webp'],
    ['Nachtblau', '#495783', 'oberteil-trenchjacke-beige--nachtblau.webp'],
    ['Rot', '#bc4850', 'oberteil-trenchjacke-beige--rot.webp'],
    ['Schwarz', '#403f45', 'oberteil-trenchjacke-beige--schwarz.webp']
  ],
  'oberteil-batikshirt-bunt.webp': [
    ['Bunt', '#e2dfdb', 'oberteil-batikshirt-bunt.webp']
  ],
  'oberteil-kimonobluse-rot.webp': [
    ['Rot', '#c65658', 'oberteil-kimonobluse-rot.webp'],
    ['Nachtblau', '#5265a7', 'oberteil-kimonobluse-rot--nachtblau.webp'],
    ['Violett', '#9c6cbb', 'oberteil-kimonobluse-rot--violett.webp'],
    ['Petrol', '#61a4b1', 'oberteil-kimonobluse-rot--petrol.webp']
  ],
  'oberteil-matrosenbluse-weiss.webp': [
    ['Weiß', '#eceeeb', 'oberteil-matrosenbluse-weiss.webp']
  ],
  'oberteil-folklorebluse-weiss.webp': [
    ['Weiß', '#e8e8e0', 'oberteil-folklorebluse-weiss.webp']
  ],
  'oberteil-regenjacke-gelb.webp': [
    ['Gelb', '#f0d442', 'oberteil-regenjacke-gelb.webp'],
    ['Rot', '#dc444a', 'oberteil-regenjacke-gelb--rot.webp'],
    ['Blau', '#5796e4', 'oberteil-regenjacke-gelb--blau.webp'],
    ['Pink', '#f06da7', 'oberteil-regenjacke-gelb--pink.webp']
  ],
  'oberteil-strickjacke-lavendel.webp': [
    ['Lavendel', '#ab9ad6', 'oberteil-strickjacke-lavendel.webp'],
    ['Rosa', '#dfa3bb', 'oberteil-strickjacke-lavendel--rosa.webp'],
    ['Himmelblau', '#9cc3e4', 'oberteil-strickjacke-lavendel--himmelblau.webp'],
    ['Mint', '#9fd8bd', 'oberteil-strickjacke-lavendel--mint.webp'],
    ['Koralle', '#eda894', 'oberteil-strickjacke-lavendel--koralle.webp']
  ],
  'unterteil-schlagjeans-blau.webp': [
    ['Dunkelblau', '#2d495f', 'unterteil-schlagjeans-blau.webp'],
    ['Hellblau', '#93b2d3', 'unterteil-schlagjeans-blau--hellblau.webp'],
    ['Schwarz', '#34353c', 'unterteil-schlagjeans-blau--schwarz.webp'],
    ['Weiß', '#e6e3de', 'unterteil-schlagjeans-blau--weiss.webp']
  ],
  'unterteil-cargohose-beige.webp': [
    ['Beige', '#c7ac75', 'unterteil-cargohose-beige.webp'],
    ['Braun', '#7f634d', 'unterteil-cargohose-beige--braun.webp'],
    ['Dunkelgrün', '#64725a', 'unterteil-cargohose-beige--dunkelgruen.webp'],
    ['Schwarz', '#434247', 'unterteil-cargohose-beige--schwarz.webp']
  ],
  'unterteil-satinrock-champagner.webp': [
    ['Champagner', '#dfc9aa', 'unterteil-satinrock-champagner.webp'],
    ['Smaragd', '#28755d', 'unterteil-satinrock-champagner--smaragd.webp'],
    ['Weinrot', '#963e55', 'unterteil-satinrock-champagner--weinrot.webp'],
    ['Nachtblau', '#46568d', 'unterteil-satinrock-champagner--nachtblau.webp'],
    ['Rosa', '#eeb1c2', 'unterteil-satinrock-champagner--rosa.webp']
  ],
  'unterteil-blumenrock-creme.webp': [
    ['Creme', '#ecdfcd', 'unterteil-blumenrock-creme.webp']
  ],
  'unterteil-jeansrock-blau.webp': [
    ['Jeansblau', '#507490', 'unterteil-jeansrock-blau.webp'],
    ['Schwarz', '#3a3b42', 'unterteil-jeansrock-blau--schwarz.webp'],
    ['Rosa', '#e5abbc', 'unterteil-jeansrock-blau--rosa.webp']
  ],
  'unterteil-glanzrock-gold.webp': [
    ['Gold', '#c8a558', 'unterteil-glanzrock-gold.webp'],
    ['Silber', '#b8bdc6', 'unterteil-glanzrock-gold--silber.webp'],
    ['Roségold', '#dea69a', 'unterteil-glanzrock-gold--rosegold.webp'],
    ['Violett', '#8358b5', 'unterteil-glanzrock-gold--violett.webp'],
    ['Türkis', '#45abb2', 'unterteil-glanzrock-gold--tuerkis.webp']
  ],
  'unterteil-karohose-braun.webp': [
    ['Braun', '#9c8367', 'unterteil-karohose-braun.webp'],
    ['Blau', '#6b7b93', 'unterteil-karohose-braun--blau.webp'],
    ['Weinrot', '#84565d', 'unterteil-karohose-braun--weinrot.webp']
  ],
  'unterteil-jogginghose-rosa.webp': [
    ['Rosa', '#ecbabc', 'unterteil-jogginghose-rosa.webp'],
    ['Blau', '#9aacc9', 'unterteil-jogginghose-rosa--blau.webp'],
    ['Violett', '#c3aad5', 'unterteil-jogginghose-rosa--violett.webp'],
    ['Türkis', '#9ac5c9', 'unterteil-jogginghose-rosa--tuerkis.webp']
  ],
  'unterteil-bundfaltenhose-senf.webp': [
    ['Senfgelb', '#d3a533', 'unterteil-bundfaltenhose-senf.webp'],
    ['Weinrot', '#893549', 'unterteil-bundfaltenhose-senf--weinrot.webp'],
    ['Petrol', '#377985', 'unterteil-bundfaltenhose-senf--petrol.webp'],
    ['Schwarz', '#3b3a40', 'unterteil-bundfaltenhose-senf--schwarz.webp'],
    ['Creme', '#e9deca', 'unterteil-bundfaltenhose-senf--creme.webp']
  ],
  'unterteil-sternenrock-blau.webp': [
    ['Nachtblau', '#1d2d49', 'unterteil-sternenrock-blau.webp'],
    ['Violett', '#633794', 'unterteil-sternenrock-blau--violett.webp'],
    ['Weinrot', '#7f213a', 'unterteil-sternenrock-blau--weinrot.webp'],
    ['Schwarz', '#2f2e35', 'unterteil-sternenrock-blau--schwarz.webp']
  ],
  'unterteil-reithose-beige.webp': [
    ['Beige', '#e0d0a9', 'unterteil-reithose-beige.webp'],
    ['Weiß', '#eceae4', 'unterteil-reithose-beige--weiss.webp'],
    ['Braun', '#7c5f4a', 'unterteil-reithose-beige--braun.webp'],
    ['Schwarz', '#3f3f44', 'unterteil-reithose-beige--schwarz.webp'],
    ['Marine', '#3b4873', 'unterteil-reithose-beige--marine.webp']
  ],
  'unterteil-blumenhose-blau.webp': [
    ['Marine', '#30405c', 'unterteil-blumenhose-blau.webp']
  ],
  'unterteil-bermuda-hellblau.webp': [
    ['Hellblau', '#81a6bd', 'unterteil-bermuda-hellblau.webp'],
    ['Dunkelblau', '#49628b', 'unterteil-bermuda-hellblau--dunkelblau.webp'],
    ['Beige', '#d2bc97', 'unterteil-bermuda-hellblau--beige.webp']
  ],
  'kleid-strick-weinrot.webp': [
    ['Weinrot', '#5e2429', 'kleid-strick-weinrot.webp'],
    ['Creme', '#e9decb', 'kleid-strick-weinrot--creme.webp'],
    ['Petrol', '#377985', 'kleid-strick-weinrot--petrol.webp'],
    ['Senfgelb', '#d7a94e', 'kleid-strick-weinrot--senfgelb.webp'],
    ['Schwarz', '#3c3a40', 'kleid-strick-weinrot--schwarz.webp']
  ],
  'kleid-charleston-schwarz.webp': [
    ['Schwarz', '#2c2b2b', 'kleid-charleston-schwarz.webp'],
    ['Weinrot', '#80273e', 'kleid-charleston-schwarz--weinrot.webp'],
    ['Nachtblau', '#314381', 'kleid-charleston-schwarz--nachtblau.webp'],
    ['Smaragd', '#236853', 'kleid-charleston-schwarz--smaragd.webp']
  ],
  'kleid-jumpsuit-blau.webp': [
    ['Blau', '#1f4d98', 'kleid-jumpsuit-blau.webp'],
    ['Weinrot', '#802239', 'kleid-jumpsuit-blau--weinrot.webp'],
    ['Smaragd', '#1a6b52', 'kleid-jumpsuit-blau--smaragd.webp'],
    ['Schwarz', '#313037', 'kleid-jumpsuit-blau--schwarz.webp'],
    ['Pink', '#dc5d95', 'kleid-jumpsuit-blau--pink.webp']
  ],
  'kleid-latzhose-blau.webp': [
    ['Jeansblau', '#456884', 'kleid-latzhose-blau.webp']
  ],
  'kleid-punkte-rot.webp': [
    ['Rot', '#be2b29', 'kleid-punkte-rot.webp'],
    ['Blau', '#3c6eb4', 'kleid-punkte-rot--blau.webp'],
    ['Pink', '#d1568b', 'kleid-punkte-rot--pink.webp'],
    ['Petrol', '#3594a1', 'kleid-punkte-rot--petrol.webp']
  ],
  'kleid-tracht-blau.webp': [
    ['Blau', '#7f668a', 'kleid-tracht-blau.webp']
  ],
  'schuhe-spangen-schwarz.webp': [
    ['Schwarz', '#393836', 'schuhe-spangen-schwarz.webp'],
    ['Rot', '#b32f3d', 'schuhe-spangen-schwarz--rot.webp'],
    ['Rosa', '#e39cb2', 'schuhe-spangen-schwarz--rosa.webp'],
    ['Blau', '#405d9c', 'schuhe-spangen-schwarz--blau.webp'],
    ['Weiß', '#e6e3e1', 'schuhe-spangen-schwarz--weiss.webp']
  ],
  'schuhe-gummistiefel-gelb.webp': [
    ['Gelb', '#efc830', 'schuhe-gummistiefel-gelb.webp'],
    ['Rot', '#d73438', 'schuhe-gummistiefel-gelb--rot.webp'],
    ['Blau', '#4585d7', 'schuhe-gummistiefel-gelb--blau.webp'],
    ['Pink', '#ef609f', 'schuhe-gummistiefel-gelb--pink.webp']
  ],
  'schuhe-schnuerstiefel-braun.webp': [
    ['Braun', '#7c4727', 'schuhe-schnuerstiefel-braun.webp'],
    ['Schwarz', '#38363b', 'schuhe-schnuerstiefel-braun--schwarz.webp'],
    ['Weinrot', '#7a2a41', 'schuhe-schnuerstiefel-braun--weinrot.webp'],
    ['Weiß', '#e9e5df', 'schuhe-schnuerstiefel-braun--weiss.webp']
  ],
  'schuhe-glitzer-gold.webp': [
    ['Gold', '#e0b04e', 'schuhe-glitzer-gold.webp'],
    ['Silber', '#c9ccd2', 'schuhe-glitzer-gold--silber.webp'],
    ['Rot', '#b8323f', 'schuhe-glitzer-gold--rot.webp'],
    ['Pink', '#e26a9c', 'schuhe-glitzer-gold--pink.webp'],
    ['Saphir', '#3158ad', 'schuhe-glitzer-gold--saphir.webp']
  ],
  'schuhe-slipper-weinrot.webp': [
    ['Weinrot', '#6a2b2f', 'schuhe-slipper-weinrot.webp'],
    ['Schwarz', '#333137', 'schuhe-slipper-weinrot--schwarz.webp'],
    ['Braun', '#785034', 'schuhe-slipper-weinrot--braun.webp'],
    ['Marine', '#31406e', 'schuhe-slipper-weinrot--marine.webp']
  ],
  'schuhe-leinen-blau.webp': [
    ['Blau', '#6381a9', 'schuhe-leinen-blau.webp'],
    ['Rot', '#a95d64', 'schuhe-leinen-blau--rot.webp'],
    ['Violett', '#8d70a9', 'schuhe-leinen-blau--violett.webp'],
    ['Pink', '#c1769c', 'schuhe-leinen-blau--pink.webp']
  ],
  'frisur-extralang-braun.webp': [
    ['Braun', '#513d32', 'frisur-extralang-braun.webp'],
    ['Schwarz', '#343135', 'frisur-extralang-braun--schwarz.webp'],
    ['Blond', '#cca87b', 'frisur-extralang-braun--blond.webp'],
    ['Kupfer', '#a9522b', 'frisur-extralang-braun--kupfer.webp'],
    ['Rosa', '#ee97b9', 'frisur-extralang-braun--rosa.webp'],
    ['Türkis', '#40adb4', 'frisur-extralang-braun--tuerkis.webp'],
    ['Violett', '#8454b4', 'frisur-extralang-braun--violett.webp']
  ],
  'frisur-dutt-braun.webp': [
    ['Braun', '#513828', 'frisur-dutt-braun.webp'],
    ['Schwarz', '#333034', 'frisur-dutt-braun--schwarz.webp'],
    ['Blond', '#cca87b', 'frisur-dutt-braun--blond.webp'],
    ['Kupfer', '#a9512a', 'frisur-dutt-braun--kupfer.webp'],
    ['Rosa', '#ee95b8', 'frisur-dutt-braun--rosa.webp'],
    ['Türkis', '#40adb4', 'frisur-dutt-braun--tuerkis.webp'],
    ['Violett', '#8354b4', 'frisur-dutt-braun--violett.webp']
  ],
  'frisur-halboffen-blond.webp': [
    ['Blond', '#c79e5e', 'frisur-halboffen-blond.webp'],
    ['Braun', '#6e5243', 'frisur-halboffen-blond--braun.webp'],
    ['Schwarz', '#423f43', 'frisur-halboffen-blond--schwarz.webp'],
    ['Kupfer', '#b05f3c', 'frisur-halboffen-blond--kupfer.webp'],
    ['Rosa', '#ef9fbf', 'frisur-halboffen-blond--rosa.webp'],
    ['Türkis', '#51b5bb', 'frisur-halboffen-blond--tuerkis.webp'],
    ['Violett', '#8d62ba', 'frisur-halboffen-blond--violett.webp']
  ],
  'kopf-cap-marine.webp': [
    ['Marine', '#273654', 'kopf-cap-marine.webp'],
    ['Rot', '#b3202e', 'kopf-cap-marine--rot.webp'],
    ['Rosa', '#ea93b2', 'kopf-cap-marine--rosa.webp'],
    ['Schwarz', '#2b2a30', 'kopf-cap-marine--schwarz.webp'],
    ['Weiß', '#ebe8e4', 'kopf-cap-marine--weiss.webp']
  ],
  'kopf-filzhut-beige.webp': [
    ['Beige', '#cda57b', 'kopf-filzhut-beige.webp'],
    ['Schwarz', '#2d2b31', 'kopf-filzhut-beige--schwarz.webp'],
    ['Weinrot', '#7a1f34', 'kopf-filzhut-beige--weinrot.webp'],
    ['Petrol', '#22636f', 'kopf-filzhut-beige--petrol.webp']
  ],
  'kopf-glockenhut-weinrot.webp': [
    ['Weinrot', '#652130', 'kopf-glockenhut-weinrot.webp'],
    ['Nachtblau', '#2b3b74', 'kopf-glockenhut-weinrot--nachtblau.webp'],
    ['Petrol', '#22707c', 'kopf-glockenhut-weinrot--petrol.webp'],
    ['Schwarz', '#2c2b31', 'kopf-glockenhut-weinrot--schwarz.webp'],
    ['Rosa', '#e6a0b4', 'kopf-glockenhut-weinrot--rosa.webp']
  ],
  'kopf-perlenreif-blau.webp': [
    ['Nachtblau', '#22346f', 'kopf-perlenreif-blau.webp'],
    ['Rot', '#a31d2e', 'kopf-perlenreif-blau--rot.webp'],
    ['Schwarz', '#2a2930', 'kopf-perlenreif-blau--schwarz.webp'],
    ['Rosa', '#e78fb0', 'kopf-perlenreif-blau--rosa.webp'],
    ['Smaragd', '#17664c', 'kopf-perlenreif-blau--smaragd.webp']
  ],
  'kopf-stirnband-weiss.webp': [
    ['Weiß', '#e8e5da', 'kopf-stirnband-weiss.webp'],
    ['Rosa', '#eba3ba', 'kopf-stirnband-weiss--rosa.webp'],
    ['Rot', '#b52a38', 'kopf-stirnband-weiss--rot.webp'],
    ['Petrol', '#25717d', 'kopf-stirnband-weiss--petrol.webp'],
    ['Senfgelb', '#d8a53e', 'kopf-stirnband-weiss--senfgelb.webp']
  ],
  'kopf-kopfhoerer-rosa.webp': [
    ['Rosa', '#ec97ab', 'kopf-kopfhoerer-rosa.webp'],
    ['Türkis', '#35a9ae', 'kopf-kopfhoerer-rosa--tuerkis.webp'],
    ['Violett', '#7a4bb4', 'kopf-kopfhoerer-rosa--violett.webp'],
    ['Schwarz', '#302f36', 'kopf-kopfhoerer-rosa--schwarz.webp']
  ],
  'acc-hornbrille-braun.webp': [
    ['Braun', '#6b4524', 'acc-hornbrille-braun.webp'],
    ['Schwarz', '#26252b', 'acc-hornbrille-braun--schwarz.webp'],
    ['Rot', '#a8202f', 'acc-hornbrille-braun--rot.webp'],
    ['Blau', '#2f57a4', 'acc-hornbrille-braun--blau.webp']
  ],
  'acc-skibrille-weiss.webp': [
    ['Weiß', '#f39b89', 'acc-skibrille-weiss.webp']
  ],
  'acc-eckbrille-rosa.webp': [
    ['Rosa', '#d9a0a4', 'acc-eckbrille-rosa.webp'],
    ['Blau', '#8fa2c1', 'acc-eckbrille-rosa--blau.webp'],
    ['Violett', '#b494c3', 'acc-eckbrille-rosa--violett.webp']
  ],
  'acc-medaillon-gold.webp': [
    ['Gold', '#e8ca55', 'acc-medaillon-gold.webp'],
    ['Silber', '#b9bec8', 'acc-medaillon-gold--silber.webp'],
    ['Roségold', '#dd9f90', 'acc-medaillon-gold--rosegold.webp']
  ],
  'acc-fliege-rot.webp': [
    ['Rot', '#b2241d', 'acc-fliege-rot.webp'],
    ['Schwarz', '#2b2a30', 'acc-fliege-rot--schwarz.webp'],
    ['Nachtblau', '#2b3f84', 'acc-fliege-rot--nachtblau.webp'],
    ['Rosa', '#ea92b2', 'acc-fliege-rot--rosa.webp'],
    ['Weiß', '#eeebe8', 'acc-fliege-rot--weiss.webp']
  ],
  'acc-herzkette-rot.webp': [
    ['Rot', '#b01c2a', 'acc-herzkette-rot.webp'],
    ['Pink', '#e4609a', 'acc-herzkette-rot--pink.webp'],
    ['Saphir', '#2856b4', 'acc-herzkette-rot--saphir.webp'],
    ['Violett', '#7238a6', 'acc-herzkette-rot--violett.webp']
  ],
  'acc-goldkragen.webp': [
    ['Türkis', '#2fa39c', 'acc-goldkragen.webp']
  ],
  'acc-herzohrringe-rot.webp': [
    ['Rot', '#c0202c', 'acc-herzohrringe-rot.webp'],
    ['Pink', '#e4609a', 'acc-herzohrringe-rot--pink.webp'],
    ['Saphir', '#2856b4', 'acc-herzohrringe-rot--saphir.webp'],
    ['Violett', '#7238a6', 'acc-herzohrringe-rot--violett.webp']
  ],
  'acc-federohrringe-blau.webp': [
    ['Blau', '#2456b8', 'acc-federohrringe-blau.webp'],
    ['Pink', '#e0609a', 'acc-federohrringe-blau--pink.webp'],
    ['Violett', '#7440a6', 'acc-federohrringe-blau--violett.webp'],
    ['Türkis', '#2ea3a8', 'acc-federohrringe-blau--tuerkis.webp']
  ],
  'acc-kristallohrringe.webp': [
    ['Silber', '#cfbec4', 'acc-kristallohrringe.webp']
  ],
  'acc-herztasche-rosa.webp': [
    ['Rosa', '#ee9db8', 'acc-herztasche-rosa.webp'],
    ['Rot', '#b8202f', 'acc-herztasche-rosa--rot.webp'],
    ['Violett', '#7a4bb4', 'acc-herztasche-rosa--violett.webp'],
    ['Weiß', '#eeebea', 'acc-herztasche-rosa--weiss.webp'],
    ['Schwarz', '#2d2b32', 'acc-herztasche-rosa--schwarz.webp']
  ],
  'acc-schirm-blau.webp': [
    ['Nachtblau', '#26365f', 'acc-schirm-blau.webp'],
    ['Rot', '#b3202e', 'acc-schirm-blau--rot.webp'],
    ['Gelb', '#edc03c', 'acc-schirm-blau--gelb.webp'],
    ['Pink', '#e0609a', 'acc-schirm-blau--pink.webp']
  ],
  'acc-korbtasche-beige.webp': [
    ['Beige', '#d7ad7f', 'acc-korbtasche-beige.webp']
  ],
  'acc-feenfluegel-bunt.webp': [
    ['Bunt', '#d7ced2', 'acc-feenfluegel-bunt.webp']
  ],
  'acc-sternenumhang-blau.webp': [
    ['Nachtblau', '#1a2436', 'acc-sternenumhang-blau.webp'],
    ['Weinrot', '#7c1c36', 'acc-sternenumhang-blau--weinrot.webp'],
    ['Violett', '#5b318f', 'acc-sternenumhang-blau--violett.webp'],
    ['Schwarz', '#2b2a32', 'acc-sternenumhang-blau--schwarz.webp']
  ],
  'kleid-sternennacht-blau.webp': [
    ['Nachtblau', '#223663', 'kleid-sternennacht-blau.webp'],
    ['Violett', '#613a94', 'kleid-sternennacht-blau--violett.webp'],
    ['Weinrot', '#82263f', 'kleid-sternennacht-blau--weinrot.webp'],
    ['Schwarz', '#34343b', 'kleid-sternennacht-blau--schwarz.webp']
  ],
  'kleid-kimono-rot.webp': [
    ['Rot', '#9e2f29', 'kleid-kimono-rot.webp'],
    ['Nachtblau', '#2a3e7e', 'kleid-kimono-rot--nachtblau.webp'],
    ['Violett', '#6c3f8d', 'kleid-kimono-rot--violett.webp'],
    ['Petrol', '#317985', 'kleid-kimono-rot--petrol.webp']
  ],
  'kleid-blumen-weiss.webp': [
    ['Weiß', '#e7e6da', 'kleid-blumen-weiss.webp']
  ],
  'kleid-meer-perlmutt.webp': [
    ['Flieder', '#b79ad0', 'kleid-meer-perlmutt.webp'],
    ['Türkis', '#6fc3c4', 'kleid-meer-perlmutt--tuerkis.webp'],
    ['Rosa', '#e3a5c0', 'kleid-meer-perlmutt--rosa.webp'],
    ['Blau', '#7f9fd6', 'kleid-meer-perlmutt--blau.webp']
  ],
  'oberteil-blazer-rosa.webp': [
    ['Rosa', '#edc6c1', 'oberteil-blazer-rosa.webp'],
    ['Nachtblau', '#636f99', 'oberteil-blazer-rosa--nachtblau.webp'],
    ['Weinrot', '#924455', 'oberteil-blazer-rosa--weinrot.webp'],
    ['Schwarz', '#4e4d52', 'oberteil-blazer-rosa--schwarz.webp'],
    ['Senfgelb', '#dfb869', 'oberteil-blazer-rosa--senfgelb.webp']
  ],
  'oberteil-ringelpulli-blau.webp': [
    ['Marine', '#2b3550', 'oberteil-ringelpulli-blau.webp'],
    ['Rot', '#a82f3c', 'oberteil-ringelpulli-blau--rot.webp'],
    ['Rosa', '#e39ab4', 'oberteil-ringelpulli-blau--rosa.webp'],
    ['Schwarz', '#27262d', 'oberteil-ringelpulli-blau--schwarz.webp', true]
  ],
  'oberteil-collegejacke-weinrot.webp': [
    ['Weinrot', '#6e272f', 'oberteil-collegejacke-weinrot.webp'],
    ['Nachtblau', '#2a396e', 'oberteil-collegejacke-weinrot--nachtblau.webp'],
    ['Violett', '#5e3f73', 'oberteil-collegejacke-weinrot--violett.webp'],
    ['Petrol', '#2e626e', 'oberteil-collegejacke-weinrot--petrol.webp']
  ]
};
