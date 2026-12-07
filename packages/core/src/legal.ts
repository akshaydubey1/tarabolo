// Sign-in clauses and legal documents. Bump LEGAL_VERSION whenever the text changes: users then accept again.
// Bracketed values in LEGAL_ENTITY are placeholders for the operator to fill in before launch, and the
// whole text should be reviewed by a lawyer for each country you launch in.
import type { Lang } from '@tarabolo/engine';

export const LEGAL_VERSION = '2026-12-03';
export const LEGAL_ENTITY = {
  company: '[Company legal name]',
  address: '[Registered address]',
  email: '[support email]',
  grievanceOfficer: '[Grievance Officer name, email]',
  jurisdiction: '[City], India',
};

type Tr = [string, string, string];
const L = (t: Tr, lang: Lang) => t[lang === 'en' ? 0 : lang === 'hi' ? 1 : 2];

export type ConsentId = 'agreement' | 'marketing';
export type LegalDocId = 'terms' | 'privacy' | 'refunds' | 'disclaimer';

export interface ConsentItem { id: ConsentId; required: boolean; text: Tr; docs?: LegalDocId[]; /** Plain one-line version shown next to the box; `text` stays one tap away. */ short?: Tr }
/** Two boxes only: one required agreement that covers everything the service needs, and one optional marketing opt-in
 *  (privacy law requires marketing consent to be separate and freely given). */
export const CONSENTS: ConsentItem[] = [
  { id: 'agreement', required: true, docs: ['terms', 'privacy', 'refunds', 'disclaimer'], short: [
    'I am 18 or older. I agree to the Terms and Privacy Policy, and let Tara Bolo keep my birth details safely to make my readings.',
    'मेरी आयु 18 वर्ष या अधिक है। मैं शर्तों और गोपनीयता नीति से सहमत हूँ, और तारा बोलो को मेरा राशिफल बनाने के लिए मेरा जन्म विवरण सुरक्षित रखने देता/देती हूँ।',
    'Meri age 18 ya zyada hai. Main Terms aur Privacy Policy se agree karta/karti hoon, aur Tara Bolo ko readings ke liye mere birth details safe rakhne deta/deti hoon.'], text: [
    'I am 18 or older and agree to the Terms of Service, Privacy Policy, Refund Policy and Disclaimer. I consent to Tara Bolo securely storing and processing my details (including birth date, time and place, and those of people I add with their permission) to provide charts, readings, AI answers, reports and backup across devices. I understand readings are guidance only, not medical, legal or financial advice; AI answers can contain mistakes; and payments, subscriptions and refunds follow the stated terms.',
    'मेरी आयु 18 वर्ष या अधिक है और मैं सेवा की शर्तों, गोपनीयता नीति, रिफ़ंड नीति और अस्वीकरण से सहमत हूँ। मैं तारा बोलो को कुंडली, राशिफल, AI उत्तर, रिपोर्ट और सभी डिवाइस पर बैकअप देने के लिए मेरे विवरण (जन्म तिथि, समय और स्थान सहित, और जिन लोगों को मैं उनकी अनुमति से जोड़ूँ उनके भी) सुरक्षित रूप से रखने और उपयोग करने की सहमति देता/देती हूँ। मैं समझता/समझती हूँ कि राशिफल केवल मार्गदर्शन हैं, चिकित्सा, कानूनी या वित्तीय सलाह नहीं; AI उत्तरों में गलती हो सकती है; और भुगतान, सदस्यता व रिफ़ंड बताई गई शर्तों के अनुसार होंगे।',
    'Meri age 18 saal ya zyada hai aur main Terms of Service, Privacy Policy, Refund Policy aur Disclaimer se agree karta/karti hoon. Main Tara Bolo ko charts, readings, AI jawab, reports aur saare devices par backup dene ke liye mere details (janam date, time aur jagah, aur jin logon ko main unki permission se add karun unke bhi) surakshit tarike se rakhne aur use karne ki consent deta/deti hoon. Main samajhta/samajhti hoon ki readings sirf guidance hain, medical, legal ya financial advice nahi; AI jawab mein galti ho sakti hai; aur payment, subscription aur refund bataye gaye terms ke hisaab se honge.'] },
  { id: 'marketing', required: false, text: [
    'Optional: send me offers and new-feature updates. You can turn this off any time in Settings.',
    'वैकल्पिक: मुझे ऑफ़र और नई सुविधाओं की जानकारी भेजें। इसे सेटिंग्स में कभी भी बंद कर सकते हैं।',
    'Optional: mujhe offers aur naye features ki updates bhejo. Ise Settings mein kabhi bhi band kar sakte ho.'] },
];
export const consentText = (c: ConsentItem, lang: Lang) => L(c.text, lang);
export const consentShort = (c: ConsentItem, lang: Lang) => L(c.short ?? c.text, lang);
export const REQUIRED_CONSENTS = CONSENTS.filter((c) => c.required).map((c) => c.id);

