// Where things are. Coordinates are approximate [lng, lat]; one map unit is about 10 metres.
// Street layout is hand-traced for the design and is not survey data.
export const toMap = ([lng, lat]) => [(lng - 83.009) * 10040, -(lat - 25.305) * 11100];

// West bank of the Ganga, south to north
export const BANK = [
  [83.0290, 25.2560], [83.0215, 25.2660], [83.0160, 25.2760], [83.0095, 25.2845], [83.0076, 25.2890],
  [83.0076, 25.2930], [83.0082, 25.2975], [83.0092, 25.3010], [83.0109, 25.3060], [83.0122, 25.3085],
  [83.0142, 25.3110], [83.0175, 25.3145], [83.0225, 25.3185], [83.0290, 25.3220], [83.0345, 25.3245],
  [83.0460, 25.3290], [83.0600, 25.3330],
].map(toMap);

const N = {
  godowlia: [83.0062, 25.3092], d1: [83.0086, 25.3081], dash: [83.0111, 25.3072],
  bans: [83.0076, 25.3118], chowk: [83.0100, 25.3146], maidagin: [83.0125, 25.3190],
  g1: [83.0060, 25.3060], madan: [83.0058, 25.3030], sonar: [83.0048, 25.2990], shiv: [83.0042, 25.2950],
  assi: [83.0040, 25.2900], assighat: [83.0068, 25.2893], ad: [83.0015, 25.2895], dk: [82.9982, 25.2887],
  dk2: [82.9984, 25.2850], sm: [82.9976, 25.2822], lanka: [83.0000, 25.2785],
  luxa: [83.0000, 25.3103], rath: [82.9915, 25.3112], r2: [82.9925, 25.3030], kam: [82.9950, 25.2985], k2: [82.9972, 25.2940],
  n1: [83.0170, 25.3218], n2: [83.0240, 25.3252], lahu: [83.0040, 25.3195], sigra: [82.9960, 25.3170], bm: [82.9900, 25.3165],
  v1: [83.0092, 25.3108], v0: [83.0089, 25.3127], corr: [83.0132, 25.3104], kb: [83.0141, 25.3178], pg: [83.0186, 25.3164],
  mk: [83.0137, 25.3117], mk1: [83.0118, 25.3133], bhel: [82.9995, 25.3000], ked: [83.0082, 25.3004], har: [83.0074, 25.2977],
  b1: [83.0010, 25.3060], w1: [82.9960, 25.3065], tulsi: [83.0068, 25.2918], x1: [83.0020, 25.3135], x2: [83.0035, 25.3165],
  e1: [83.0088, 25.3040], e2: [83.0083, 25.3056], s1: [83.0010, 25.2955], h1: [83.0125, 25.3158],
};
// kind: road (wide), lane (the galis), plaza (Vishwanath corridor)
export const ROADS = [
  ['road', 'godowlia d1 dash'], ['road', 'godowlia bans chowk maidagin'],
  ['road', 'godowlia g1 madan sonar shiv assi'], ['road', 'assighat assi ad dk'], ['road', 'dk dk2 sm lanka'],
  ['road', 'godowlia luxa rath'], ['road', 'rath r2 kam k2 dk'], ['road', 'maidagin n1 n2'],
  ['road', 'maidagin lahu sigra bm rath'],
  ['plaza', 'v1 corr'],
  ['lane', 'd1 v1 v0 chowk'], ['lane', 'chowk mk1 mk'], ['lane', 'maidagin kb pg'], ['lane', 'sonar ked'], ['lane', 'shiv har'],
  ['lane', 'sonar bhel kam'], ['lane', 'g1 b1 w1 r2'], ['lane', 'luxa b1 bhel s1 ad'], ['lane', 'luxa x1 x2 lahu'], ['lane', 'bans x1'],
  ['lane', 'madan e1 e2 d1'], ['lane', 'e1 ked'], ['lane', 'chowk h1 kb'], ['lane', 'shiv s1 k2'], ['lane', 'luxa sigra'], ['lane', 'chowk x2'],
  ['lane', 'assighat tulsi har ked'], ['lane', 'ked dash'], ['lane', 'dash corr mk pg'], ['lane', 'bans v0'],
].map(([kind, s]) => ({ kind, names: s.split(' '), pts: s.split(' ').map((k) => toMap(N[k])) }));

