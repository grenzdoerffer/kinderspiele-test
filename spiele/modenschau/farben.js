// Farben je Teil: [Farbname, Ton für den Farbpunkt, Datei]. Der erste Eintrag ist das Original aus teile.js.
// Neue Farbe: Bild groß nach bilder/, klein nach bilder/klein/, dann hier EINEN Eintrag anfügen.
// Dateinamen und Farbnamen nie ändern.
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
    ['Schwarz', '#2a3030', 'acc-katzenbrille-schwarz.webp']
  ],
  'acc-fliegerbrille.webp': [
    ['Gold', '#c79a52', 'acc-fliegerbrille.webp']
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
  ]
};
