// Plain-language interpretation library (no jargon unless the user wants it).
import { PlanetId } from './constants';

export const SIGN_TRAITS: { keywords: string; light: string; shadow: string }[] = [
  { keywords: 'bold, direct, pioneering', light: 'You start things and you go first.', shadow: 'Patience is your growth edge.' },
  { keywords: 'steady, sensual, loyal', light: 'You build things that last.', shadow: 'Change can feel like a threat even when it helps.' },
  { keywords: 'curious, quick, social', light: 'You connect people and ideas.', shadow: 'Scattered focus drains you.' },
  { keywords: 'caring, protective, intuitive', light: 'You make people feel at home.', shadow: 'Moods can steer more than you notice.' },
  { keywords: 'warm, expressive, generous', light: 'You light up a room on purpose.', shadow: 'Needing applause can cost you peace.' },
  { keywords: 'precise, helpful, analytical', light: 'You make things work better.', shadow: 'Your inner critic is louder than anyone else.' },
  { keywords: 'fair, charming, relational', light: 'You find the balance others miss.', shadow: 'Avoiding conflict can mean avoiding yourself.' },
  { keywords: 'intense, private, transformative', light: 'You see what is under the surface.', shadow: 'Control and trust need balancing.' },
  { keywords: 'free, optimistic, philosophical', light: 'You make life feel bigger.', shadow: 'Follow-through matters as much as vision.' },
  { keywords: 'ambitious, disciplined, practical', light: 'You climb, and you get there.', shadow: 'Rest is part of the plan, not a reward.' },
  { keywords: 'original, independent, humane', light: 'You see the future early.', shadow: 'Detachment can read as distance.' },
  { keywords: 'dreamy, compassionate, artistic', light: 'You feel what others feel.', shadow: 'Boundaries protect your gift.' },
];

export const PLANET_MEANING: Record<PlanetId, string> = {
  Sun: 'identity, vitality and purpose',
  Moon: 'emotions, needs and inner comfort',
  Mercury: 'thinking, speaking and learning',
  Venus: 'love, beauty, money and values',
  Mars: 'drive, courage and conflict',
  Jupiter: 'growth, luck, teachers and wisdom',
  Saturn: 'discipline, time, limits and mastery',
  Uranus: 'change, freedom and surprise',
  Neptune: 'dreams, intuition and illusion',
  Pluto: 'power, depth and transformation',
  Rahu: 'hunger, ambition and the unfamiliar',
  Ketu: 'detachment, past mastery and spirituality',
};

export const HOUSE_MEANING = [
  'self, body and first impressions',
  'money, possessions and self-worth',
  'siblings, communication and short trips',
  'home, family and roots',
  'creativity, romance and children',
  'work routines, health and service',
  'partnerships and marriage',
  'shared resources, intimacy and change',
  'beliefs, travel, higher learning and luck',
  'career, status and public life',
  'friends, networks and gains',
  'rest, solitude, spirituality and endings',
];

export const NAKSHATRA_TRAITS: string[] = [
  'swift healer, eager to begin', 'carries great responsibility, creative and intense',
  'sharp, purifying, decisive', 'magnetic, artistic, growth-minded',
  'searching, gentle, curious', 'stormy brilliance, deep thinker',
  'renewal and return, optimistic', 'nourishing, dutiful, protective',
  'perceptive, mystical, strategic', 'regal, ancestral pride, leader',
  'pleasure-loving, warm, creative', 'generous patron, reliable friend',
  'skilful hands, clever, humorous', 'designer, brilliant, stylish',
  'independent, flexible, diplomatic', 'goal-driven, determined, fiery',
  'devoted friend, balanced, loyal', 'protective elder, capable, intense',
  'root-seeker, philosophical, bold', 'invincible, persuasive, purifying',
  'victorious through ethics, steady', 'listener, learner, connected',
  'rhythmic, prosperous, musical', 'healer of hidden things, independent',
  'fierce idealist, transformative', 'wise, deep, controlled',
  'gentle guide, nurturing, safe passage',
];

export const DASHA_THEMES: Record<string, string> = {
  Sun: 'visibility, authority, father figures and self-confidence',
  Moon: 'emotions, home, mother, public and travel',
  Mars: 'energy, property, courage, siblings and competition',
  Mercury: 'learning, business, writing and communication',
  Jupiter: 'growth, wisdom, children, teachers and blessings',
  Venus: 'love, luxury, art, comfort and relationships',
  Saturn: 'hard work, discipline, delays that build mastery',
  Rahu: 'ambition, foreign links, technology and sudden rises',
  Ketu: 'letting go, spirituality, research and inner work',
};

