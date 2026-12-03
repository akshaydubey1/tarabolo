import React, { useState } from 'react';
import { Text } from 'react-native';
import { GLOSSARY } from '@tarabolo/engine';
import { TopBar } from '@/components/TopBar';
import { Body, Card, Pill, Row, Screen, Segmented } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { C } from '@/theme';

// Hindi and Hinglish versions of the glossary, in the same order as GLOSSARY.
const GLOSSARY_HI: [string, string][] = [
  ['लग्न / उदय राशि', 'जन्म के समय पूर्व दिशा में उदित हो रही राशि। इसी से भाव तय होते हैं और यह बताती है कि आप दुनिया से कैसे मिलते हैं।'],
  ['सायन राशि-चक्र', 'वसंत विषुव से गिनी जाने वाली राशियाँ। अधिकतर पश्चिमी ज्योतिषी इसी का उपयोग करते हैं।'],
  ['निरयण राशि-चक्र', 'स्थिर तारों के सापेक्ष गिनी जाने वाली राशियाँ। अभी यह सायन से लगभग 24° पीछे है।'],
  ['अयनांश', 'सायन और निरयण राशि-चक्र के बीच का अंतर। लाहिड़ी भारत का आधिकारिक मानक है।'],
  ['राशि', 'निरयण राशि-चक्र में आपकी चंद्र राशि। भारतीय दैनिक राशिफल इसी से पढ़ा जाता है।'],
  ['नक्षत्र', '13°20′ के 27 चंद्र भवनों में से एक। जन्म नक्षत्र वह है जहाँ जन्म के समय चंद्रमा था।'],
  ['पद', 'नक्षत्र का एक चौथाई भाग (3°20′)। नामकरण और नवांश में उपयोग होता है।'],
  ['विंशोत्तरी दशा', 'जन्म नक्षत्र से शुरू होने वाला 120 वर्ष का ग्रह-दशा चक्र। यह जीवन के अध्यायों का समय बताता है।'],
  ['मांगलिक / मंगल दोष', 'लग्न या चंद्र से कुछ भावों में मंगल। विवाह मिलान में देखा जाता है; इसके कई परिहार हैं।'],
  ['गुण मिलान', 'आठ कूटों (अष्टकूट) पर आधारित 36 अंकों का मिलान। 18 या अधिक परंपरागत रूप से स्वीकार्य है।'],
  ['पंचांग', 'दिन के पाँच अंग: तिथि, वार, नक्षत्र, योग और करण।'],
  ['तिथि', 'चंद्र दिवस: सूर्य से चंद्रमा के हर 12° आगे बढ़ने पर एक तिथि।'],
  ['राहु काल', 'लगभग 90 मिनट का दैनिक समय, जिसमें परंपरा से नए काम शुरू नहीं किए जाते।'],
  ['दृष्टि (Aspect)', 'दो ग्रहों के बीच का कोण (0°, 60°, 90°, 120°, 180°) जो उनके विषयों को जोड़ता है।'],
  ['गोचर', 'कोई ग्रह अभी कहाँ है, इसकी तुलना आपकी जन्म कुंडली से।'],
  ['वक्री', 'पृथ्वी से देखने पर पीछे चलता दिखने वाला ग्रह। उसके विषय भीतर की ओर मुड़ते और दोहराए जाते हैं।'],
  ['साढ़े साती', 'आपकी चंद्र राशि के आसपास की राशियों पर शनि का 7½ वर्ष का गोचर। परिपक्व होने का समय।'],
  ['सिनेस्ट्री', 'दो जन्म कुंडलियों की तुलना, उनके ग्रहों के बीच की दृष्टियों से।'],
];
const GLOSSARY_HL: [string, string][] = [
  ['Lagna / Rising', 'Janam ke time east mein uday ho rahi rashi. Isi se houses banti hain aur yeh batati hai aap duniya se kaise milte ho.'],
  ['Tropical zodiac', 'Spring equinox se gini jaane wali rashiyan. Zyadatar Western astrologers yahi use karte hain.'],
  ['Sidereal zodiac', 'Fixed stars ke hisaab se gini jaane wali rashiyan. Abhi yeh tropical se lagbhag 24° peeche hai.'],
  ['Ayanamsa', 'Tropical aur sidereal zodiac ke beech ka difference. Lahiri India ka official standard hai.'],
  ['Rashi', 'Sidereal zodiac mein aapki Moon sign. Indian daily rashifal isi se padha jaata hai.'],
  ['Nakshatra', '13°20′ ke 27 lunar mansions mein se ek. Janam nakshatra woh hai jahan janam ke time Chandra tha.'],
  ['Pada', 'Nakshatra ka ek chauthai hissa (3°20′). Naamkaran aur Navamsa mein use hota hai.'],
  ['Vimshottari Dasha', 'Janam nakshatra se shuru hone wala 120 saal ka planetary period cycle. Yeh life ke chapters ka timing batata hai.'],
  ['Manglik / Mangal dosh', 'Lagna ya Chandra se kuch houses mein Mangal. Shaadi matching mein dekha jaata hai; iske kai cancellations hain.'],
  ['Guna Milan', 'Aath kootas (Ashtakoota) par based 36 points ka match. 18+ traditionally acceptable hai.'],
  ['Panchang', 'Din ke paanch ang: Tithi, Vaar, Nakshatra, Yoga aur Karana.'],
  ['Tithi', 'Lunar day: Surya se Chandra ke har 12° aage badhne par ek tithi.'],
  ['Rahu Kaal', 'Roz ka lagbhag 90 minute ka time jismein traditionally naya kaam shuru nahi karte.'],
  ['Aspect', 'Do planets ke beech ka angle (0°, 60°, 90°, 120°, 180°) jo unke themes ko jodta hai.'],
  ['Gochar (Transit)', 'Koi planet abhi kahan hai, uski tulna aapki janam kundli se.'],
  ['Vakri (Retrograde)', 'Earth se dekhne par peeche chalta dikhne wala planet. Uske themes andar ki taraf mudte aur repeat hote hain.'],
  ['Sade Sati', 'Aapki Moon sign ke aaspaas ki rashiyon par Shani ka 7½ saal ka gochar. Mature hone ka time.'],
  ['Synastry', 'Do birth charts ki tulna, unke planets ke beech ke aspects se.'],
];

