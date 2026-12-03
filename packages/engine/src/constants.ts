// Reference tables shared by the Western and Vedic systems.

export type PlanetId =
  | 'Sun' | 'Moon' | 'Mercury' | 'Venus' | 'Mars'
  | 'Jupiter' | 'Saturn' | 'Uranus' | 'Neptune' | 'Pluto'
  | 'Rahu' | 'Ketu';

export const WESTERN_PLANETS: PlanetId[] = [
  'Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto',
];

/** Navagraha: the nine bodies used in Jyotish. */
export const VEDIC_PLANETS: PlanetId[] = [
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
];

export const PLANET_GLYPH: Record<PlanetId, string> = {
  Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃',
  Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇', Rahu: '☊', Ketu: '☋',
};

export const VEDIC_PLANET_NAME: Record<PlanetId, string> = {
  Sun: 'Surya', Moon: 'Chandra', Mercury: 'Budha', Venus: 'Shukra', Mars: 'Mangal',
  Jupiter: 'Guru', Saturn: 'Shani', Uranus: 'Uranus', Neptune: 'Neptune', Pluto: 'Pluto',
  Rahu: 'Rahu', Ketu: 'Ketu',
};

export interface SignInfo {
  name: string;
  vedic: string;
  glyph: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  modality: 'Cardinal' | 'Fixed' | 'Mutable';
  lord: PlanetId;
}

export const SIGNS: SignInfo[] = [
  { name: 'Aries', vedic: 'Mesha', glyph: '♈', element: 'Fire', modality: 'Cardinal', lord: 'Mars' },
  { name: 'Taurus', vedic: 'Vrishabha', glyph: '♉', element: 'Earth', modality: 'Fixed', lord: 'Venus' },
  { name: 'Gemini', vedic: 'Mithuna', glyph: '♊', element: 'Air', modality: 'Mutable', lord: 'Mercury' },
  { name: 'Cancer', vedic: 'Karka', glyph: '♋', element: 'Water', modality: 'Cardinal', lord: 'Moon' },
  { name: 'Leo', vedic: 'Simha', glyph: '♌', element: 'Fire', modality: 'Fixed', lord: 'Sun' },
  { name: 'Virgo', vedic: 'Kanya', glyph: '♍', element: 'Earth', modality: 'Mutable', lord: 'Mercury' },
  { name: 'Libra', vedic: 'Tula', glyph: '♎', element: 'Air', modality: 'Cardinal', lord: 'Venus' },
  { name: 'Scorpio', vedic: 'Vrishchika', glyph: '♏', element: 'Water', modality: 'Fixed', lord: 'Mars' },
  { name: 'Sagittarius', vedic: 'Dhanu', glyph: '♐', element: 'Fire', modality: 'Mutable', lord: 'Jupiter' },
  { name: 'Capricorn', vedic: 'Makara', glyph: '♑', element: 'Earth', modality: 'Cardinal', lord: 'Saturn' },
  { name: 'Aquarius', vedic: 'Kumbha', glyph: '♒', element: 'Air', modality: 'Fixed', lord: 'Saturn' },
  { name: 'Pisces', vedic: 'Meena', glyph: '♓', element: 'Water', modality: 'Mutable', lord: 'Jupiter' },
];

export type Gana = 'Deva' | 'Manushya' | 'Rakshasa';
export type Yoni =
  | 'Horse' | 'Elephant' | 'Sheep' | 'Serpent' | 'Dog' | 'Cat' | 'Rat'
  | 'Cow' | 'Buffalo' | 'Tiger' | 'Deer' | 'Monkey' | 'Mongoose' | 'Lion';

export interface NakshatraInfo {
  name: string;
  lord: PlanetId;
  deity: string;
  gana: Gana;
  yoni: Yoni;
  symbol: string;
}