export const ASPECT_PHRASE: Record<string, { easy: string; hard: string; neutral: string }> = {
  Sun: { easy: 'confidence flows', hard: 'ego friction tests you', neutral: 'the spotlight finds you' },
  Moon: { easy: 'feelings settle', hard: 'moods run high', neutral: 'emotions take the lead' },
  Mercury: { easy: 'words land well', hard: 'misunderstandings are likely', neutral: 'your mind is busy' },
  Venus: { easy: 'warmth and pleasure come easily', hard: 'wants and values pull apart', neutral: 'love and money are in focus' },
  Mars: { easy: 'energy is strong and useful', hard: 'tempers and haste need watching', neutral: 'drive intensifies' },
  Jupiter: { easy: 'luck and generosity open doors', hard: 'overdoing it is the risk', neutral: 'things expand' },
  Saturn: { easy: 'effort pays off steadily', hard: 'pressure asks for patience', neutral: 'responsibility arrives' },
  Uranus: { easy: 'a welcome surprise', hard: 'sudden changes shake routines', neutral: 'something new breaks in' },
  Neptune: { easy: 'intuition is clear', hard: 'confusion blurs the facts', neutral: 'imagination is strong' },
  Pluto: { easy: 'quiet power builds', hard: 'power struggles surface', neutral: 'something deep shifts' },
  Rahu: { easy: 'ambition finds a path', hard: 'restlessness grows', neutral: 'you crave the new' },
  Ketu: { easy: 'detachment brings calm', hard: 'you feel unmoored', neutral: 'you turn inward' },
};

export const LUCKY_COLORS = [
  'Crimson', 'Emerald', 'Saffron', 'Pearl white', 'Gold', 'Sage green', 'Rose pink',
  'Deep maroon', 'Royal purple', 'Charcoal', 'Electric blue', 'Sea green',
];

export const GLOSSARY: { term: string; tradition: 'Western' | 'Vedic' | 'Both'; meaning: string }[] = [
  { term: 'Ascendant / Rising / Lagna', tradition: 'Both', meaning: 'The zodiac sign rising on the eastern horizon at your birth. It sets the houses and colours how you meet the world.' },
  { term: 'Tropical zodiac', tradition: 'Western', meaning: 'Signs measured from the spring equinox. Used by most Western astrologers.' },
  { term: 'Sidereal zodiac', tradition: 'Vedic', meaning: 'Signs measured against the fixed stars. It currently sits about 24° behind the tropical zodiac.' },
  { term: 'Ayanamsa', tradition: 'Vedic', meaning: 'The offset between the tropical and sidereal zodiacs. Lahiri is India’s official standard.' },
  { term: 'Rashi', tradition: 'Vedic', meaning: 'Your Moon sign in the sidereal zodiac. Indian daily horoscopes are read by Rashi.' },
  { term: 'Nakshatra', tradition: 'Vedic', meaning: 'One of 27 lunar mansions of 13°20′ each. Your birth nakshatra is where the Moon was.' },
  { term: 'Pada', tradition: 'Vedic', meaning: 'A quarter of a nakshatra (3°20′). Used for naming and Navamsa.' },
  { term: 'Vimshottari Dasha', tradition: 'Vedic', meaning: 'A 120-year cycle of planetary periods that starts from your birth nakshatra. It times life chapters.' },
  { term: 'Manglik / Mangal dosha', tradition: 'Vedic', meaning: 'Mars in certain houses from the Lagna or Moon. Considered in marriage matching; many cancellations exist.' },
  { term: 'Guna Milan', tradition: 'Vedic', meaning: 'Eight-factor (Ashtakoota) compatibility out of 36 points. 18+ is traditionally acceptable.' },
  { term: 'Panchang', tradition: 'Vedic', meaning: 'The five limbs of the day: Tithi, Vara, Nakshatra, Yoga and Karana.' },
  { term: 'Tithi', tradition: 'Vedic', meaning: 'A lunar day: each 12° the Moon moves ahead of the Sun.' },
  { term: 'Rahu Kaal', tradition: 'Vedic', meaning: 'A daily window of about 90 minutes traditionally avoided for new beginnings.' },
  { term: 'Aspect', tradition: 'Western', meaning: 'An angle between two planets (0°, 60°, 90°, 120°, 180°) that links their themes.' },
  { term: 'Transit', tradition: 'Both', meaning: 'Where a planet is now, compared with your birth chart.' },
  { term: 'Retrograde', tradition: 'Both', meaning: 'A planet that appears to move backwards from Earth. Themes turn inward and get revisited.' },
  { term: 'Sade Sati', tradition: 'Vedic', meaning: 'Saturn’s 7½-year transit over the signs around your Moon. A period of maturing.' },
  { term: 'Synastry', tradition: 'Western', meaning: 'Comparing two birth charts through the aspects between their planets.' },
];
