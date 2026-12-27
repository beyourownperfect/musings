import type { RhymeWord, VowelSound, WordKind, WordLang, WordTheme } from './schema.ts';

/**
 * Original additions, grouped so that every entry has partners to rhyme with.
 * One entry per line: word | sounds | meaning | devanagari
 * Sounds are the vowels by syllable, then the closing consonant (see sounds.ts).
 */
interface Group {
  kind: WordKind;
  lang: WordLang;
  themes: WordTheme[];
  rows: string;
}

const GROUPS: Group[] = [
  {
    kind: 'word', lang: 'urdu', themes: ['deep', 'street'],
    rows: `
adaalat | a.aa.a-t | court | अदालत
bagaawat | a.aa.a-t | rebellion | बग़ावत
sharaarat | a.aa.a-t | mischief | शरारत
zamaanat | a.aa.a-t | bail | ज़मानत
salaamat | a.aa.a-t | safe | सलामत
qayaamat | a.aa.a-t | doomsday | क़यामत
wakaalat | a.aa.a-t | pleading a case | वकालत
nazaakat | a.aa.a-t | delicacy | नज़ाकत
sharaafat | a.aa.a-t | decency | शराफ़त
amaanat | a.aa.a-t | something kept in trust | अमानत
mahaarat | a.aa.a-t | expertise | महारत
shikaayat | i.aa.a-t | complaint | शिकायत
hifaazat | i.aa.a-t | protection | हिफ़ाज़त
ijaazat | i.aa.a-t | permission | इजाज़त
imaarat | i.aa.a-t | building | इमारत
siyaasat | i.aa.a-t | politics | सियासत
ibaadat | i.aa.a-t | worship | इबादत
hiraasat | i.aa.a-t | custody | हिरासत
taaqat | aa.a-t | strength | ताक़त
aafat | aa.a-t | trouble | आफ़त
aadat | aa.a-t | habit | आदत
daawat | aa.a-t | feast | दावत
raahat | aa.a-t | relief | राहत
chaahat | aa.a-t | desire | चाहत
mehnat | e.a-t | hard work | मेहनत
izzat | i.a-t | respect | इज़्ज़त
himmat | i.a-t | courage | हिम्मत
kismat | i.a-t | luck | क़िस्मत
fitrat | i.a-t | nature | फ़ितरत
nafrat | a.a-t | hate | नफ़रत
barkat | a.a-t | blessing | बरकत
harkat | a.a-t | antic | हरकत
jannat | a.a-t | paradise | जन्नत
`,
  },
  {
    kind: 'word', lang: 'hi', themes: ['street', 'desi'],
    rows: `
gussa | u.aa | anger | ग़ुस्सा
mudda | u.aa | issue | मुद्दा
tukda | u.aa | piece | टुकड़ा
mukhda | u.aa | opening line of a song | मुखड़ा
rutba | u.aa | rank | रुतबा
kurta | u.aa | kurta | कुर्ता
jhumka | u.aa | earring | झुमका
funda | u.aa | formula | फ़ंडा
gunda | u.aa | thug | गुंडा
sapna | a.aa | dream | सपना
ladka | a.aa | boy | लड़का
tadka | a.aa | spiced tempering | तड़का
jhatka | a.aa | jolt | झटका
matka | a.aa | clay pot | मटका
chaska | a.aa | craving | चस्का
panga | a.aa | messing with someone | पंगा
chashma | a.aa | glasses | चश्मा
jalwa | a.aa | dazzle | जलवा
halwa | a.aa | halwa | हलवा
parda | a.aa | curtain | पर्दा
sasta | a.aa | cheap | सस्ता
basta | a.aa | school bag | बस्ता
chamcha | a.aa | suck-up | चमचा
dhandha | a.aa | hustle, business | धंधा
raasta | aa.aa | road | रास्ता
naata | aa.aa | bond | नाता
khaata | aa.aa | account | खाता
waada | aa.aa | promise | वादा
zyaada | aa.aa | too much | ज़्यादा
aadha | aa.aa | half | आधा
saaya | aa.aa | shadow | साया
taala | aa.aa | lock | ताला
raaja | aa.aa | king | राजा
baaja | aa.aa | band instrument | बाजा
taaza | aa.aa | fresh | ताज़ा
kissa | i.aa | tale | क़िस्सा
hissa | i.aa | share | हिस्सा
rishta | i.aa | relationship | रिश्ता
chinta | i.aa | worry | चिंता
fiza | i.aa | atmosphere | फ़िज़ा
dhokha | o.aa | betrayal | धोखा
tota | o.aa | parrot | तोता
sona | o.aa | gold | सोना
kona | o.aa | corner | कोना
jhola | o.aa | cloth bag | झोला
shola | o.aa | flame | शोला
thoda | o.aa | a little | थोड़ा
ghoda | o.aa | horse | घोड़ा
joda | o.aa | pair | जोड़ा
joota | oo.aa | shoe | जूता
jhootha | oo.aa | liar | झूठा
jhoola | oo.aa | swing | झूला
choolha | oo.aa | stove | चूल्हा
seedha | ee.aa | straight | सीधा
teekha | ee.aa | spicy | तीखा
seena | ee.aa | chest | सीना
paseena | a.ee.aa | sweat | पसीना
maheena | a.ee.aa | month | महीना
haseena | a.ee.aa | beauty | हसीना
nageena | a.ee.aa | gem | नगीना
kameena | a.ee.aa | rascal | कमीना
`,
  },
  {
    kind: 'word', lang: 'hi', themes: ['night', 'romance', 'deep'],
    rows: `
tamaasha | a.aa.aa | spectacle | तमाशा
nazaara | a.aa.aa | view | नज़ारा
sitaara | i.aa.aa | star | सितारा
kinaara | i.aa.aa | shore | किनारा
sahaara | a.aa.aa | support | सहारा
ishaara | i.aa.aa | hint | इशारा
gubbaara | u.aa.aa | balloon | ग़ुब्बारा
dobaara | o.aa.aa | once more | दोबारा
bechaara | e.aa.aa | poor thing | बेचारा
aawaara | aa.aa.aa | drifter | आवारा
khazaana | a.aa.aa | treasure | ख़ज़ाना
zamaana | a.aa.aa | the times | ज़माना
nishaana | i.aa.aa | target | निशाना
bahaana | a.aa.aa | excuse | बहाना
deewaana | ee.aa.aa | crazy lover | दीवाना
fasaana | a.aa.aa | legend | फ़साना
thikaana | i.aa.aa | hangout | ठिकाना
puraana | u.aa.aa | old | पुराना
anjaana | a.aa.aa | stranger | अनजाना
mastaana | a.aa.aa | carefree one | मस्ताना
jurmaana | u.aa.aa | penalty | जुर्माना
savere | a.e.e | in the morning | सवेरे
andhere | a.e.e | darkness | अंधेरे
lutere | u.e.e | looters | लुटेरे
basere | a.e.e | homes | बसेरे
ghanere | a.e.e | dense | घनेरे
sapere | a.e.e | snake charmers | सपेरे
`,
  },
  {
    kind: 'word', lang: 'hi', themes: ['street', 'flex', 'deep'],
    rows: `
yaari | aa.ee | friendship | यारी
gaadi | aa.ee | car | गाड़ी
shaadi | aa.ee | wedding | शादी
taiyaari | ai.aa.ee | preparation | तैयारी
sarkaari | a.aa.ee | government-issue | सरकारी
sawaari | a.aa.ee | ride | सवारी
bimaari | ee.aa.ee | illness | बीमारी
khilaadi | i.aa.ee | player | खिलाड़ी
shikaari | i.aa.ee | hunter | शिकारी
pichkaari | i.aa.ee | water gun | पिचकारी
barbaadi | a.aa.ee | ruin | बर्बादी
aazaadi | aa.aa.ee | freedom | आज़ादी
aabaadi | aa.aa.ee | population | आबादी
tabaahi | a.aa.ee | havoc | तबाही
gawaahi | a.aa.ee | testimony | गवाही
sipaahi | i.aa.ee | soldier | सिपाही
jawaani | a.aa.ee | youth | जवानी
nishaani | i.aa.ee | keepsake | निशानी
naadaani | aa.aa.ee | innocence | नादानी
shaitaani | ai.aa.ee | mischief | शैतानी
qurbaani | u.aa.ee | sacrifice | क़ुर्बानी
pareshaani | a.e.aa.ee | hassle | परेशानी
gulaami | u.aa.ee | slavery | ग़ुलामी
salaami | a.aa.ee | salute | सलामी
badnaami | a.aa.ee | bad name | बदनामी
naakaami | aa.aa.ee | failure | नाकामी
chaalbaazi | aa.aa.ee | trickery | चालबाज़ी
dhokhebaazi | o.e.aa.ee | cheating | धोखेबाज़ी
zimmedaari | i.e.aa.ee | responsibility | ज़िम्मेदारी
rishtedaari | i.e.aa.ee | family ties | रिश्तेदारी
hissedaari | i.e.aa.ee | partnership | हिस्सेदारी
thekedaari | e.e.aa.ee | contracting | ठेकेदारी
pehredaari | e.e.aa.ee | keeping guard | पहरेदारी
imaandaari | ee.aa.aa.ee | honesty | ईमानदारी
dukaandaari | u.aa.aa.ee | shopkeeping | दुकानदारी
vasooli | a.oo.ee | collecting dues | वसूली
mazdoori | a.oo.ee | labour | मज़दूरी
majboori | a.oo.ee | helplessness | मजबूरी
manzoori | a.oo.ee | approval | मंज़ूरी
zaroori | a.oo.ee | necessary | ज़रूरी
doori | oo.ee | distance | दूरी
noor | oo-r | radiance | नूर
mashhoor | a.oo-r | famous | मशहूर
dastoor | a.oo-r | custom | दस्तूर
mazdoor | a.oo-r | labourer | मज़दूर
zaroor | a.oo-r | definitely | ज़रूर
guroor | u.oo-r | arrogance | ग़ुरूर
huzoor | u.oo-r | your honour | हुज़ूर
kasoor | a.oo-r | fault | क़सूर
roti | o.ee | bread | रोटी
moti | o.ee | pearl | मोती
chhoti | o.ee | small | छोटी
jyoti | o.ee | flame | ज्योति
boli | o.ee | way of speaking | बोली
goli | o.ee | bullet | गोली
toli | o.ee | gang | टोली
jholi | o.ee | cloth pouch | झोली
`,
  },
  {
    kind: 'word', lang: 'hi', themes: ['deep', 'night', 'flex'],
    rows: `
parchhaaiyon | a.aa.i.o-n | shadows | परछाइयों
tanhaaiyon | a.aa.i.o-n | lonely moments | तन्हाइयों
ladaaiyon | a.aa.i.o-n | fights | लड़ाइयों
sachchaaiyon | a.aa.i.o-n | truths | सच्चाइयों
kalaaiyon | a.aa.i.o-n | wrists | कलाइयों
gehraaiyon | e.aa.i.o-n | depths | गहराइयों
shehnaaiyon | e.aa.i.o-n | wedding horns | शहनाइयों
buraaiyon | u.aa.i.o-n | evils | बुराइयों
oonchaaiyon | oo.aa.i.o-n | heights | ऊँचाइयों
kahaaniyon | a.aa.i.o-n | stories | कहानियों
jawaaniyon | a.aa.i.o-n | young days | जवानियों
nishaaniyon | i.aa.i.o-n | keepsakes | निशानियों
sipaahiyon | i.aa.i.o-n | soldiers | सिपाहियों
khilaadiyon | i.aa.i.o-n | players | खिलाड़ियों
majbooriyon | a.oo.i.o-n | compulsions | मजबूरियों
`,
  },
  {
    kind: 'word', lang: 'hi', themes: ['street', 'flex', 'desi'],
    rows: `
chakkar | a.a-r | dizzy loop | चक्कर
takkar | a.a-r | head-on clash | टक्कर
shakkar | a.a-r | sugar | शक्कर
lashkar | a.a-r | army | लश्कर
bandar | a.a-r | monkey | बंदर
andar | a.a-r | inside | अंदर
samandar | a.a.a-r | ocean | समंदर
bavandar | a.a.a-r | whirlwind | बवंडर
bhayankar | a.a.a-r | terrifying | भयंकर
sikandar | i.a.a-r | conqueror | सिकंदर
muqaddar | u.a.a-r | destiny | मुक़द्दर
jhoomar | oo.a-r | chandelier | झूमर
ghoomar | oo.a-r | Rajasthani dance | घूमर
kabootar | a.oo.a-r | pigeon | कबूतर
jaadugar | aa.oo.a-r | magician | जादूगर
`,
  },
  {
    kind: 'word', lang: 'en', themes: ['street', 'flex', 'night'],
    rows: `
number | a.a-r | digits | नंबर
cover | a.a-r | disguise | कवर
hunter | a.a-r | on the chase | हंटर
butter | a.a-r | smooth | बटर
summer | a.a-r | hot season | समर
humour | oo.a-r | comedy | ह्यूमर
rumour | oo.a-r | gossip | रूमर
shooter | oo.a-r | sharp shot | शूटर
scooter | oo.a-r | two-wheeler | स्कूटर
computer | a.oo.a-r | machine | कंप्यूटर
toxic | aw.i-k | poisonous | टॉक्सिक
logic | aw.i-k | reasoning | लॉजिक
topic | aw.i-k | subject | टॉपिक
comic | aw.i-k | funny book | कॉमिक
cosmic | aw.i-k | out of this world | कॉस्मिक
pocket | aw.i-t | money holder | पॉकेट
rocket | aw.i-t | take off | रॉकेट
profit | aw.i-t | gains | प्रॉफ़िट
classic | ae.i-k | timeless | क्लासिक
plastic | ae.i-k | fake | प्लास्टिक
magic | ae.i-k | jaadu | मैजिक
traffic | ae.i-k | jam on the road | ट्रैफ़िक
panic | ae.i-k | freak out | पैनिक
fantastic | ae.ae.i-k | superb | फ़ैंटास्टिक
packet | ae.i-t | small pack | पैकेट
jacket | ae.i-t | outerwear | जैकेट
racket | ae.i-t | scam or bat | रैकेट
habit | ae.i-t | routine | हैबिट
ticket | i.i-t | entry pass | टिकट
cricket | i.i-t | national obsession | क्रिकेट
wicket | i.i-t | bowled out | विकेट
limit | i.i-t | the edge | लिमिट
digit | i.i-t | number | डिजिट
credit | eh.i-t | due respect | क्रेडिट
edit | eh.i-t | fix the cut | एडिट
debit | eh.i-t | money out | डेबिट
station | e.a-n | next stop | स्टेशन
nation | e.a-n | country | नेशन
vacation | e.e.a-n | chhutti | वेकेशन
location | o.e.a-n | pin drop | लोकेशन
foundation | au.e.a-n | base | फ़ाउंडेशन
reputation | eh.u.e.a-n | your name | रेप्यूटेशन
situation | i.u.e.a-n | the scene | सिचुएशन
motivation | o.i.e.a-n | drive | मोटिवेशन
generation | eh.a.e.a-n | our age group | जेनरेशन
celebration | eh.a.e.a-n | party | सेलिब्रेशन
tension | eh.a-n | stress | टेंशन
pension | eh.a-n | retirement money | पेंशन
mention | eh.a-n | shout-out | मेंशन
attention | a.eh.a-n | all eyes here | अटेंशन
invention | i.eh.a-n | new idea | इन्वेंशन
action | ae.a-n | lights, camera | ऐक्शन
fraction | ae.a-n | small part | फ़्रैक्शन
reaction | i.ae.a-n | response | रिऐक्शन
attraction | a.ae.a-n | pull | अट्रैक्शन
satisfaction | ae.i.ae.a-n | sukoon | सैटिस्फ़ैक्शन
neck | eh-k | chain goes here | नेक
deck | eh-k | turntables | डेक
tech | eh-k | gadgets | टेक
high-tech | ai.eh-k | cutting edge | हाई-टेक
stop | aw-p | halt | स्टॉप
shop | aw-p | store | शॉप
pop | aw-p | chart music | पॉप
gym | i-m | workout place | जिम
slim | i-m | thin | स्लिम
trim | i-m | haircut | ट्रिम
swim | i-m | in the pool | स्विम
`,
  },
  {
    kind: 'echo', lang: 'slang', themes: ['street', 'desi', 'flex'],
    rows: `
fatafat | a.aa.a-t | right away | फटाफट
khatakhat | a.aa.a-t | rapid fire | खटाखट
satasat | a.aa.a-t | in quick strokes | सटासट
jhatajhat | a.aa.a-t | in a snap | झटाझट
dhadadhad | a.aa.a-rd | bang bang bang | धड़ाधड़
tadatad | a.aa.a-rd | crackling fast | तड़ातड़
labalab | a.aa.a-b | full to the brim | लबालब
gapagap | a.aa.a-p | gobbling it down | गपागप
chakachak | a.aa.a-k | spotless | चकाचक
khachakhach | a.aa.a-ch | jam-packed | खचाखच
danadan | a.aa.a-n | non-stop hits | दनादन
tanatan | a.aa.a-n | in top form | टनाटन
jhatpat | a.a-t | quickly | झटपट
khatpat | a.a-t | squabble | खटपट
natkhat | a.a-t | naughty | नटखट
gadbad | a.a-rd | something is off | गड़बड़
badbad | a.a-rd | muttering | बड़बड़
dhak-dhak | a.a-k | heart thumping | धक-धक
bak-bak | a.a-k | blabbering | बक-बक
jagmag | a.a-g | glittering | जगमग
dagmag | a.a-g | wobbling | डगमग
jhilmil | i.i-l | twinkling | झिलमिल
rimjhim | i.i-m | light rain | रिमझिम
baar baar | aa.aa-r | again and again | बार बार
taar taar | aa.aa-r | torn to shreds | तार तार
aar paar | aa.aa-r | right through | आर पार
saaf saaf | aa.aa-f | plain and clear | साफ़ साफ़
aas paas | aa.aa-s | nearby | आस पास
raat raat | aa.aa-t | night after night | रात रात
haath saath | aa.aa-t | hand in hand | हाथ साथ
door door | oo.oo-r | far and wide | दूर दूर
`,
  },
  {
    kind: 'verb', lang: 'hi', themes: ['street', 'desi', 'night'],
    rows: `
gaaun | aa.oo | shall I sing | गाऊँ
jaaun | aa.oo | shall I go | जाऊँ
laaun | aa.oo | shall I bring | लाऊँ
khaaun | aa.oo | shall I eat | खाऊँ
bataaun | a.aa.oo | shall I tell | बताऊँ
banaaun | a.aa.oo | shall I make | बनाऊँ
jagaaun | a.aa.oo | shall I wake | जगाऊँ
chalaaun | a.aa.oo | shall I drive | चलाऊँ
nachaaun | a.aa.oo | shall I make you dance | नचाऊँ
uthaaun | u.aa.oo | shall I lift | उठाऊँ
sunaaun | u.aa.oo | shall I sing it to you | सुनाऊँ
dikhaaun | i.aa.oo | shall I show | दिखाऊँ
milaaun | i.aa.oo | shall I mix | मिलाऊँ
sambhaalo | a.aa.o | handle it | संभालो
nikaalo | i.aa.o | take it out | निकालो
bulaa lo | u.aa.o | call them over | बुला लो
machaa lo | a.aa.o | make some noise | मचा लो
sajaa lo | a.aa.o | decorate it | सजा लो
manaa lo | a.aa.o | win them over | मना लो
uthaa lo | u.aa.o | pick it up | उठा लो
khulke | u.e | openly | खुलके
milke | i.e | together | मिलके
hilke | i.e | shaking it | हिलके
chalke | a.e | by walking | चलके
jalke | a.e | burning up | जलके
sambhalke | a.a.e | carefully | संभलके
badalke | a.a.e | after changing | बदलके
machalke | a.a.e | getting restless | मचलके
nikalke | i.a.e | after getting out | निकलके
pighalke | i.a.e | after melting | पिघलके
uchhalke | u.a.e | jumping up | उछलके
gaana | aa.aa | to sing, a song | गाना
jaana | aa.aa | to go | जाना
khaana | aa.aa | to eat, food | खाना
paana | aa.aa | to get | पाना
banaana | a.aa.aa | to make | बनाना
jagaana | a.aa.aa | to wake up | जगाना
hasaana | a.aa.aa | to make laugh | हँसाना
sunaana | u.aa.aa | to tell | सुनाना
uthaana | u.aa.aa | to lift | उठाना
aayega | aa.e.aa | will come | आएगा
jaayega | aa.e.aa | will go | जाएगा
gaayega | aa.e.aa | will sing | गाएगा
khaayega | aa.e.aa | will eat | खाएगा
laayega | aa.e.aa | will bring | लाएगा
banaayega | a.aa.e.aa | will make | बनाएगा
hasaayega | a.aa.e.aa | will make you laugh | हँसाएगा
jagaayega | a.aa.e.aa | will wake you | जगाएगा
machaayega | a.aa.e.aa | will stir it up | मचाएगा
nachaayega | a.aa.e.aa | will make you dance | नचाएगा
sunaayega | u.aa.e.aa | will tell | सुनाएगा
uthaayega | u.aa.e.aa | will lift | उठाएगा
bulaayega | u.aa.e.aa | will call you | बुलाएगा
ghumaayega | u.aa.e.aa | will show you around | घुमाएगा
rulaayega | u.aa.e.aa | will make you cry | रुलाएगा
dikhaayega | i.aa.e.aa | will show | दिखाएगा
milaayega | i.aa.e.aa | will mix | मिलाएगा
hilaayega | i.aa.e.aa | will shake it | हिलाएगा
sikhaayega | i.aa.e.aa | will teach | सिखाएगा
nibhaayega | i.aa.e.aa | will keep the promise | निभाएगा
`,
  },
  {
    kind: 'phrase', lang: 'slang', themes: ['street', 'flex', 'night', 'desi'],
    rows: `
yaari hai | aa.ee.ai | it is friendship | यारी है
baari hai | aa.ee.ai | it is my turn | बारी है
bhaari hai | aa.ee.ai | it is heavy | भारी है
jaari hai | aa.ee.ai | it goes on | जारी है
taiyaari hai | ai.aa.ee.ai | we are ready | तैयारी है
bimaari hai | ee.aa.ee.ai | it is a disease | बीमारी है
khilaadi hai | i.aa.ee.ai | they are a player | खिलाड़ी है
shikaari hai | i.aa.ee.ai | they are a hunter | शिकारी है
nishaani hai | i.aa.ee.ai | it is a keepsake | निशानी है
sipaahi hai | i.aa.ee.ai | they are a soldier | सिपाही है
sawaari hai | a.aa.ee.ai | the ride is here | सवारी है
tabaahi hai | a.aa.ee.ai | it is havoc | तबाही है
jawaani hai | a.aa.ee.ai | we are young | जवानी है
kahaani hai | a.aa.ee.ai | it is a story | कहानी है
barbaadi hai | a.aa.ee.ai | it is ruin | बर्बादी है
dil se yaari | i.e.aa.ee | friendship from the heart | दिल से यारी
phir se baari | i.e.aa.ee | my turn again | फिर से बारी
mil ke shaadi | i.e.aa.ee | everyone at the wedding | मिल के शादी
baat pe | aa.e | on that point | बात पे
raat ke | aa.e | of the night | रात के
haath mein | aa.e | in hand | हाथ में
saath mein | aa.e | along with | साथ में
barsaat mein | a.aa.e | in the rain | बरसात में
aukaat mein | au.aa.e | in your limits | औक़ात में
dil se | i.e | from the heart | दिल से
bill pe | i.e | on the bill | बिल पे
grill pe | i.e | on the grill | ग्रिल पे
skill se | i.e | with skill | स्किल से
beat pe | ee.e | on the beat | बीट पे
street pe | ee.e | on the street | स्ट्रीट पे
seat pe | ee.e | on the seat | सीट पे
jeet ke | ee.e | after winning | जीत के
phone pe | o.e | on the phone | फ़ोन पे
loan pe | o.e | on a loan | लोन पे
throne pe | o.e | on the throne | थ्रोन पे
zone mein | o.e | in the zone | ज़ोन में
kone mein | o.e.e | in the corner | कोने में
beat laaya | ee.aa.aa | brought the beat | बीट लाया
heat laaya | ee.aa.aa | brought the heat | हीट लाया
jeet laaya | ee.aa.aa | brought the win | जीत लाया
geet gaaya | ee.aa.aa | sang the song | गीत गाया
seat paaya | ee.aa.aa | got a seat | सीट पाया
late night | e.ai-t | after hours | लेट नाइट
brake light | e.ai-t | red glow | ब्रेक लाइट
stage light | e.ai-t | spotlight | स्टेज लाइट
straight fight | e.ai-t | one on one | स्ट्रेट फ़ाइट
great height | e.ai-t | way up | ग्रेट हाइट
rap track | ae.ae-k | our song | रैप ट्रैक
fat stack | ae.ae-k | thick cash | फ़ैट स्टैक
backpack | ae.ae-k | bag | बैकपैक
flashback | ae.ae-k | old memory | फ़्लैशबैक
snack pack | ae.ae-k | munchies | स्नैक पैक
mic check | ai.eh-k | testing, testing | माइक चेक
sound check | au.eh-k | before the show | साउंड चेक
paycheck | e.eh-k | salary | पेचेक
rain check | e.eh-k | some other day | रेन चेक
tape deck | e.eh-k | old player | टेप डेक
hot shot | aw.aw-t | big name | हॉट शॉट
top spot | aw.aw-t | number one | टॉप स्पॉट
top slot | aw.aw-t | prime time | टॉप स्लॉट
non-stop | aw.aw-p | no brakes | नॉन-स्टॉप
hip hop | i.aw-p | our culture | हिप हॉप
mic drop | ai.aw-p | done and out | माइक ड्रॉप
name drop | e.aw-p | famous friends | नेम ड्रॉप
laptop | ae.aw-p | computer | लैपटॉप
`,
  },
  {
    kind: 'name', lang: 'hi', themes: ['desi', 'flex', 'street'],
    rows: `
Gabbar | a.a-r | Sholay's villain | गब्बर
Sholay | o.e | the 1975 film | शोले
Golmaal | o.aa-l | the comedy film | गोलमाल
Lagaan | a.aa-n | the cricket film | लगान
Shaktimaan | a.i.aa-n | TV superhero | शक्तिमान
Birbal | ee.a-l | Akbar's witty minister | बीरबल
biryani | i.aa.ee | biryani | बिरयानी
samosa | a.o.aa | samosa | समोसा
dosa | o.aa | dosa | डोसा
pakoda | a.o.aa | pakoda | पकोड़ा
masala | a.aa.aa | spice | मसाला
rasmalai | a.a.ai | creamy sweet | रसमलाई
lassi | a.ee | lassi | लस्सी
tandoori | a.oo.ee | from the tandoor | तंदूरी
kachori | a.o.ee | kachori | कचौड़ी
paani puri | aa.ee.oo.ee | street snack | पानी पूरी
Mumbai | u.ai | Mumbai | मुंबई
Rajasthan | aa.a.aa-n | Rajasthan | राजस्थान
Hindustan | i.u.aa-n | Hindustan | हिंदुस्तान
Ladakh | a.aa-k | Ladakh | लद्दाख
`,
  },
  // Everyday English and Hindi words picked to rhyme with each other, so that every round can mix both.
  {
    kind: 'word', lang: 'en', themes: ['street', 'flex', 'night'],
    rows: `
party | aa.ee | jashn | पार्टी
army | aa.ee | fauj | आर्मी
Ferrari | a.aa.ee | fast red car | फ़रारी
safari | a.aa.ee | jungle trip | सफ़ारी
Bugatti | u.aa.ee | very fast car | बुगाटी
Maserati | a.e.aa.ee | Italian car | मसेराती
tsunami | u.aa.ee | giant wave | सुनामी
money | a.ee | paisa | मनी
honey | a.ee | shehad | हनी
funny | a.ee | mazedaar | फ़नी
sunny | a.ee | full of sun | सनी
lucky | a.ee | kismat waala | लकी
hungry | a.ee | bhookha | हंगरी
country | a.ee | desh | कंट्री
buddy | a.ee | yaar | बडी
monkey | a.ee | bandar | मंकी
study | a.ee | padhai | स्टडी
story | o.ee | kahaani | स्टोरी
glory | o.ee | shaan | ग्लोरी
trophy | o.ee | winner's cup | ट्रॉफ़ी
homie | o.ee | close friend | होमी
lonely | o.ee | akela | लोनली
only | o.ee | sirf | ओनली
slowly | o.ee | dheere se | स्लोली
city | i.ee | shehar | सिटी
busy | i.ee | no free time | बिज़ी
pretty | i.ee | sundar | प्रिटी
tricky | i.ee | not simple | ट्रिकी
risky | i.ee | khatre waala | रिस्की
silly | i.ee | bewakoof | सिली
movie | oo.ee | film | मूवी
beauty | oo.ee | khoobsoorti | ब्यूटी
duty | oo.ee | zimmedaari | ड्यूटी
juicy | oo.ee | full of ras | जूसी
rookie | u.ee | naya khilaadi | रुकी
cookie | u.ee | sweet biscuit | कुकी
crazy | e.ee | paagal | क्रेज़ी
lazy | e.ee | aalsi | लेज़ी
baby | e.ee | little one | बेबी
daily | e.ee | roz | डेली
shady | e.ee | not to be trusted | शेडी
safety | e.ee | suraksha | सेफ़्टी
history | i.a.ee | itihaas | हिस्ट्री
mystery | i.a.ee | raaz | मिस्ट्री
victory | i.a.ee | jeet | विक्टरी
misery | i.a.ee | dukh | मिज़री
company | a.a.ee | business, or friends | कंपनी
luxury | a.a.ee | aish | लग्ज़री
currency | a.a.ee | money | करेंसी
battery | ae.a.ee | runs out at 1% | बैटरी
factory | ae.a.ee | kaarkhaana | फ़ैक्टरी
gallery | ae.a.ee | photos live here | गैलरी
pizza | i.aa | extra cheese | पिज़्ज़ा
ninja | i.aa | silent fighter | निंजा
villa | i.aa | big house | विला
vanilla | a.i.aa | plain flavour | वनीला
Godzilla | aw.i.aa | giant lizard | गॉडज़िला
visa | ee.aa | permission to travel | वीज़ा
diva | ee.aa | star with attitude | दीवा
arena | a.ee.aa | where the show is | अरीना
hyena | ai.ee.aa | laughing animal | हाइना
soda | o.aa | fizzy drink | सोडा
sofa | o.aa | comfortable seat | सोफ़ा
yoga | o.aa | stretch and breathe | योगा
cola | o.aa | fizzy drink | कोला
quota | o.aa | share | कोटा
aroma | a.o.aa | khushboo | अरोमा
diploma | i.o.aa | certificate | डिप्लोमा
karma | a.aa | what goes around | कर्मा
drama | aa.aa | tamaasha | ड्रामा
lava | aa.aa | melted rock | लावा
pasta | aa.aa | Italian dinner | पास्ता
plaza | aa.aa | shopping place | प्लाज़ा
Prada | aa.aa | fashion label | प्राडा
banana | a.aa.aa | kela | बनाना
Havana | a.aa.aa | city in Cuba | हवाना
nirvana | i.aa.aa | total peace | निर्वाना
melodrama | eh.o.aa.aa | too many tears | मेलोड्रामा
panorama | ae.o.aa.aa | wide view | पैनोरमा
Yakuza | a.oo.aa | Japanese gang | याकूज़ा
tuna | oo.aa | a fish | ट्यूना
mega | e.aa | very big | मेगा
Omega | o.e.aa | the last one | ओमेगा
data | e.aa | runs out every night | डेटा
panda | ae.aa | black and white bear | पांडा
gangsta | ae.aa | street boss | गैंगस्टा
Santa | ae.aa | brings gifts | सैंटा
alpha | ae.aa | pack leader | अल्फ़ा
bravado | a.aa.o | big talk | ब्रवाडो
soprano | a.aa.o | highest voice | सोप्रानो
Picasso | i.aa.o | the painter | पिकासो
Ronaldo | o.aa.o | the footballer | रोनाल्डो
avocado | ae.o.aa.o | expensive toast | एवोकाडो
desperado | eh.a.aa.o | reckless outlaw | डेस्पराडो
bravo | aa.o | shabaash | ब्रावो
Sunday | a.e | chhutti | संडे
Monday | a.e | back to work | मंडे
runway | a.e | planes and models | रनवे
subway | a.e | underground train | सबवे
someday | a.e | kisi din | समडे
okay | o.e | theek hai | ओके
display | i.e | screen | डिस्प्ले
birthday | a.e | cake day | बर्थडे
Friday | ai.e | party night | फ़्राइडे
supply | a.ai | delivery | सप्लाई
July | u.ai | baarish month | जुलाई
Dubai | u.ai | city of towers | दुबई
`,
  },
  {
    kind: 'word', lang: 'en', themes: ['street', 'night', 'deep'],
    rows: `
heart | aa-rt | dil | हार्ट
start | aa-rt | shuru | स्टार्ट
smart | aa-rt | hoshiyaar | स्मार्ट
art | aa-rt | kala | आर्ट
chart | aa-rt | hit songs list | चार्ट
part | aa-rt | hissa | पार्ट
apart | a.aa-rt | alag | अपार्ट
restart | ee.aa-rt | phir se | रीस्टार्ट
sweetheart | ee.aa-rt | jaan | स्वीटहार्ट
dark | aa-rk | andhera | डार्क
spark | aa-rk | chingaari | स्पार्क
shark | aa-rk | hunter in the sea | शार्क
park | aa-rk | bagicha | पार्क
mark | aa-rk | nishaan | मार्क
remark | i.aa-rk | comment | रिमार्क
hard | aa-rD | mushkil | हार्ड
card | aa-rD | patta | कार्ड
guard | aa-rD | pehredaar | गार्ड
discard | i.aa-rD | phenk do | डिस्कार्ड
wild card | ai.aa-rD | surprise entry | वाइल्ड कार्ड
bodyguard | aw.ee.aa-rD | keeps you safe | बॉडीगार्ड
farm | aa-rm | khet | फ़ार्म
charm | aa-rm | jaadu | चार्म
alarm | a.aa-rm | snooze it | अलार्म
staff | aa-f | team at work | स्टाफ़
half | aa-f | aadha | हाफ़
laugh | aa-f | hansi | लाफ़
giraffe | i.aa-f | longest neck | जिराफ़
rockstar | aw.aa-r | on stage | रॉकस्टार
all-star | aw.aa-r | best of the best | ऑल-स्टार
cigar | i.aa-r | big smoke | सिगार
seminar | eh.i.aa-r | long talk | सेमिनार
Vietnam | i.eh.aa-m | country in Asia | वियतनाम
startup | aa.a-p | new company | स्टार्टअप
custom | a.a-m | made to order | कस्टम
random | ae.a-m | kuch bhi | रैंडम
problem | aw.a-m | mushkil | प्रॉब्लम
kingdom | i.a-m | raaj | किंगडम
system | i.a-m | speakers, or the setup | सिस्टम
button | a.a-n | press it | बटन
London | a.a-n | city in England | लंदन
cousin | a.a-n | family friend | कज़न
dozen | a.a-n | twelve | दर्जन
trouble | a.a-l | musibat | ट्रबल
double | a.a-l | dugna | डबल
struggle | a.a-l | sangharsh | स्ट्रगल
muscle | a.a-l | body strength | मसल
bubble | a.a-l | bulbula | बबल
couple | a.a-l | jodi | कपल
thunder | a.a-r | baadal ki garaj | थंडर
lover | a.a-r | aashiq | लवर
brother | a.a-r | bhai | ब्रदर
runner | a.a-r | fast on foot | रनर
winner | i.a-r | jeetne waala | विनर
killer | i.a-r | deadly good | किलर
dinner | i.a-r | raat ka khaana | डिनर
filter | i.a-r | hides the truth | फ़िल्टर
thriller | i.a-r | keeps you guessing | थ्रिलर
power | au.a-r | taaqat | पावर
shower | au.a-r | singing place | शावर
tower | au.a-r | tall building | टावर
flower | au.a-r | phool | फ़्लावर
skull | a-l | khopdi | स्कल
dull | a-l | not bright | डल
null | a-l | zero | नल
bus | a-s | full at 9 am | बस
plus | a-s | add | प्लस
cut | a-t | kaat | कट
shut | a-t | band | शट
luck | a-k | kismat | लक
truck | a-k | horn OK please | ट्रक
stuck | a-k | phansa hua | स्टक
club | a-b | dance floor | क्लब
thug | a-g | gunda | ठग
plug | a-g | the connection | प्लग
blood | a-d | khoon | ब्लड
mud | a-d | keechad | मड
flood | a-d | baadh | फ़्लड
crush | a-sh | secret liking | क्रश
rush | a-sh | jaldi | रश
touch | a-ch | chhoona | टच
clutch | a-ch | wins at the end | क्लच
`,
  },
  {
    kind: 'word', lang: 'en', themes: ['flex', 'street', 'romance'],
    rows: `
game | e-m | khel | गेम
fame | e-m | shohrat | फ़ेम
flame | e-m | aag | फ़्लेम
shame | e-m | sharam | शेम
name | e-m | naam | नेम
same | e-m | ek jaisa | सेम
claim | e-m | haq jataana | क्लेम
frame | e-m | border of a photo | फ़्रेम
train | e-n | rail gaadi | ट्रेन
brain | e-n | dimaag | ब्रेन
pain | e-n | dard | पेन
fake | e-k | nakli | फ़ेक
break | e-k | rest, or drum solo | ब्रेक
snake | e-k | saanp | स्नेक
cake | e-k | birthday sweet | केक
mistake | i.e-k | galti | मिस्टेक
gate | e-t | darwaaza | गेट
late | e-t | der se | लेट
hate | e-t | nafrat | हेट
fate | e-t | kismat | फ़ेट
update | a.e-t | new version | अपडेट
trade | e-d | sauda | ट्रेड
blade | e-d | sharp edge | ब्लेड
fade | e-d | slowly gone, or haircut | फ़ेड
grenade | i.e-d | small bomb | ग्रेनेड
fail | e-l | not passed | फ़ेल
sale | e-l | discount day | सेल
trail | e-l | path | ट्रेल
detail | i.e-l | small things | डिटेल
email | ee.e-l | sent from office | ईमेल
stage | e-j | manch | स्टेज
rage | e-j | gussa | रेज
page | e-j | panna | पेज
boat | o-t | naav | बोट
vote | o-t | choose one | वोट
note | o-t | paisa, or music | नोट
quote | o-t | famous line | कोट
joke | o-k | mazaak | जोक
broke | o-k | paisa khatam | ब्रोक
smoke | o-k | dhuaan | स्मोक
folk | o-k | lok geet | फ़ोक
code | o-d | secret, or software | कोड
road | o-d | raasta | रोड
load | o-d | bojh | लोड
mode | o-d | setting | मोड
soul | o-l | rooh | सोल
goal | o-l | maqsad | गोल
role | o-l | kirdaar | रोल
control | a.o-l | hold it | कंट्रोल
patrol | a.o-l | police on the round | पेट्रोल
rose | o-z | gulaab | रोज़
pose | o-z | for the camera | पोज़
nose | o-z | naak | नोज़
close | o-z | shut it | क्लोज़
those | o-z | woh sab | दोज़
phone | o-n | always at 5% | फ़ोन
zone | o-n | in it | ज़ोन
throne | o-n | gaddi | थ्रोन
clone | o-n | copy | क्लोन
stone | o-n | patthar | स्टोन
alone | a.o-n | akela | अलोन
cyclone | ai.o-n | toofaan | साइक्लोन
dream | ee-m | sapna | ड्रीम
team | ee-m | our people | टीम
theme | ee-m | the main idea | थीम
scheme | ee-m | plan | स्कीम
supreme | oo.ee-m | sabse upar | सुप्रीम
speed | ee-d | raftaar | स्पीड
lead | ee-d | sabse aage | लीड
greed | ee-d | laalach | ग्रीड
creed | ee-d | what you believe | क्रीड
deep | ee-p | gehra | डीप
sleep | ee-p | neend | स्लीप
cheap | ee-p | sasta | चीप
speak | ee-k | bolo | स्पीक
peak | ee-k | choti | पीक
freak | ee-k | wild one | फ़्रीक
unique | oo.ee-k | alag | यूनीक
technique | eh.ee-k | the method | टेक्नीक
antique | ae.ee-k | puraana aur keemti | एंटीक
routine | oo.ee-n | roz ka kaam | रूटीन
canteen | ae.ee-n | college ka adda | कैंटीन
magazine | ae.a.ee-n | glossy pages | मैगज़ीन
caffeine | ae.ee-n | coffee power | कैफ़ीन
mood | oo-d | how you feel | मूड
food | oo-d | khaana | फ़ूड
rude | oo-d | badtameez | रूड
attitude | ae.i.oo-d | tevar | एटीट्यूड
gratitude | ae.i.oo-d | shukriya | ग्रैटिट्यूड
shoot | oo-t | camera, or aim | शूट
cute | oo-t | pyaara | क्यूट
route | oo-t | raasta | रूट
salute | a.oo-t | salaami | सल्यूट
recruit | i.oo-t | new member | रिक्रूट
parachute | ae.a.oo-t | soft landing | पैराशूट
cool | oo-l | thanda | कूल
school | oo-l | bachpan ki jagah | स्कूल
rule | oo-l | usool | रूल
fool | oo-l | bewakoof | फ़ूल
loop | oo-p | plays again | लूप
group | oo-p | our gang | ग्रुप
scoop | oo-p | ice cream | स्कूप
look | u-k | dekho | लुक
book | u-k | kitaab | बुक
hook | u-k | the catchy part | हुक
Facebook | e.u-k | uncles live here | फ़ेसबुक
full | u-l | poora | फ़ुल
pull | u-l | kheencho | पुल
wonderful | a.a.u-l | kamaal ka | वंडरफ़ुल
ignore | i.o-r | seen, no reply | इग्नोर
before | i.o-r | pehle | बिफ़ोर
explore | eh.o-r | go and see | एक्सप्लोर
adore | a.o-r | love a lot | अडोर
down | au-n | neeche | डाउन
town | au-n | sheher | टाउन
crown | au-n | taaj | क्राउन
clown | au-n | joker | क्लाउन
shout | au-t | chillao | शाउट
doubt | au-t | shak | डाउट
about | a.au-t | ke baare mein | अबाउट
crowd | au-d | bheed | क्राउड
loud | au-d | full volume | लाउड
proud | au-d | garv | प्राउड
plan | ae-n | made, never followed | प्लैन
fan | ae-n | diwaana, or pankha | फ़ैन
van | ae-n | tour ride | वैन
man | ae-n | aadmi | मैन
bad | ae-d | bura | बैड
mad | ae-d | paagal | मैड
sad | ae-d | udaas | सैड
superman | oo.a.ae-n | flies in a cape | सुपरमैन
`,
  },
  {
    kind: 'word', lang: 'hi', themes: ['deep', 'night', 'street'],
    rows: `
ajeeb | a.ee-b | strange | अजीब
gareeb | a.ee-b | poor | ग़रीब
qareeb | a.ee-b | close | क़रीब
naseeb | a.ee-b | fate | नसीब
tarkeeb | a.ee-b | trick, method | तरकीब
theek | ee-k | fine | ठीक
cheekh | ee-k | scream | चीख़
seekh | ee-k | lesson | सीख
nazdeek | a.ee-k | near | नज़दीक
tareekh | aa.ee-k | date | तारीख़
baareek | aa.ee-k | fine, thin | बारीक
ummeed | u.ee-d | hope | उम्मीद
khareed | a.ee-d | buy | ख़रीद
phool | oo-l | flower | फूल
bhool | oo-l | mistake | भूल
dhool | oo-l | dust | धूल
qubool | u.oo-l | accepted | क़ुबूल
usool | u.oo-l | principle | उसूल
fizool | i.oo-l | pointless | फ़िज़ूल
saboot | a.oo-t | proof | सबूत
mazboot | a.oo-t | strong | मज़बूत
bhoot | oo-t | ghost | भूत
jhooth | oo-t | lie | झूठ
wajood | a.oo-d | existence | वजूद
baarood | aa.oo-d | gunpowder | बारूद
maujood | au.oo-d | present | मौजूद
dhoop | oo-p | sunshine | धूप
roop | oo-p | looks | रूप
khoob | oo-b | plenty | ख़ूब
mehboob | e.oo-b | beloved | महबूब
dukh | u-k | sorrow | दुख
sukh | u-k | happiness | सुख
rukh | u-k | direction | रुख़
bilkul | i.u-l | absolutely | बिल्कुल
bulbul | u.u-l | songbird | बुलबुल
maut | au-t | death | मौत
kaun | au-n | who | कौन
shauhar | au.a-r | husband | शौहर
jauhar | au.a-r | true skill | जौहर
chain | ae-n | peace of mind | चैन
nain | ae-n | eyes | नैन
bechain | e.ae-n | restless | बेचैन
qaid | ae-d | prison | क़ैद
`,
  },
  {
    kind: 'word', lang: 'hi', themes: ['desi', 'street', 'flex'],
    rows: `
khel | e-l | game | खेल
tel | e-l | oil | तेल
mel | e-l | match | मेल
dekh | e-k | look | देख
ek | e-k | one | एक
nek | e-k | good, kind | नेक
khet | e-t | field | खेत
pet | e-t | belly | पेट
ret | e-t | sand | रेत
bhed | e-d | secret | भेद
safed | a.e-d | white | सफ़ेद
prem | e-m | love | प्रेम
tez | e-z | fast | तेज़
bol | o-l | speak | बोल
dhol | o-l | big drum | ढोल
gol | o-l | round | गोल
jhol | o-l | something fishy | झोल
maahaul | aa.au-l | the vibe | माहौल
anmol | a.o-l | priceless | अनमोल
rok | o-k | stop | रोक
thok | o-k | hit it | ठोक
hosh | o-sh | senses | होश
josh | o-sh | energy | जोश
dosh | o-sh | fault | दोष
khamosh | aa.o-sh | silent | ख़ामोश
madhosh | a.o-sh | lost in it | मदहोश
behosh | e.o-sh | knocked out | बेहोश
den | e-n | gift | देन
roz | o-z | every day | रोज़
sab | a-b | everyone | सब
rab | a-b | God | रब
matlab | a.a-b | meaning | मतलब
ghazab | a.a-b | amazing | ग़ज़ब
shak | a-k | doubt | शक
haq | a-k | right | हक़
jhalak | a.a-k | glimpse | झलक
sadak | a.a-k | road | सड़क
chamak | a.a-k | shine | चमक
falak | a.a-k | sky | फ़लक
bas | a-s | enough | बस
sach | a-ch | truth | सच
hadd | a-d | limit | हद
madad | a.a-d | help | मदद
sarhad | a.a-d | border | सरहद
mitti | i.ee | soil | मिट्टी
Dilli | i.ee | Delhi | दिल्ली
bijli | i.ee | electricity | बिजली
khidki | i.ee | window | खिड़की
billi | i.ee | cat | बिल्ली
chitthi | i.ee | letter | चिट्ठी
kursi | u.ee | chair | कुर्सी
chhutti | u.ee | day off | छुट्टी
murgi | u.ee | hen | मुर्ग़ी
desi | e.ee | from home | देसी
beti | e.ee | daughter | बेटी
deri | e.ee | delay | देरी
jalebi | a.e.ee | orange spiral sweet | जलेबी
khoobi | oo.ee | good quality | ख़ूबी
roti | o.ee | bread | रोटी
choti | o.ee | peak | चोटी
mela | e.aa | fair | मेला
thela | e.aa | street cart | ठेला
akela | a.e.aa | alone | अकेला
savera | a.e.aa | morning | सवेरा
andhera | a.e.aa | darkness | अंधेरा
paisa | ae.aa | money | पैसा
kaisa | ae.aa | how | कैसा
aisa | ae.aa | like this | ऐसा
jaisa | ae.aa | like that | जैसा
jigar | i.a-r | liver, courage | जिगर
sikandar | i.a.a-r | the conqueror | सिकंदर
haveli | a.e.ee | mansion | हवेली
paheli | a.e.ee | riddle | पहेली
bandagi | a.a.ee | devotion | बंदगी
dillagi | i.a.ee | playful teasing | दिल्लगी
`,
  },
];

