# Alle Bildteile der Wimmelbilder. Je Zeile: kennung | Höhe in Bildeinheiten | Art | Name im Spiel | Bildbeschreibung (englisch)
# Art: g = großes Teil, p = Person, t = Tier, f = Füllteil (darf mehrfach vorkommen), z = Ding (kommt genau einmal vor und kann gesucht werden)
# Ein * hinter der Art: darf auch auf "Leicht" gesucht werden (auffällig). Personen und Tiere mit Namen kommen ebenfalls nur einmal vor.
# Hinter der Beschreibung steht wahlweise @g: grüner statt rosa Grund beim Erzeugen (für Teile mit Rosa, Rot-Violett).
STIL = ("Children's picture book illustration, gouache painting with fine dark ink outlines, warm bright colors, friendly, detailed. "
        "Exactly one single subject, complete and centered with wide empty margin on all sides: %s. "
        "The background is one perfectly flat uniform solid %s color, no floor, no shadow, no text, no letters.")
MARKT = """
stand-obst|235|g||a wooden market stall with red and white striped awning, full of apples, oranges, pears and grapes, front view
stand-gemuese|235|g||a wooden market stall with plain green awning, full of carrots, cabbages, tomatoes and pumpkins, front view
stand-blumen|230|g||a wooden flower market stall with yellow striped awning, full of buckets with tulips, sunflowers and roses, front view
stand-kaese|230|g||a wooden cheese market stall with blue and white striped awning, wheels of cheese on the counter, front view
stand-brot|230|g||a wooden bakery market stall with orange awning, loaves of bread and pretzels on the counter, front view
stand-honig|225|g||a small wooden market stall with cream colored awning, jars of honey and candles on the counter, front view
stand-toepfe|230|g||a wooden pottery market stall with teal awning, blue jugs, bowls and plates on the shelves, front view
stand-fisch|225|g||a wooden fish market stall with dark blue awning, fish on ice on the counter, front view
stand-spiel|230|g||a wooden toy market stall with red and yellow striped awning, wooden toys and balls on the counter, front view
stand-stoff|230|g||a wooden textile market stall with white awning, colorful rolls of fabric and scarves hanging, front view
brunnen|250|g||a round stone fountain with a tall center column and splashing water, seen slightly from above
baum1|330|g||a big round leafy green tree with a brown trunk
baum2|300|g||a leafy tree with orange autumn leaves and a brown trunk
wagen|170|g||an old wooden hay cart with two big wheels loaded with hay bales, side view
karussell|330|g||a small old-fashioned merry-go-round with wooden horses and a striped round roof
p01|132|p||a woman with a blue headscarf and brown coat and a full wicker shopping basket, walking, full body
p02|136|p||an old man with a grey beard, brown jacket, flat cap and walking stick, full body
p03|100|p||a boy in a yellow t-shirt running, full body
p04|100|p||a girl with braids and a blue dress licking an ice cream, full body
p05|138|p||a chubby baker with a white hat and apron carrying a tray of bread rolls, full body
p06|136|p||a farmer in blue overalls and straw hat carrying a wooden crate of apples, full body
p07|134|p||a woman with curly black hair and an orange coat pushing a baby stroller, side view, full body
p08|138|p||a tall man with glasses and green sweater reading a newspaper, full body
p09|134|p||a woman with red hair and a green dress holding a bunch of sunflowers, full body
p10|98|p||a small boy in blue dungarees and yellow shirt eating an apple, full body
p11|136|p||a man with a dark beard and red checkered shirt carrying a big sack on his shoulder, full body
p12|130|p||an old lady with white hair bun, purple cardigan and handbag, full body@g
p13|138|p|Clown|a friendly clown with a red nose, colorful baggy trousers and juggling balls, full body@g
p14|136|p|Briefträger|a postman in a yellow and blue uniform with a big letter bag, full body
p15|140|p||a cook with a tall white chef hat holding a wooden spoon, full body
p16|136|p|Geigenspieler|a street musician playing the violin, brown coat, dark blue trousers, full body@g
p17|136|p|Malerin|a woman painter in a white smock standing at a wooden easel with palette, full body
p18|138|p|Schornsteinfeger|a chimney sweep in black clothes with top hat and round brush, full body
p19|136|p||a dark-skinned man in a white shirt and grey vest waving, full body
p20|134|p||a woman with a blond ponytail and a red jacket talking on the phone, full body
p21|96|p||a little girl with black hair, yellow raincoat and red boots, full body
p22|136|p||a man in a blue suit looking at his wristwatch, full body
p23|134|p||a woman in a blue sweater in a wheelchair with a colorful blanket and a shopping bag, side view, full body
p24|104|p||a boy with red hair pulling a wooden toy wagon, side view, full body
p25|138|p||a waiter in black vest and long white apron carrying a tray with glasses, full body
p26|134|p||a woman with a hijab in turquoise carrying two shopping bags, full body
p27|136|p||a man with a big belly, white shirt, green trousers, suspenders and a sausage in a bun, full body
p28|100|p||two children holding hands, one in blue one in orange, full body
p29|136|p||a gardener woman with green apron and a potted plant, full body
p30|136|p||a tourist man with beige sun hat, white shirt, beige shorts and a map in his hands, full body
p31|134|p||an old couple walking arm in arm, grey coats, full body
p32|140|p||a father in a green shirt carrying a small child in yellow clothes on his shoulders, full body
p33|134|p||a young woman with short brown hair and backpack, jeans and white shirt, full body
p34|128|p||a woman sweeping with a big broom, white blouse, brown skirt, full body
p35|136|p||a policeman in a dark blue uniform, friendly, full body
p36|102|p||a girl skipping with a jump rope, red dress, full body
p37|120|p||a cyclist woman riding a blue bicycle, side view, full body
p38|136|p||a man with an accordion, red vest, full body
p40|136|p||a fisherman in a yellow raincoat holding a big fish, full body
p41|134|p||an elderly woman with a green hat feeding from a paper bag, brown coat, full body
p42|138|p||a tall thin man with a black moustache, white striped apron and a knife sharpener belt, full body
p43|134|p||a pregnant woman in a light blue dress with an apple in her hand, full body
p44|98|p||a boy in a blue striped shirt kicking, green shorts, full body
p45|100|p||a girl with glasses and an orange sweater reading a book, full body
p46|136|p||a man in a brown leather jacket walking with a rolled newspaper, side view, full body
p47|134|p||a woman jogging in a teal tracksuit, side view, full body
p48|138|p||a man on a wooden ladder, blue overalls, full body
p49|134|p||an indian woman in a bright orange sari carrying a basket, full body
p50|136|p||a black woman with an afro hairstyle, yellow dress and shopping net with oranges, full body
p51|136|p||an asian man in a grey hoodie taking a photo with his phone, full body
p52|100|p||a boy with a balloon in blue, green pullover, full body
p53|100|p||a small girl with a teal dress hugging a grey rabbit, full body
p54|136|p||a man with long hair and a green jacket playing a wooden flute, full body
p55|134|p||a woman with a white apron holding a big round cheese, full body
p56|136|p||a strong man carrying two milk cans, brown trousers, beige shirt, full body
p57|134|p||a woman with grey short hair, blue coat and a long loaf of bread under her arm, full body
p58|138|p||two men shaking hands, one in a brown suit and one in a blue pullover, full body
p59|134|p||two women chatting, one in a green coat and one in a yellow cardigan, full body
p60|120|p||a man pushing a wooden wheelbarrow full of pumpkins, blue shirt, side view, full body
p61|134|p||a woman holding a sleeping baby in a sling, brown skirt, white blouse, full body
p62|136|p||an old farmer with a straw hat and green vest leaning on a hay fork, full body
p63|102|p||a boy on a skateboard, orange t-shirt and helmet, side view, full body
p64|96|p||a toddler in a blue overall with a small bucket, full body
p65|136|p||a sailor in white and blue clothes with a duffel bag, full body
p66|134|p||a teenage girl with headphones, dark green hoodie and black trousers, full body
p67|90|p||a man sitting on a wooden stool peeling potatoes, white shirt, brown trousers, full body
p68|90|p||a woman sitting on a wooden chair knitting, green dress, full body
p69|138|p||a tall man with a turban and a blue coat selling a carpet over his arm, full body
hund1|62|t||a brown dachshund dog wearing a blue knitted dog coat, standing, side view
hund2|80|t|Dalmatiner|a dalmatian dog sitting
hund3|66|t||a small white fluffy dog walking, side view
katze1|58|t||a grey tabby cat sitting
katze2|50|t|schwarze Katze|a black cat walking with raised tail, side view
huhn|50|t||a brown hen standing, side view
hahn|60|t|Hahn|a colorful rooster standing proudly, side view
gans|66|t|Gans|a white goose with an orange beak, side view, thick dark outline
ziege|84|t|Ziege|a white and brown goat with small horns, side view
esel|126|t|Esel|a grey donkey with two baskets on its back, side view@g
schwein|64|t|Schwein|a chubby pink pig, side view@g
taube|32|t||a grey pigeon standing, side view
spatz|24|t||a small brown sparrow standing, side view
kiste1|52|f||a wooden crate full of red apples
kiste2|52|f||a wooden crate full of cabbages and carrots
kiste3|50|f||an empty wooden crate
korb1|50|f||a wicker basket full of potatoes
korb2|52|f||a wicker basket with onions and garlic
fass|74|f||a wooden barrel with iron rings
milch|64|f||a grey metal milk can@g
sack|64|f||a brown burlap sack of flour tied with a rope
topf1|66|f||a terracotta pot with red geranium flowers
topf2|72|f||a terracotta pot with a small round green bush
kuerbis|38|f||a big orange pumpkin
melone|34|f||a green striped watermelon
bank|74|f||a green wooden park bench, front view
giesskanne|50|z*|Gießkanne|a blue metal watering can, side view
teddy|52|z*|Teddybär|a brown teddy bear toy sitting
schirm|64|z*|Regenschirm|an open red umbrella with white dots
trompete|40|z|Trompete|a golden brass trumpet, horizontal
fussball|34|z|Fußball|a black and white football@g
wecker|42|z|Wecker|a red round alarm clock with two bells
eule|46|z*|Eule|a small brown owl with big yellow eyes
schildkroete|36|z|Schildkröte|a green tortoise walking, side view
igel|32|z|Igel|a small brown hedgehog, side view@g
zwerg|56|z*|Gartenzwerg|a garden gnome with a red pointed hat and white beard
laterne|52|z|Laterne|an old black metal lantern with a red glass and black handle, not lit@g
schaukelpferd|62|z*|Schaukelpferd|a wooden rocking horse toy with blue saddle, side view
gitarre|66|z*|Gitarre|an acoustic wooden guitar, upright
kaktus|48|z|Kaktus|a round green cactus with a pink flower in a small yellow pot
kaefig|62|z*|Vogelkäfig|a golden bird cage with a small blue bird
teekanne|40|z|Teekanne|a round white teapot with blue flowers, side view, thick dark outline
krone|32|z|Krone|a golden royal crown with red jewels
zylinder|36|z|Zylinder|a black top hat with a red ribbon
stiefel|46|z|Gummistiefel|a pair of yellow rubber boots
rollschuh|40|z|Rollschuh|one light blue roller skate with red wheels, side view
globus|50|z*|Globus|a globe of the earth on a wooden stand
schluessel|34|z|Schlüssel|one big old golden key
lupe|38|z|Lupe|a magnifying glass with light blue glass and a red wooden handle@g
buch|32|z|Buch|a thick closed old blue book with golden corners
kamera|36|z|Kamera|an old brown leather photo camera, front view
nussknacker|58|z*|Nussknacker|a wooden nutcracker soldier figure in red uniform
frosch|32|z|Frosch|a bright green frog sitting
eichhorn|42|z|Eichhörnchen|a red squirrel holding a nut, side view
kreisel|34|z|Kreisel|a colorful striped spinning top toy
fernglas|34|z|Fernglas|black binoculars, front view
herz|40|z|Lebkuchenherz|a brown gingerbread heart with white icing and red ribbon
spiegel|44|z|Handspiegel|an ornate golden hand mirror
papagei|48|z*|Papagei|a red and blue parrot, side view
trommel|42|z|Trommel|a red toy drum with golden cords and two drumsticks
ente|34|z|Quietscheente|a yellow rubber duck toy, side view
roller|64|z*|Tretroller|a red kick scooter, side view
"""
WASSER = """
wrack|290|g||an old broken wooden sailing shipwreck lying tilted, with holes in the hull, side view
felsbogen|330|g||a big grey underwater rock arch covered with moss and small shells
burg|330|g||a ruined ancient stone temple with columns, overgrown with seaweed
uboot|190|g||a small round red submarine with a porthole and propeller, side view
wal|240|g||a big friendly blue whale, side view
krake|210|g||a big orange octopus with curled tentacles
koralle1|150|g||a big red branching coral
koralle2|140|g||a big pink fan coral@g
koralle3|120|g||a yellow brain coral cluster with small tubes
koralle4|140|g||a branching purple sea coral with thick tube shaped arms@g
fels1|150|g||a grey brown underwater rock with small starfish
fels2|120|g||a group of rounded mossy rocks
tang1|210|g||tall green kelp seaweed with long wavy leaves
tang2|170|g||a bushy brown green seaweed plant
taucher1|84|p||a scuba diver in a yellow and black wetsuit swimming horizontally with empty hands, side view
taucher2|130|p||a female scuba diver in a blue wetsuit waving, bubbles from the mouthpiece
taucher3|170|p|Helmtaucher|an old-fashioned deep sea diver with a round copper helmet and heavy boots, standing
nixe1|150|p||a mermaid grandmother with short silver hair, a white knitted sweater and a violet fish tail, sitting on a stone, knitting@g
nixe2|120|p||a mermaid with dark skin, black curly hair, a blue sleeved tunic and a turquoise fish tail, swimming, side view
nixe3|100|p||a mermaid child with blond hair, orange sleeved shirt and orange fish tail, swimming, side view
hai|130|t|Hai|a friendly grey shark, side view
delfin|130|t|Delfin|a blue grey dolphin, side view
schildi|100|t|Meeresschildkröte|a green sea turtle swimming, side view
rochen|100|t|Rochen|a blue spotted stingray seen from above at an angle
schwertfisch|80|t|Schwertfisch|a blue swordfish with a long pointed bill, side view
kugelfisch|66|t|Kugelfisch|a round yellow puffer fish with spikes
qualle1|96|t||a translucent light blue jellyfish with long tentacles
qualle2|96|t||an orange jellyfish with long tentacles
hummer|60|t|Hummer|a dark blue lobster seen from above at an angle
seehund|86|t|Seehund|a grey spotted seal swimming, side view
pinguin|66|t|Pinguin|a penguin swimming underwater, side view
fisch1|42|f||an orange fish with white stripes, side view
fisch2|46|f||a bright blue fish with white dots and an orange tail, side view
fisch3|50|f||a yellow flat tropical fish with black stripes, side view
fisch4|40|f||a red round fish with big eyes, side view
fisch5|32|f||a slim silver sardine fish, side view
fisch6|48|f||a green and turquoise parrot fish, side view
fisch7|46|f||a purple fish with golden fins, side view@g
fisch8|54|f||a brown spotted grouper fish, side view
fisch9|38|f||a teal fish with red dots, side view
seestern|40|f||an orange starfish
muschel|36|f||a cream colored scallop shell
schnecke|42|f||a big spiral sea snail shell, brown and white
krabbe|44|f||a red crab, front view
seeigel|38|f||a dark violet sea urchin with spikes@g
gras|60|f||a small tuft of green sea grass
truhe|70|z*|Schatztruhe|an open wooden treasure chest full of gold coins
anker|76|z*|Anker|an old rusty iron ship anchor
flaschenpost|42|z|Flaschenpost|a corked glass bottle with a rolled paper letter inside, horizontal
seepferd|56|z*|Seepferdchen|a yellow seahorse, side view
krone|34|z|Krone|a golden royal crown with red jewels
teekanne|42|z|Teekanne|a round white teapot with blue flowers, side view, thick dark outline
stiefel|46|z|Stiefel|one old brown leather boot, side view
schirm|60|z*|Regenschirm|an open red umbrella with white dots
wecker|42|z|Wecker|a red round alarm clock with two bells
brille|32|z|Brille|round eyeglasses with thick red frame, front view@g
perle|42|z|Perlmuschel|an open oyster shell with a big white pearl inside@g
kompass|38|z|Kompass|a round brass compass with a red needle, plain dial without any letters, front view
steuerrad|70|z*|Steuerrad|a wooden ship steering wheel, front view
dreizack|76|z*|Dreizack|a golden trident, upright
amphore|60|z*|Amphore|an ancient greek terracotta amphora with two handles
laterne|52|z|Laterne|an old black metal lantern with a red glass and black handle, not lit@g
schluessel|36|z|Schlüssel|one big old golden key
harfe|64|z*|Harfe|a golden harp
ente|36|z|Quietscheente|a yellow rubber duck toy, side view
glocke|46|z|Glocke|an old bronze ship bell
gabel|40|z|Gabel|a single big silver fork, upright
hut|40|z|Kapitänsmütze|a white and dark blue ship captain cap with a golden anchor@g
ring|32|z|Ring|a golden ring with a big blue gemstone
sanduhr|46|z|Sanduhr|a wooden hourglass with yellow sand
koffer|46|z|Koffer|an old brown leather suitcase with straps
eimer|42|z|Eimer|a small red toy bucket with a yellow shovel
rettungsring|52|z*|Rettungsring|a red and white life ring
dose|34|z|Dose|an empty opened tin can, silver@g
wuerfel|30|z|Würfel|a single white dice with black dots, thick dark outline
gluehbirne|38|z|Glühbirne|a clear glass light bulb, switched off@g
schallplatte|44|z|Schallplatte|a black vinyl record with a red label, front view
kamm|32|z|Kamm|a golden hair comb, horizontal
schreibmaschine|48|z*|Schreibmaschine|an old teal typewriter, front view
tasse|34|z|Tasse|a yellow coffee cup with a handle, side view
einsiedler|42|z|Einsiedlerkrebs|a small hermit crab in a striped spiral shell, side view
tintenfisch|50|z*|Kalmar|a small teal squid with big eyes
"""
HINTER = {
 'markt-haeuser': ["Children's picture book illustration, gouache painting with fine ink outlines, warm colors, sunny day. A long straight closed row of colorful small old half-timbered town houses with red tiled roofs, side by side, seen exactly from the front like an architectural elevation, light blue sky with small clouds above the roofs, a narrow light beige cobblestone strip along the very bottom edge. No people, no cars, no trees, no text, no shop signs.", 2048, 576],
 'markt': ["Children's picture book illustration, gouache painting with fine ink outlines, warm colors, sunny day. Bird's eye view from a high tower onto a huge completely empty old town square paved with light beige cobblestones. Only in the top quarter of the picture, far away, a long straight closed row of small colorful half-timbered houses with red roofs and a little blue sky. The empty plain pavement fills everything else, the lower three quarters down to the bottom edge. No people, no stalls, no objects, no text.", 2048, 1360],
 'wasser': ["Children's picture book illustration, gouache painting, underwater scene, side view. Deep turquoise blue water with soft painted light rays from above, no water surface visible, dark blue silhouettes of distant rocks and seaweed forests left and right, an empty light yellow sandy sea floor with gentle dunes fills the lower quarter. Completely empty, no fish, no plants, no objects, no text.", 2048, 1360],
}
def lies(text):
    r = []
    for z in text.strip().splitlines():
        k, h, a, n, b = z.split('|')
        gruen = b.endswith('@g')
        r.append(dict(id=k, h=int(h), art=a[0], leicht='*' in a, name=n, text=b[:-2] if gruen else b, grund='bright green' if gruen else 'bright magenta pink'))
    return r