export default function Learn() {
  const { t, lang } = useT();
  const [filter, setFilter] = useState<'all' | 'Vedic' | 'Western'>('all');
  const items = GLOSSARY.map((g, i) => ({ ...g, i })).filter((g) => filter === 'all' || g.tradition === filter || g.tradition === 'Both');
  const label = (tr: string) => (tr === 'Vedic' ? t('vedic') : tr === 'Western' ? t('western') : t('both'));
  return (
    <Screen padBottom={60}>
      <TopBar title={t('learnTitle')} />
      <Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: t('all') }, { value: 'Vedic', label: t('vedic') }, { value: 'Western', label: t('western') }]} />
      <Body style={{ color: C.sub, marginVertical: 12 }}>{t('learnIntro')}</Body>
      {items.map((g) => {
        const [term, meaning] = lang === 'hi' ? GLOSSARY_HI[g.i] : lang === 'hinglish' ? GLOSSARY_HL[g.i] : [g.term, g.meaning];
        return (
          <Card key={g.term}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: C.gold, fontWeight: '700', fontSize: 16, flex: 1 }}>{term}</Text>
              <Pill text={label(g.tradition)} color={g.tradition === 'Vedic' ? C.gold : g.tradition === 'Western' ? C.violet : C.teal} />
            </Row>
            <Body style={{ marginTop: 6 }}>{meaning}</Body>
          </Card>
        );
      })}
    </Screen>
  );
}