/** The 27 lunar mansions, each 13°20' of the sidereal zodiac. Lords follow the Vimshottari order. */
export const NAKSHATRAS: NakshatraInfo[] = [
  { name: 'Ashwini', lord: 'Ketu', deity: 'Ashwini Kumaras', gana: 'Deva', yoni: 'Horse', symbol: "Horse's head" },
  { name: 'Bharani', lord: 'Venus', deity: 'Yama', gana: 'Manushya', yoni: 'Elephant', symbol: 'Yoni' },
  { name: 'Krittika', lord: 'Sun', deity: 'Agni', gana: 'Rakshasa', yoni: 'Sheep', symbol: 'Razor / flame' },
  { name: 'Rohini', lord: 'Moon', deity: 'Brahma', gana: 'Manushya', yoni: 'Serpent', symbol: 'Chariot' },
  { name: 'Mrigashira', lord: 'Mars', deity: 'Soma', gana: 'Deva', yoni: 'Serpent', symbol: "Deer's head" },
  { name: 'Ardra', lord: 'Rahu', deity: 'Rudra', gana: 'Manushya', yoni: 'Dog', symbol: 'Teardrop' },
  { name: 'Punarvasu', lord: 'Jupiter', deity: 'Aditi', gana: 'Deva', yoni: 'Cat', symbol: 'Quiver of arrows' },
  { name: 'Pushya', lord: 'Saturn', deity: 'Brihaspati', gana: 'Deva', yoni: 'Sheep', symbol: "Cow's udder" },
  { name: 'Ashlesha', lord: 'Mercury', deity: 'Nagas', gana: 'Rakshasa', yoni: 'Cat', symbol: 'Coiled serpent' },
  { name: 'Magha', lord: 'Ketu', deity: 'Pitris', gana: 'Rakshasa', yoni: 'Rat', symbol: 'Throne' },
  { name: 'Purva Phalguni', lord: 'Venus', deity: 'Bhaga', gana: 'Manushya', yoni: 'Rat', symbol: 'Front legs of a bed' },
  { name: 'Uttara Phalguni', lord: 'Sun', deity: 'Aryaman', gana: 'Manushya', yoni: 'Cow', symbol: 'Back legs of a bed' },
  { name: 'Hasta', lord: 'Moon', deity: 'Savitar', gana: 'Deva', yoni: 'Buffalo', symbol: 'Hand' },
  { name: 'Chitra', lord: 'Mars', deity: 'Vishvakarma', gana: 'Rakshasa', yoni: 'Tiger', symbol: 'Bright jewel' },
  { name: 'Swati', lord: 'Rahu', deity: 'Vayu', gana: 'Deva', yoni: 'Buffalo', symbol: 'Young shoot in the wind' },
  { name: 'Vishakha', lord: 'Jupiter', deity: 'Indra-Agni', gana: 'Rakshasa', yoni: 'Tiger', symbol: 'Triumphal arch' },
  { name: 'Anuradha', lord: 'Saturn', deity: 'Mitra', gana: 'Deva', yoni: 'Deer', symbol: 'Lotus' },
  { name: 'Jyeshtha', lord: 'Mercury', deity: 'Indra', gana: 'Rakshasa', yoni: 'Deer', symbol: 'Earring / umbrella' },
  { name: 'Mula', lord: 'Ketu', deity: 'Nirriti', gana: 'Rakshasa', yoni: 'Dog', symbol: 'Bunch of roots' },
  { name: 'Purva Ashadha', lord: 'Venus', deity: 'Apas', gana: 'Manushya', yoni: 'Monkey', symbol: 'Fan' },
  { name: 'Uttara Ashadha', lord: 'Sun', deity: 'Vishvadevas', gana: 'Manushya', yoni: 'Mongoose', symbol: "Elephant's tusk" },
  { name: 'Shravana', lord: 'Moon', deity: 'Vishnu', gana: 'Deva', yoni: 'Monkey', symbol: 'Ear' },
  { name: 'Dhanishta', lord: 'Mars', deity: 'Vasus', gana: 'Rakshasa', yoni: 'Lion', symbol: 'Drum' },
  { name: 'Shatabhisha', lord: 'Rahu', deity: 'Varuna', gana: 'Rakshasa', yoni: 'Horse', symbol: 'Empty circle' },
  { name: 'Purva Bhadrapada', lord: 'Jupiter', deity: 'Aja Ekapada', gana: 'Manushya', yoni: 'Lion', symbol: 'Front of a funeral cot' },
  { name: 'Uttara Bhadrapada', lord: 'Saturn', deity: 'Ahir Budhnya', gana: 'Manushya', yoni: 'Cow', symbol: 'Back of a funeral cot' },
  { name: 'Revati', lord: 'Mercury', deity: 'Pushan', gana: 'Deva', yoni: 'Elephant', symbol: 'Fish / drum' },
];

