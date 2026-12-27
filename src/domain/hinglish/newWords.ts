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
