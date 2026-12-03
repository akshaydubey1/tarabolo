# Tara Bolo — store listing and privacy answers

Use these for App Store Connect and Google Play Console. Replace bracketed placeholders.

## Names and short text

| Field | Text | Limit |
|---|---|---|
| App name (iOS) | Tara Bolo: Kundli & Astrology | 30 |
| Subtitle (iOS) | Kundli, Vastu, Daily Guidance | 30 |
| App name (Play) | Tara Bolo – Kundli, Vastu & Astrology | 30 recommended, 50 max |
| Short description (Play) | Sitaron Ki Suno, Apni Raah Chuno. Kundli, guidance, Vastu & matchmaking. | 80 |
| Keywords (iOS) | kundli,jyotish,vedic,horoscope,rashifal,panchang,vastu,matchmaking,guna milan,hindi,dasha,nakshatra | 100 |
| Category | Lifestyle (secondary: Reference) | |
| Age rating | 18+ (matches the Terms; consultations and payments are adult services) | |

## Description (English)

Sitaron Ki Suno, Apni Raah Chuno.

Tara Bolo brings Vedic (Jyotish) and Western astrology together in one calm, honest app, calculated precisely from your birth date, time and place.

- **Your Kundli.** Lagna and Navamsa charts in North or South Indian style. Planets, nakshatra, Vimshottari dasha and a short note that explains your chart in plain words.
- **Your roadmap, as a letter.** What lies ahead, what to do now and how to proceed, with real dates from your dasha and transits, written warmly in your language.
- **Ask anything.** An AI astrologer that reads your actual chart. It starts with key points in simple words, then explains like a jyotishi would.
- **Matchmaking.** Guna Milan (36 points), Manglik check and Western synastry side by side, with what is strong, what to keep in mind and what can help.
- **Vastu for your home.** Type room directions, draw your plan or upload a floor plan. You get a score, each dosh and remedies that need no demolition.
- **Panchang and world calendars.** Tithi, nakshatra, Rahu Kaal and muhurat. Today's date and festivals in 18 calendars (Hindu, Tamil, Bengali, Islamic, Hebrew, Chinese and more), with a daily reminder.
- **Beautiful PDFs.** Download your Kundli, match report or Vastu report.
- **Your language.** English, हिंदी and Hinglish, plus 24 more languages, including Bengali, Marathi, Tamil, Telugu, Gujarati, Spanish, Thai and Swahili.

Private by design: your details are encrypted, never sold, and you can download or delete everything at any time.

Astrology and Vastu are traditional guidance for reflection, not medical, legal or financial advice.

## Description (Hindi)

सितारों की सुनो, अपनी राह चुनो।

तारा बोलो वैदिक ज्योतिष और पश्चिमी ज्योतिष को एक शांत, ईमानदार ऐप में लाता है। आपकी जन्म तिथि, समय और स्थान से सटीक गणना की जाती है।

- **आपकी कुंडली:** उत्तर या दक्षिण भारतीय शैली में लग्न और नवांश कुंडली। ग्रह, नक्षत्र, विंशोत्तरी दशा और आसान भाषा में छोटा नोट।
- **पत्र के रूप में मार्गदर्शन:** आगे क्या है, अभी क्या करें, आगे कैसे बढ़ें। दशा और गोचर की असली तारीखों के साथ।
- **कुछ भी पूछें:** AI ज्योतिषी जो आपकी असली कुंडली पढ़ता है। पहले मुख्य बातें, फिर विस्तार।
- **कुंडली मिलान:** 36 गुण, मांगलिक जाँच, क्या मज़बूत है, किन बातों का ध्यान रखें और क्या मदद कर सकता है।
- **वास्तु:** कमरों की दिशा लिखें, नक्शा बनाएँ या अपलोड करें। स्कोर, दोष और बिना तोड़-फोड़ वाले उपाय।
- **पंचांग और कैलेंडर:** तिथि, नक्षत्र, राहु काल, मुहूर्त। 18 कैलेंडरों में आज की तिथि और त्योहार।
- **PDF:** कुंडली, मिलान और वास्तु रिपोर्ट डाउनलोड करें।

आपकी जानकारी एन्क्रिप्टेड रहती है, कभी बेची नहीं जाती, और आप कभी भी सब कुछ डाउनलोड या हटा सकते हैं।

## Screenshots to capture

6.7" iPhone and Android phone (1080×2400); add iPad if you keep tablet support.
1. Today screen with the roadmap letter
2. Kundli chart
3. Ask AI answer with Key points
4. Match report side by side
5. Vastu plan and score
6. World calendars
7. Language switch (Hindi)

Use a sample profile, never a real person's data.

## Apple App Privacy (nutrition label)

- **Tracking:** No (no ads SDKs, no cross-app tracking; matches `NSPrivacyTracking: false`).
- **Data linked to the user, all for App Functionality only:**
  - Contact Info: email address or phone number (sign-in).
  - User Content: birth details and names of profiles, questions to the AI, chat history, home layout and floor-plan photos.
  - Identifiers: user ID.
  - Purchases: purchase history (once billing is live).
- **Optional data:** "About you" details (gender, relationship status, occupation, city) fall under User Content / Other User Content, optional, for App Functionality.
- **Not collected:** location (place is typed by the user), health, financial info (handled by Apple/Google/payment provider), contacts, browsing history, diagnostics (unless you add crash reporting later; then declare Crash Data).

## Google Play Data safety

- **Data collected:** Personal info (email, phone; name of profiles), App activity (in-app interactions such as questions and chats), Photos (floor-plan images only, when the user uploads), Other user-generated content (birth details, home layout).
- **Shared with third parties:** No. Processors such as hosting and the AI provider act on our behalf and do not count as sharing.
- **Encrypted in transit:** Yes.
- **Users can request deletion:** Yes, in the app (Settings → Your data). Play also requires a web link: `https://[your-domain]/delete-account`. Publish a simple page that explains the in-app steps and offers an email form.
- **Optional vs required:** email or phone is required for an account; "About you" is optional.

## Review notes for Apple and Google (paste into "Notes for review")

> Tara Bolo is an astrology and Vastu app. Sign in with email: the reviewer account [review@your-domain] receives a fixed code [123456] (configure a review allow-list on the server). The account holds a sample profile. Account deletion: Settings → Your data → Withdraw consent and delete my account. Astrology content is presented as traditional guidance, with a disclaimer at sign-in and in every report. Payments use App Store / Google Play billing.

## Review risks and how to address them

- **Apple 4.3(b):** fortune telling is named as a saturated category. Make the differentiators obvious in the screenshots and first lines: precise Vedic + Western engine, Vastu with floor-plan reading, PDFs, 27 languages, calendars.
- **Apple 5.1.1(v):** sign-in must be justified by account features. Tara Bolo has backup and sync across devices, purchases and consultations, and offers account deletion in the app. If review objects, add a "Try without an account" mode that keeps data on the device only.
- **Sign in with Apple:** required on iOS whenever Google sign-in is offered (the button is in place; wire both before submission).
- **Payments:** digital goods (Premium, question packs, reports) must use App Store / Play Billing in the apps. Human consultations count as person-to-person services and may use other payment methods; confirm under Apple 3.1.3(d) and Play's payments policy for your setup.