export const NAKSHATRA_SPAN = 360 / 27; // 13.333…°

/** Vimshottari Mahadasha sequence and length in years (total 120). */
export const DASHA_SEQUENCE: { lord: PlanetId; years: number }[] = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 },
];

export const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami',
  'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi',
];

export const YOGA_NAMES = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma',
  'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra',
  'Siddhi', 'Vyatipata', 'Variyana', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha',
  'Shukla', 'Brahma', 'Indra', 'Vaidhriti',
];

export const MOVABLE_KARANAS = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti'];

export const VARA_NAMES = [
  { vedic: 'Ravivara', english: 'Sunday', lord: 'Sun' as PlanetId },
  { vedic: 'Somavara', english: 'Monday', lord: 'Moon' as PlanetId },
  { vedic: 'Mangalavara', english: 'Tuesday', lord: 'Mars' as PlanetId },
  { vedic: 'Budhavara', english: 'Wednesday', lord: 'Mercury' as PlanetId },
  { vedic: 'Guruvara', english: 'Thursday', lord: 'Jupiter' as PlanetId },
  { vedic: 'Shukravara', english: 'Friday', lord: 'Venus' as PlanetId },
  { vedic: 'Shanivara', english: 'Saturday', lord: 'Saturn' as PlanetId },
];

/** Natural (naisargika) friendships used in Graha Maitri. */
export const PLANET_FRIENDSHIP: Record<string, { friends: PlanetId[]; enemies: PlanetId[] }> = {
  Sun: { friends: ['Moon', 'Mars', 'Jupiter'], enemies: ['Venus', 'Saturn'] },
  Moon: { friends: ['Sun', 'Mercury'], enemies: [] },
  Mars: { friends: ['Sun', 'Moon', 'Jupiter'], enemies: ['Mercury'] },
  Mercury: { friends: ['Sun', 'Venus'], enemies: ['Moon'] },
  Jupiter: { friends: ['Sun', 'Moon', 'Mars'], enemies: ['Mercury', 'Venus'] },
  Venus: { friends: ['Mercury', 'Saturn'], enemies: ['Sun', 'Moon'] },
  Saturn: { friends: ['Mercury', 'Venus'], enemies: ['Sun', 'Moon', 'Mars'] },
};

export function signOf(longitude: number): number {
  return Math.floor(norm360(longitude) / 30);
}

export function norm360(x: number): number {
  const r = x % 360;
  return r < 0 ? r + 360 : r;
}

/** Signed smallest difference a − b in (−180, 180]. */
export function angleDiff(a: number, b: number): number {
  let d = norm360(a - b);
  if (d > 180) d -= 360;
  return d;
}

export function formatDegree(longitude: number): string {
  const inSign = norm360(longitude) % 30;
  let d = Math.floor(inSign);
  let m = Math.round((inSign - d) * 60);
  if (m === 60) { d += 1; m = 0; }
  return `${d}°${String(m).padStart(2, '0')}′`;
}