const BROAD: Record<string, VowelSound> = { aw: 'o', eh: 'e' };

function build(group: Group, groupIndex: number): RhymeWord[] {
  return group.rows
    .trim()
    .split('\n')
    .map((line, i) => {
      const [word = '', sounds = '', meaning, devanagari] = line.split('|').map((s) => s.trim());
      const [body = '', coda = ''] = sounds.split('-');
      const vowels = body.split('.');
      const last = vowels[vowels.length - 1] ?? 'a';
      return {
        id: `new-${groupIndex}-${i}-${word.toLowerCase().replace(/[^a-z]/g, '')}`,
        word,
        sounds,
        kind: group.kind,
        meaning,
        devanagari,
        syllables: vowels.length,
        lang: group.lang,
        rhymeKey: `${last}${coda}`.toUpperCase(),
        vowelSound: BROAD[last] ?? (last as VowelSound),
        rhymeTier: 'exact' as const,
        themes: group.themes,
        clean: word !== 'kameena',
      };
    });
}

export const NEW_WORDS: RhymeWord[] = GROUPS.flatMap(build);

/** Hindi and English words that sound alike but mean different things. */
export interface Soundalike {
  hindi: string;
  hindiMeaning: string;
  english: string;
}

export const SOUNDALIKES: Soundalike[] = [
  { hindi: 'kaun', hindiMeaning: 'who', english: 'con' },
  { hindi: 'bas', hindiMeaning: 'enough', english: 'bus' },
  { hindi: 'sun', hindiMeaning: 'listen', english: 'sun' },
  { hindi: 'mor', hindiMeaning: 'peacock', english: 'more' },
  { hindi: 'jag', hindiMeaning: 'the world', english: 'jug' },
  { hindi: 'cheez', hindiMeaning: 'thing', english: 'cheese' },
  { hindi: 'mil', hindiMeaning: 'meet', english: 'mill' },
  { hindi: 'bil', hindiMeaning: 'burrow', english: 'bill' },
  { hindi: 'dil', hindiMeaning: 'heart', english: 'deal' },
  { hindi: 'so', hindiMeaning: 'sleep', english: 'so' },
  { hindi: 'kam', hindiMeaning: 'less', english: 'come' },
  { hindi: 'ham', hindiMeaning: 'we', english: 'hum' },
];