export interface ConsentRecord { version: string; acceptedAt: string; items: Partial<Record<ConsentId, boolean>> }
export function consentComplete(r: ConsentRecord | null | undefined): boolean {
  return !!r && r.version === LEGAL_VERSION && REQUIRED_CONSENTS.every((id) => r.items[id] === true);
}

// ---------- documents ----------
export interface LegalDoc { id: LegalDocId; title: Tr; summary: Tr; sections: { h: string; p: string[] }[] }
const E = LEGAL_ENTITY;
export const LEGAL_DOCS: Record<LegalDocId, LegalDoc> = {
  terms: {
    id: 'terms',
    title: ['Terms of Service', 'सेवा की शर्तें', 'Terms of Service'],
    summary: ['', 'सारांश: तारा बोलो 18+ उपयोगकर्ताओं के लिए है। राशिफल केवल मार्गदर्शन हैं, गारंटी नहीं। AI उत्तर AI द्वारा लिखे जाते हैं। सदस्यता रद्द करने तक नवीनीकृत होती है। आप कभी भी अपना खाता और डेटा हटा सकते हैं। विवाद की स्थिति में अंग्रेज़ी संस्करण मान्य होगा।',
      'Summary: Tara Bolo 18+ users ke liye hai. Readings sirf guidance hain, guarantee nahi. AI jawab AI likhta hai. Subscription cancel karne tak renew hoti hai. Aap kabhi bhi account aur data delete kar sakte ho. Vivaad mein English version maana jayega.'],
    sections: [
      { h: '1. Acceptance', p: [`These Terms are an agreement between you and ${E.company} ("Tara Bolo", "we"). By creating an account or using the app or website you accept these Terms, the Privacy Policy and the Refund Policy. If you do not agree, do not use Tara Bolo.`] },
      { h: '2. Eligibility', p: ['You must be at least 18 years old. You may add profiles for other people (for example a partner or child) only if you are allowed to share their birth details with us.'] },
      { h: '3. Your account', p: ['Sign in with a working email address or phone number that you control. Keep your device and codes private; you are responsible for activity on your account. Tell us at once if you think your account has been misused.'] },
      { h: '4. What Tara Bolo is', p: ['Tara Bolo calculates astrological charts, panchang, calendars and Vastu assessments from astronomical data and traditional rules, and offers readings, AI answers and consultations with independent astrologers.',
        'All readings, predictions, remedies and Vastu suggestions are for guidance, reflection and entertainment. They are not medical, legal, financial, investment or psychological advice and must not replace a qualified professional. We do not guarantee any outcome. Do not make health, legal or major financial decisions based only on Tara Bolo. Before structural building changes, consult a qualified architect or engineer.'] },
      { h: '5. AI features', p: ['"Ask AI" and the floor-plan reader use an AI model (Claude, provided by Anthropic) that receives the chart data, home details or image you choose to use. AI output can be wrong or incomplete. It is not a human astrologer and does not have access to anything beyond what the app sends it.'] },
      { h: '6. Consultations with astrologers', p: ['Astrologers listed in Experts are independent providers, not our employees. They set their own advice and are responsible for it. Be respectful; do not share passwords, payment details or government ID numbers in chats. We may review reported chats to keep the service safe.'] },
      { h: '7. Payments, subscriptions and wallet', p: ['Prices are shown before you pay and include or exclude taxes as stated at checkout. Subscriptions renew automatically at the end of each period until you cancel in the app, the App Store or Google Play at least 24 hours before renewal. Consultations are charged per minute from your wallet at the rate shown when you start; the first free minutes, if offered, apply once. Wallet balance is not a bank deposit, does not earn interest and cannot be transferred.'] },
      { h: '8. Refunds', p: ['Refunds are handled under the Refund Policy. Purchases made through the App Store or Google Play are refunded by those stores under their rules.'] },
      { h: '9. Acceptable use', p: ['Do not misuse the service: no harassment, hate, sexual content involving minors, fraud, scraping, reverse engineering, attempts to break security, or using Tara Bolo to profile people without their consent.'] },
      { h: '10. Content and intellectual property', p: ['The app, its design, text and calculations belong to us or our licensors. You keep rights to what you write and upload, and give us a limited licence to process it to provide the service. Reports you download are for your personal use.'] },
      { h: '11. Liability', p: ['To the extent the law allows, Tara Bolo is provided "as is", and our total liability for any claim is limited to the amount you paid us in the 12 months before the claim. Nothing in these Terms limits liability that cannot be limited by law, or your statutory consumer rights.'] },
      { h: '12. Suspension and deletion', p: ['You can delete your account and data at any time in Settings → Your data. We may suspend accounts that break these Terms or the law.'] },
      { h: '13. Changes', p: ['If we change these Terms we will show the new version in the app and ask you to accept it before you continue.'] },
      { h: '14. Law and disputes', p: [`These Terms are governed by the laws of India. Courts at ${E.jurisdiction} have jurisdiction, without affecting any mandatory consumer rights where you live. The English version prevails over translations.`] },
      { h: '15. Contact', p: [`${E.company}, ${E.address}. Email: ${E.email}. Grievance Officer: ${E.grievanceOfficer}.`] },
    ],
  },
  privacy: {
    id: 'privacy',
    title: ['Privacy Policy', 'गोपनीयता नीति', 'Privacy Policy'],
    summary: ['', 'सारांश: हम आपकी जन्म तिथि, समय और स्थान केवल कुंडली और राशिफल बनाने के लिए आपकी सहमति से उपयोग करते हैं। हम आपका डेटा बेचते नहीं हैं। AI उत्तर के लिए आवश्यक कुंडली डेटा AI प्रदाता को भेजा जाता है। आप कभी भी अपना डेटा देख, सुधार या हटा सकते हैं और सहमति वापस ले सकते हैं।',
      'Summary: hum aapki janam date, time aur jagah sirf kundli aur readings banane ke liye aapki consent se use karte hain. Hum aapka data bechte nahi. AI jawab ke liye zaroori chart data AI provider ko bheja jaata hai. Aap kabhi bhi apna data dekh, theek ya delete kar sakte ho aur consent wapas le sakte ho.'],
    sections: [
      { h: '1. Who we are', p: [`${E.company} is the data fiduciary / controller for Tara Bolo. Contact: ${E.email}. Grievance Officer: ${E.grievanceOfficer}.`] },
      { h: '2. What we collect', p: ['Account: email address or phone number, and sign-in records. Birth details: name, date, time and place of birth for you and anyone you add. Usage: questions you ask, chat history, saved Vastu plans and floor-plan images, calendars you pick, settings and language. Payments: amount, product and status (card and UPI details are handled by the payment provider, not stored by us). Optional details you choose to add in "About you" (gender, relationship status, work, areas you want guidance on, current city), used only to tailor readings. Device: app version, notification token if you turn notifications on, and basic diagnostics.'] },
      { h: '3. Why we use it', p: ['To compute charts, panchang, calendars, Vastu and reports; to answer your questions; to run consultations, payments and your wallet; to send notifications you switch on; to keep the service secure; and, only if you opt in, to send offers. We rely on your consent (which you can withdraw), on performing our contract with you, and on legal obligations.'] },
      { h: '4. AI processing', p: ['When you use Ask AI or the floor-plan reader, the relevant chart summary, your messages, home details or image are sent to our AI provider (Anthropic) to generate the answer, under its data-processing terms. Do not include passwords, ID numbers or health records in questions.'] },
      { h: '5. Sharing', p: ['We do not sell personal data. We share it only with: payment processors and app stores to take payments; astrologers you choose to consult (they see your messages and the birth details you share in that session); our AI provider as above; hosting and notification providers; and authorities when the law requires.'] },
      { h: '6. Other people\'s data', p: ['If you add a partner, child or friend, you confirm that you have their permission (or are their parent or guardian) to share their birth details for this purpose.'] },
      { h: '7. Storage, backup and retention', p: ['When you sign in, your profiles, settings, saved chats and home details are backed up to our servers so they survive a lost or new phone. Personal fields are encrypted at rest (AES-256-GCM), connections are encrypted in transit (TLS), and backups are kept for up to 30 days. Servers may be outside your country with appropriate safeguards. We keep data while your account is active and delete it within 30 days of account deletion, except records we must keep by law (such as invoices).'] },
      { h: '8. Your rights', p: ['You can access, correct, download (Settings → Your data → Download my data) or delete your data, withdraw consent, and nominate someone to exercise your rights. Use Settings → Your data, or write to the Grievance Officer. We reply within the time required by law. You may also complain to the Data Protection Board of India or your local data protection authority.'] },
      { h: '9. Children', p: ['Tara Bolo is for adults. Profiles of children may be added only by a parent or guardian.'] },
      { h: '10. Security', p: ['We use encryption in transit and at rest, one-time sign-in codes that expire in 10 minutes, hashed and expiring session tokens, rate limits against abuse, access controls and an audit trail of account and consent changes. On phones, your session key is kept in the device\'s secure keychain. No system is perfectly secure; tell us at once if you suspect a problem.'] },
      { h: '11. Changes', p: ['We will show changes in the app and ask for your consent again when the law requires.'] },
    ],
  },
  refunds: {
    id: 'refunds',
    title: ['Refund Policy', 'धनवापसी (रिफ़ंड) नीति', 'Refund Policy'],
    summary: ['', 'सारांश: तकनीकी खराबी से असफल परामर्श का पैसा वॉलेट में लौटता है। अप्रयुक्त वॉलेट राशि अनुरोध पर 30 दिन में लौटाई जा सकती है। ऐप स्टोर की खरीद पर स्टोर की नीति लागू होती है।',
      'Summary: technical problem se fail hui consultation ka paisa wallet mein wapas aata hai. Unused wallet balance request par 30 din mein lautaya ja sakta hai. App store purchases par store ki policy lagu hoti hai.'],
    sections: [
      { h: 'Consultations', p: ['If a consultation fails because of a technical problem on our side, or the astrologer does not respond within 2 minutes, the charge is returned to your wallet automatically. If you are unhappy with a session, contact us within 7 days; we review each request fairly.'] },
      { h: 'Wallet', p: ['Unused wallet balance added in the last 12 months can be refunded to the original payment method on request within 30 days of the request, minus any non-refundable payment fees shown at top-up.'] },
      { h: 'Subscriptions and reports', p: ['You can cancel a subscription at any time; it stays active until the end of the paid period. Purchases through the App Store or Google Play are refunded by the store under its rules. Personal reports that have already been generated are not refundable unless they are faulty.'] },
    ],
  },
  disclaimer: {
    id: 'disclaimer',
    title: ['Astrology and Vastu disclaimer', 'ज्योतिष और वास्तु अस्वीकरण', 'Astrology aur Vastu disclaimer'],
    summary: ['', 'ज्योतिष और वास्तु पारंपरिक ज्ञान हैं, विज्ञान से सिद्ध नहीं। सभी राशिफल और उपाय केवल मार्गदर्शन हैं। स्वास्थ्य, कानून, धन या निवेश के फ़ैसलों के लिए योग्य विशेषज्ञ से सलाह लें।',
      'Astrology aur Vastu traditional knowledge hain, science se proven nahi. Saari readings aur upay sirf guidance hain. Health, law, paisa ya investment ke faislon ke liye qualified expert se salah lo.'],
    sections: [
      { h: 'Guidance, not certainty', p: ['Astrology and Vastu are traditional systems and are not scientifically proven. Tara Bolo\'s calculations are precise astronomically, but interpretations are guidance for reflection, not predictions of fact.'] },
      { h: 'Not professional advice', p: ['Nothing in Tara Bolo is medical, mental-health, legal, financial or investment advice. If you are unwell or in crisis, contact a doctor or local emergency services. For building changes, consult a qualified architect or structural engineer.'] },
      { h: 'Remedies', p: ['Remedies are optional. We never require paid rituals, gemstones or donations, and we encourage free, simple practices first.'] },
    ],
  },
};
export const legalTitle = (id: LegalDocId, lang: Lang) => L(LEGAL_DOCS[id].title, lang);
export const legalSummary = (id: LegalDocId, lang: Lang) => L(LEGAL_DOCS[id].summary, lang);