// Colour by deity, the way gyms are coloured by team
export const RING = { shiva: '#2f8df5', devi: '#f2415f', vishnu: '#ffc21f', hanuman: '#ff7d1a' };

export const LANDMARKS = [
  { id: 'kashi', name: 'Kashi Vishwanath', hi: 'काशी विश्वनाथ', at: [83.0110, 25.3121], r: 10.5, ring: 'shiva', face: 0, gate: [83.0109, 25.3106] },
  { id: 'nepali', name: 'Nepali Temple', hi: 'नेपाली मंदिर', at: [83.0126, 25.3095], r: 4.8, ring: 'shiva', face: 1.9 },
  { id: 'kalbhairav', name: 'Kal Bhairav', hi: 'काल भैरव', at: [83.0150, 25.3186], r: 5.2, ring: 'shiva', face: 3.6 },
  { id: 'kedar', name: 'Kedareshwar', hi: 'केदारेश्वर', at: [83.0073, 25.3018], r: 5.4, ring: 'shiva', face: 1.2 },
  { id: 'durga', name: 'Durga Temple', hi: 'दुर्गा मंदिर', at: [82.9998, 25.2873], r: 8.6, ring: 'devi', face: 3.1 },
  { id: 'manas', name: 'Tulsi Manas', hi: 'तुलसी मानस', at: [83.0000, 25.2845], r: 7, ring: 'vishnu', face: -1.5 },
  { id: 'sankat', name: 'Sankat Mochan', hi: 'संकट मोचन', at: [82.9956, 25.2815], r: 6.2, ring: 'hanuman', face: 1.4 },
  { id: 'bharat', name: 'Bharat Mata', hi: 'भारत माता', at: [82.9882, 25.3178], r: 6.4, ring: 'devi', face: 0.8 },
  { id: 'ratneshwar', name: 'Ratneshwar Mahadev', hi: 'रत्नेश्वर महादेव', at: [83.0151, 25.3113], r: 3.6, ring: 'shiva', face: 1, water: true },
].map((p) => ({ ...p, kind: 'landmark', pos: toMap(p.at), gate: p.gate && toMap(p.gate) }));

export const STOPS = [
  ['Dashashwamedh Ghat', 'दशाश्वमेध घाट', [83.0113, 25.3076], 'lamp'], ['Man Mandir', 'मान मंदिर', [83.0117, 25.3085], 'sun'],
  ['Manikarnika Ghat', 'मणिकर्णिका घाट', [83.0139, 25.3113], 'flame'], ['Panchganga Ghat', 'पंचगंगा घाट', [83.0183, 25.3158], 'steps'],
  ['Kedar Ghat', 'केदार घाट', [83.0088, 25.3006], 'steps'], ['Harishchandra Ghat', 'हरिश्चंद्र घाट', [83.0078, 25.2973], 'flame'],
  ['Tulsi Ghat', 'तुलसी घाट', [83.0072, 25.2915], 'boat'], ['Assi Ghat', 'अस्सी घाट', [83.0072, 25.2889], 'lamp'],
  ['Godowlia Chowk', 'गोदौलिया', [83.0057, 25.3098], 'bull'], ['Vishwanath Gali', 'विश्वनाथ गली', [83.0085, 25.3096], 'bell'],
  ['Chowk Bazaar', 'चौक', [83.0094, 25.3150], 'bell'], ['Luxa Road', 'लक्सा', [83.0003, 25.3097], 'bull'],
  ['Sonarpura', 'सोनारपुरा', [83.0054, 25.2994], 'bell'], ['Bengali Tola', 'बंगाली टोला', [83.0082, 25.3040], 'bull'],
  ['Durga Kund', 'दुर्गा कुंड', [83.0014, 25.2889], 'steps'], ['Maidagin', 'मैदागिन', [83.0119, 25.3195], 'bell'],
].map(([name, hi, at, icon], i) => ({ id: 's' + i, kind: 'stop', name, hi, icon, r: 1.5, at, pos: toMap(at) }));

export const START = toMap(N.d1);