SZENEN = {'markt': lies(MARKT), 'wasser': lies(WASSER)}
# Weitere Szenen aus wimmelbild-szenen-teile.txt. "von" nennt die Szene, in deren Ordner das Rohbild liegt.
import pathlib as _p
_s = None
for _z in (_p.Path(__file__).resolve().parent / 'wimmelbild-szenen-teile.txt').read_text(encoding='utf8').splitlines():
    if not _z.strip() or _z[0] == '#': continue
    if _z[0] == '[': _s = _z[1:-1]; SZENEN[_s] = []; continue
    if _z[0] == '=':
        _q, *_ids = _z[1:].split(); _d = {t['id']: t for t in SZENEN[_q]}; _da = {t['id'] for t in SZENEN[_s]}
        _ids = [j for i in _ids for j in (sorted(t for t in _d if t[0] == 'p' and t[1:].isdigit()) if i == 'p*' else [i])]   # p* = alle Leute
        SZENEN[_s] += [dict(_d[i], von=_d[i].get('von', _q)) for i in _ids if i in _d and i not in _da]
        for i in _ids:
            if i not in _d: print('Hinweis: %s gibt es in %s nicht (Szene %s)' % (i, _q, _s))
    else: SZENEN[_s] += lies(_z)
_A = "Children's picture book illustration, gouache painting with fine ink outlines, warm colors. "
_O = " No people, no animals, no text, no letters."
_B = " The flat ground fills the entire picture edge to edge, seen from high above, even light, no objects, no horizon, no people, no text."
for _n, _oben, _boden in [
    ('hafen', "A wide harbor basin with calm blue water, far away a row of small colorful harbor houses and a few sailing boats, light blue sky with clouds. A long straight grey stone quay edge runs along the very bottom edge of the picture.", "Plain empty harbor quay pavement of large light grey beige stone slabs."),
    ('garten', "A long straight green garden hedge and a white wooden picket fence seen exactly from the front, behind it trees, a cottage roof and light blue sky. A narrow strip of green lawn along the very bottom edge.", "Plain empty freshly mown light green lawn seen from far above, very fine short smooth grass texture like a golf course, soft watercolor, no flowers, no long blades, no leaves."),
    ('weihnachten', "A long straight closed row of small old half-timbered town houses with snow covered roofs and warm glowing windows, winter evening, blue sky with stars, seen exactly from the front. A narrow strip of white snow along the very bottom edge.", "Plain empty trampled snow ground, white and light blue, a few soft footprints."),
    ('haushalt', "A long interior wall of a cozy house seen exactly from the front, yellow wallpaper with small flowers, two windows with curtains, framed landscape paintings, a wooden skirting board along the very bottom edge.", "Plain empty light brown wooden plank floor, horizontal boards."),
    ('tiere', "A wide savanna landscape with distant blue mountains, a green jungle edge and light sky with soft clouds. A straight strip of yellow green grass along the very bottom edge.", "Plain empty yellow green meadow ground with short grass and a few patches of earth."),
    ('burg', "A long medieval castle wall of beige stone with battlements, round towers with red roofs and colorful flags, seen exactly from the front, behind it green hills and a light blue sky with clouds. A narrow strip of light sandy ground along the very bottom edge.", "Plain empty light sandy beige courtyard ground with very fine smooth texture and a few soft patches."),
    ('weltraum', "A starry deep blue night sky with a big ringed orange planet, a small blue planet and a few comets, below it low rolling lilac moon hills with small craters. A strip of flat light lilac grey moon ground along the very bottom edge.", "Plain empty flat light lilac grey moon ground, very fine smooth dusty texture, very few tiny shallow craters."),
    ('strand', "The blue turquoise sea with gentle waves up to a straight horizon, a small island and a white sailing boat far away, light blue summer sky. White foam of the waves and a strip of light yellow sand along the very bottom edge.", "Plain empty light yellow beach sand with soft small ripples."),
]:
    HINTER[_n] = [_A + _boden + _B, 2048, 1152]; HINTER[_n + '-oben'] = [_A + _oben + _O, 2048, 576]
HINTER['haushalt-oben2'] = [_A + "A long interior wall of a cozy bedroom seen exactly from the front, light blue wallpaper with small stars, one window with white curtains, framed pictures of flowers, a white skirting board along the very bottom edge." + _O, 2048, 576]
HINTER['haushalt-oben3'] = [_A + "A long interior wall of a cozy kitchen and bathroom seen exactly from the front, white and mint green wall tiles below, light green paint above, a small window with checkered curtains, a shelf with a few jars, a wooden skirting board along the very bottom edge." + _O, 2048, 576]
