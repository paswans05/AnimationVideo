export type FieldType =
  | 'text'
  | 'stringArray'
  | 'number'
  | 'boolean'
  | 'color'
  | 'select'
  | 'numberArray'
  | 'labelPairs';

export interface SkillField {
  key: string;
  label: string;
  type: FieldType;
  description: string;
  min?: number;
  max?: number;
  maxLength?: number;
  options?: string[];
}

export interface SkillMeta {
  id: string;
  name: string;
  tagline: string;
  category: '3D' | '2D';
  durationSec: number;
  three: boolean;
  examplePrompt: string;
  defaults: Record<string, unknown>;
  fields: SkillField[];
  promptGuidance: string;
}

export const SKILLS: SkillMeta[] = [
  {
    id: 'ps2',
    name: 'PS2 Scene',
    tagline: 'PlayStation-2-era chase with radar, wanted stars & MISSION PASSED',
    category: '3D',
    durationSec: 4.4,
    three: true,
    examplePrompt: 'Grandma outruns the cops before bingo, 5 wanted stars',
    defaults: {
      title: 'MISSION PASSED',
      sub: 'home before bingo',
      prompt: 'Press ✕ to drift',
      plate: 'NANA',
      car: '#d8c49a',
      cardigan: '#e0568c',
      stars: 5,
    },
    fields: [
      { key: 'title', label: 'Big Gold Title', type: 'text', description: '1-16 chars (e.g. MISSION PASSED)', maxLength: 16 },
      { key: 'sub', label: 'Subtitle', type: 'text', description: 'Up to 26 chars', maxLength: 26 },
      { key: 'prompt', label: 'Button Prompt', type: 'text', description: 'Up to 22 chars, max one button (✕ ○ □ △)', maxLength: 22 },
      { key: 'plate', label: 'License Plate', type: 'text', description: 'Up to 7 chars', maxLength: 7 },
      { key: 'car', label: 'Car Color', type: 'color', description: 'Hex color' },
      { key: 'cardigan', label: 'Cardigan Color', type: 'color', description: 'Hex color' },
      { key: 'stars', label: 'Wanted Stars', type: 'number', description: '1 to 5', min: 1, max: 5 },
    ],
    promptGuidance:
      'title: 1-16 uppercase chars; sub: <=26 chars; prompt: <=22 chars with at most one of ✕ ○ □ △; plate: <=7 chars; car & cardigan: 6-digit hex; stars: int 1-5.',
  },
  {
    id: 'sims',
    name: 'Sims 2004',
    tagline: 'Cut-away house, floating plumbob crystal, need bars & kitchen chaos',
    category: '3D',
    durationSec: 4.4,
    three: true,
    examplePrompt: 'My Sim tries to make toast and burns the kitchen, cooking level 0',
    defaults: {
      lines: ['New skill: Cooking', 'level 0'],
      needs: ['Hunger', 'Fun', 'Comfort', 'Energy'],
      wallpaper: 'teal',
      shirt: '#6a5136',
    },
    fields: [
      { key: 'lines', label: 'Game Message (1-2 lines)', type: 'stringArray', description: 'Line 1 <=19 chars, Line 2 <=24 chars', min: 1, max: 2 },
      { key: 'needs', label: 'Need Bars (4 words)', type: 'stringArray', description: 'Exactly 4 words, <=8 chars each', min: 4, max: 4 },
      { key: 'wallpaper', label: 'Wallpaper', type: 'select', description: 'Room wallpaper', options: ['teal', 'mustard', 'rose', 'sky'] },
      { key: 'shirt', label: 'Shirt Color', type: 'color', description: 'Hex color' },
    ],
    promptGuidance:
      'lines: 1-2 short strings (first <=19 chars, second <=24 chars); needs: exactly 4 words <=8 chars each; wallpaper: teal|mustard|rose|sky; shirt: 6-digit hex.',
  },
  {
    id: 'roblox',
    name: 'Roblox World',
    tagline: 'Blocky classroom story where the floor turns to lava',
    category: '3D',
    durationSec: 4.4,
    three: true,
    examplePrompt: 'The floor is lava at school, no running on the board',
    defaults: {
      lines: ['the floor', 'is', 'LAVA'],
      oof: 'oof',
      board: ['NO', 'RUNNING'],
      hoodie: '#2f6bff',
      beanie: '#ffc928',
    },
    fields: [
      { key: 'lines', label: 'Captions (1-3 lines)', type: 'stringArray', description: 'Last line is huge (<=8 chars)', min: 1, max: 3 },
      { key: 'oof', label: 'Oof Text', type: 'text', description: 'Short exclamation', maxLength: 10 },
      { key: 'board', label: 'Chalkboard (1-2 lines)', type: 'stringArray', description: 'Up to 9 chars each (A-Z, 0-9, ! ? + - =)', min: 1, max: 2 },
      { key: 'hoodie', label: 'Hoodie Color', type: 'color', description: 'Hex color' },
      { key: 'beanie', label: 'Beanie Color', type: 'color', description: 'Hex color' },
    ],
    promptGuidance:
      'lines: 1-3 short captions (last one <=8 chars); oof: short sound text; board: 1-2 lines <=9 chars each (letters/digits/!?+-= only); hoodie & beanie: 6-digit hex.',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Horizon',
    tagline: 'Locked horizon, whole worlds cutting around a tiny traveller',
    category: '2D',
    durationSec: 4.4,
    three: false,
    examplePrompt: 'Every horizon humans have crossed — keep going',
    defaults: {
      title: 'Keep going',
      worlds: ['savanna', 'steppe', 'sea', 'dune', 'ice', 'orbit', 'moon', 'mars'],
      grain: 1,
    },
    fields: [
      { key: 'title', label: 'Quiet Serif Title', type: 'text', description: 'Short title (<=16 chars recommended)', maxLength: 28 },
      {
        key: 'worlds',
        label: 'Worlds Sequence (2-10)',
        type: 'stringArray',
        description: 'Built-in: savanna, steppe, sea, dune, ice, orbit, moon, mars (avoid ending on ice)',
        min: 2,
        max: 10,
      },
      { key: 'grain', label: 'Film Grain (0 or 1)', type: 'number', description: '0 = off, 1 = on', min: 0, max: 1 },
    ],
    promptGuidance:
      'title: short inspiring phrase (<=16 chars); worlds: array of 2-10 from [savanna, steppe, sea, dune, ice, orbit, moon, mars] (do not end on ice); grain: 0 or 1.',
  },
  {
    id: 'vox',
    name: 'Vox Paper Map',
    tagline: 'Paper-collage explainer: pop-up map, red yarn route & highlighter',
    category: '3D',
    durationSec: 4.4,
    three: true,
    examplePrompt: 'Why planes avoid Tibet — Europe to East Asia, avg 14,800 ft',
    defaults: {
      title: ['Why planes', 'avoid Tibet'],
      highlight: 'Tibet',
      label: 'avg 14,800 ft',
      region: 'TIBET',
      from: 'EUROPE',
      to: 'EAST ASIA',
      accent: '#ffd800',
      line: '#e0261c',
    },
    fields: [
      { key: 'title', label: 'Headline (1-2 lines)', type: 'stringArray', description: 'Each line <=16 chars', min: 1, max: 2 },
      { key: 'highlight', label: 'Highlighted Word', type: 'text', description: 'Must appear verbatim inside title', maxLength: 16 },
      { key: 'label', label: 'Callout Label', type: 'text', description: 'Up to 18 chars', maxLength: 18 },
      { key: 'region', label: 'Region Strip', type: 'text', description: 'Up to 10 chars', maxLength: 10 },
      { key: 'from', label: 'Origin Label', type: 'text', description: 'Up to 12 chars', maxLength: 12 },
      { key: 'to', label: 'Destination Label', type: 'text', description: 'Up to 12 chars', maxLength: 12 },
      { key: 'accent', label: 'Highlighter Color', type: 'color', description: 'Hex color' },
      { key: 'line', label: 'Route Yarn Color', type: 'color', description: 'Hex color' },
    ],
    promptGuidance:
      'title: 1-2 lines <=16 chars each; highlight: exact substring of one title line; label: <=18 chars; region: <=10 chars; from/to: <=12 chars; accent & line: 6-digit hex.',
  },
  {
    id: 'low-poly',
    name: 'PS1 Low-Poly',
    tagline: 'Chunky pixels, wobbly edges & a loyal dog waiting at a train station',
    category: '3D',
    durationSec: 4.8,
    three: true,
    examplePrompt: 'The dog who waited at Shibuya station for almost 10 years in snow',
    defaults: {
      lines: ['he waited every day', 'for almost 10 years'],
      sign: 'SHIBUYA',
      prev: 'EBISU',
      next: 'HARAJUKU',
      snow: true,
    },
    fields: [
      { key: 'lines', label: 'Captions (1-2 lines)', type: 'stringArray', description: 'Up to 28 chars each', min: 1, max: 2 },
      { key: 'sign', label: 'Station Sign', type: 'text', description: 'Up to 20 chars (A-Z, 0-9, space, . -)', maxLength: 20 },
      { key: 'prev', label: 'Previous Station', type: 'text', description: 'Up to 9 chars', maxLength: 9 },
      { key: 'next', label: 'Next Station', type: 'text', description: 'Up to 9 chars', maxLength: 9 },
      { key: 'snow', label: 'Falling Snow', type: 'boolean', description: 'Enable snow particles' },
    ],
    promptGuidance:
      'lines: 1-2 short captions <=28 chars; sign: <=20 chars [A-Za-z0-9 .-]; prev & next: <=9 chars [A-Za-z0-9 .-]; snow: boolean.',
  },
  {
    id: 'minecraft',
    name: 'Minecraft Voxel',
    tagline: 'Blocky voxel cottage builds itself block by block on a grassy hill',
    category: '3D',
    durationSec: 4.0,
    three: true,
    examplePrompt: 'Build a tiny cottage block by block — home',
    defaults: {
      lines: ['block by block', 'home.'],
    },
    fields: [
      { key: 'lines', label: 'Text Lines (1-2)', type: 'stringArray', description: 'Line 1 <=17 chars, Line 2 <=9 chars', min: 1, max: 2 },
    ],
    promptGuidance: 'lines: 1-2 short lines. Line 1 <=17 chars, Line 2 <=9 chars (huge display font).',
  },
  {
    id: 'kurzgesagt',
    name: 'Kurzgesagt Space',
    tagline: 'Flat-vector space with glowing planets and crisp label tags',
    category: '2D',
    durationSec: 4.0,
    three: false,
    examplePrompt: 'Do all the planets fit between Earth and the Moon? At its farthest, yes.',
    defaults: {
      lines: ['Could every planet fit', 'between Earth and the Moon?', 'At its farthest, yes.'],
      tag: 'They all fit',
    },
    fields: [
      { key: 'lines', label: 'Captions (1-3 lines)', type: 'stringArray', description: '3rd line shows at payoff; <=32 chars each', min: 1, max: 3 },
      { key: 'tag', label: 'Payoff Pill Tag', type: 'text', description: 'Up to 18 chars', maxLength: 18 },
    ],
    promptGuidance: 'lines: 1-3 captions <=32 chars each; tag: <=18 chars pill label.',
  },
  {
    id: 'dan-koe',
    name: 'Dan Koe Line Art',
    tagline: 'Black-and-white line art: one dot grows into a branching tree',
    category: '2D',
    durationSec: 3.7,
    three: false,
    examplePrompt: 'One choice, then the next — compounding clarity',
    defaults: {
      lines: ['one choice.', 'then the next.'],
      depth: 9,
      seed: 5,
      light: false,
    },
    fields: [
      { key: 'lines', label: 'Lines (1-2)', type: 'stringArray', description: 'Up to 34 chars each', min: 1, max: 2 },
      { key: 'depth', label: 'Tree Depth (6-10)', type: 'number', description: 'Branching depth', min: 6, max: 10 },
      { key: 'seed', label: 'Random Seed', type: 'number', description: 'Tree shape seed', min: 1, max: 999 },
      { key: 'light', label: 'Light Mode', type: 'boolean', description: 'White background instead of dark' },
    ],
    promptGuidance: 'lines: 1-2 poetic lines <=30 chars; depth: int 6-10; seed: int 1-99; light: boolean.',
  },
  {
    id: 'map-route',
    name: '3D Map Route',
    tagline: 'White 3D city map with an animated route and dropping pin',
    category: '3D',
    durationSec: 4.0,
    three: true,
    examplePrompt: 'Home to the gym, 2.8 km, 12 minutes',
    defaults: {
      destination: 'Central Gym',
      minutes: 12,
      distance: 2.8,
      unit: 'km',
      places: ['North Quay', 'Botanic Gardens', 'Market Hall', 'Elm Park', 'The Canal'],
      accent: '#2f7cf6',
      seed: 7,
    },
    fields: [
      { key: 'destination', label: 'Destination', type: 'text', description: 'Required, <=26 chars', maxLength: 26 },
      { key: 'minutes', label: 'Minutes', type: 'number', description: 'Travel time in minutes', min: 1, max: 999 },
      { key: 'distance', label: 'Distance', type: 'number', description: 'Numeric distance', min: 0.1, max: 9999 },
      { key: 'unit', label: 'Unit', type: 'select', description: 'Distance unit', options: ['km', 'mi', 'm'] },
      { key: 'places', label: '5 Landmark Names', type: 'stringArray', description: 'Up to 5 nearby map labels', min: 1, max: 5 },
      { key: 'accent', label: 'Route Color', type: 'color', description: 'Hex color' },
      { key: 'seed', label: 'City Seed', type: 'number', description: 'City layout seed', min: 1, max: 999 },
    ],
    promptGuidance:
      'destination: required <=26 chars; minutes: positive number; distance: positive number; unit: km|mi|m; places: 5 short landmark strings; accent: 6-digit hex; seed: int.',
  },
  {
    id: 'breakdown',
    name: '3D Exploded View',
    tagline: 'A 3D phone that separates layer by layer with technical labels',
    category: '3D',
    durationSec: 4.2,
    three: true,
    examplePrompt: 'My smartphone exploded view, every hardware layer labelled',
    defaults: {
      title: 'Phone',
      subtitle: 'Exploded view',
      labels: [
        ['Cover glass', 'toughened · 0.6 mm'],
        ['OLED display', '6.3 in · 120 Hz'],
        ['Titanium frame', 'grade 5 · 7.8 mm'],
        ['Logic board', '3 nm chip · 8 GB'],
        ['Battery', '3,582 mAh'],
        ['Back glass', 'matte · magnet ring'],
      ],
      time: '9:41',
      date: 'Saturday 1 November',
      accent: '#F08A5D',
    },
    fields: [
      { key: 'title', label: 'Title', type: 'text', description: 'Device name', maxLength: 20 },
      { key: 'subtitle', label: 'Subtitle', type: 'text', description: 'Short subtitle', maxLength: 28 },
      { key: 'labels', label: '6 Layer Labels', type: 'labelPairs', description: 'Exactly 6 [Name, Note] pairs (top to bottom)' },
      { key: 'time', label: 'Lockscreen Time', type: 'text', description: 'e.g. 9:41', maxLength: 8 },
      { key: 'date', label: 'Lockscreen Date', type: 'text', description: 'e.g. Saturday 1 November', maxLength: 24 },
      { key: 'accent', label: 'Accent Color', type: 'color', description: 'Hex color' },
    ],
    promptGuidance:
      'title: short device name; subtitle: short subtitle; labels: exactly 6 pairs of [name <=16 chars, note <=22 chars]; time & date strings; accent: 6-digit hex.',
  },
  {
    id: 'graph',
    name: 'Growth Graph',
    tagline: 'One smooth line graph and a big number that counts up',
    category: '2D',
    durationSec: 4.0,
    three: false,
    examplePrompt: '0 to 100K followers in 9 months',
    defaults: {
      label: 'Followers',
      values: [0, 3, 9, 18, 31, 48, 67, 84, 100],
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'],
      final: 100,
      prefix: '',
      suffix: 'K',
      decimals: 0,
      dark: false,
    },
    fields: [
      { key: 'label', label: 'Metric Label', type: 'text', description: 'What is being measured', maxLength: 30 },
      { key: 'values', label: 'Data Points', type: 'numberArray', description: '2+ non-negative numbers' },
      { key: 'labels', label: 'X-Axis Labels', type: 'stringArray', description: 'Optional labels matching data points', min: 0, max: 16 },
      { key: 'final', label: 'Final Hero Number', type: 'number', description: 'Number to count up to' },
      { key: 'prefix', label: 'Prefix', type: 'text', description: 'e.g. $', maxLength: 4 },
      { key: 'suffix', label: 'Suffix', type: 'text', description: 'e.g. K, M, %', maxLength: 6 },
      { key: 'decimals', label: 'Decimals', type: 'number', description: '0 to 2', min: 0, max: 2 },
      { key: 'dark', label: 'Dark Mode', type: 'boolean', description: 'Dark background' },
    ],
    promptGuidance:
      'label: metric title; values: array of >=2 numbers >=0 (at least one >0); labels: matching x-axis strings; final: final number; prefix/suffix: short strings; decimals: 0-2; dark: boolean.',
  },
  {
    id: 'minimalistic-graphics',
    name: 'Minimal Steps',
    tagline: 'Hairline steps and one white dot climbing to the payoff',
    category: '2D',
    durationSec: 3.5,
    three: false,
    examplePrompt: 'Every step feels small until you look back',
    defaults: {
      lines: ['every step feels small.', 'until you look back.'],
      steps: 5,
      light: false,
    },
    fields: [
      { key: 'lines', label: 'Lines (1-2)', type: 'stringArray', description: 'Up to 34 chars each', min: 1, max: 2 },
      { key: 'steps', label: 'Number of Steps (3-7)', type: 'number', description: '3 to 7 steps', min: 3, max: 7 },
      { key: 'light', label: 'Light Mode', type: 'boolean', description: 'Light background' },
    ],
    promptGuidance: 'lines: 1-2 short lines <=30 chars each; steps: int 3-7; light: boolean.',
  },
];

export function getSkill(id: string): SkillMeta | undefined {
  return SKILLS.find((s) => s.id === id);
}

export function pickSkillFromPrompt(prompt: string): SkillMeta {
  const p = prompt.toLowerCase();
  const rules: Array<[string, RegExp]> = [
    ['ps2', /\b(ps2|gta|cop|police|drift|grandma|mission|wanted|car)\b/],
    ['sims', /\b(sim|sims|cook|toast|kitchen|house|plumbob|need)\b/],
    ['roblox', /\b(roblox|lava|oof|classroom|school|blocky)\b/],
    ['vox', /\b(vox|tibet|plane|flight|country|border|map.*why|why.*map|geography|collage)\b/],
    ['map-route', /\b(route|km|mile|mi|gym|drive|walk|run|destination|minutes|station to)\b/],
    ['graph', /\b(graph|chart|growth|followers|revenue|mrr|subscribers|users|0 to|percent|%|\$)\b/],
    ['breakdown', /\b(phone|iphone|hardware|exploded|teardown|battery|oled|chip|layer)\b/],
    ['minecraft', /\b(minecraft|voxel|cottage|block by block|craft)\b/],
    ['low-poly', /\b(ps1|low.?poly|dog|shibuya|train|station|snow|waited)\b/],
    ['kurzgesagt', /\b(planet|earth|moon|space|universe|star|galaxy|orbit|solar)\b/],
    ['anthropic', /\b(horizon|world|traveller|traveler|mars|journey|explore|frontier)\b/],
    ['dan-koe', /\b(tree|branch|choice|compound|mindset|habit|philosophy|focus)\b/],
    ['minimalistic-graphics', /\b(step|climb|progress|minimal|small|dot|stair)\b/],
  ];

  for (const [id, regex] of rules) {
    if (regex.test(p)) {
      return getSkill(id)!;
    }
  }
  return getSkill('anthropic')!;
}

function splitShortLines(text: string, maxLen: number, maxLines: number): string[] {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [''];
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxLen) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w.slice(0, maxLen);
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines.slice(0, maxLines);
}

export function fallbackGenerateSpec(prompt: string, skill: SkillMeta): Record<string, unknown> {
  const spec = structuredClone(skill.defaults);
  const p = prompt.trim();
  if (!p) return spec;

  switch (skill.id) {
    case 'graph': {
      const nums = [...p.matchAll(/(\d+(?:\.\d+)?)\s*([kKmMbB%])?/g)].map((m) => ({
        val: parseFloat(m[1]),
        suf: m[2] ? m[2].toUpperCase() : '',
      }));
      const target = nums.length > 0 ? nums[nums.length - 1] : { val: 100, suf: 'K' };
      const finalVal = target.val > 0 ? target.val : 100;
      const points = 8;
      spec.values = Array.from({ length: points }, (_, i) =>
        Math.round((finalVal * Math.pow((i + 1) / points, 1.5)) * 10) / 10
      );
      spec.values = [0, ...(spec.values as number[])];
      spec.labels = (spec.values as number[]).map((_, i) => `M${i + 1}`);
      spec.final = finalVal;
      spec.suffix = target.suf || (p.includes('%') ? '%' : '');
      spec.prefix = p.includes('$') ? '$' : '';
      spec.label = p.slice(0, 26);
      spec.dark = /\b(dark|night|black)\b/i.test(p);
      break;
    }
    case 'map-route': {
      const distMatch = p.match(/(\d+(?:\.\d+)?)\s*(km|mi|m)\b/i);
      const minMatch = p.match(/(\d+)\s*(?:min|minute|minutes)\b/i);
      spec.distance = distMatch ? parseFloat(distMatch[1]) : 3.4;
      spec.unit = distMatch ? distMatch[2].toLowerCase() : 'km';
      spec.minutes = minMatch ? parseInt(minMatch[1], 10) : 14;
      const dest = p.replace(/(\d+(?:\.\d+)?)\s*(km|mi|m)\b/gi, '').replace(/\d+\s*min\w*/gi, '').trim();
      spec.destination = (dest || 'Downtown Studio').slice(0, 26);
      break;
    }
    case 'ps2': {
      const starsMatch = p.match(/\b([1-5])\s*star/i);
      if (starsMatch) spec.stars = parseInt(starsMatch[1], 10);
      const parts = p.split(/[,.\-—]/).map((s) => s.trim()).filter(Boolean);
      spec.title = (parts[0] || 'MISSION PASSED').toUpperCase().slice(0, 16);
      spec.sub = (parts[1] || p).slice(0, 26);
      break;
    }
    case 'sims': {
      spec.lines = splitShortLines(p, 19, 2);
      break;
    }
    case 'roblox': {
      const words = p.split(/\s+/).filter(Boolean);
      if (words.length >= 3) {
        spec.lines = [
          words.slice(0, 2).join(' ').slice(0, 14),
          words.slice(2, 4).join(' ').slice(0, 14),
          words[words.length - 1].toUpperCase().slice(0, 8),
        ];
      } else {
        spec.lines = splitShortLines(p, 8, 3);
      }
      break;
    }
    case 'anthropic': {
      spec.title = p.slice(0, 16);
      break;
    }
    case 'vox': {
      const lines = splitShortLines(p, 16, 2);
      spec.title = lines;
      const words = lines.join(' ').split(/\s+/).filter((w) => w.length >= 3);
      spec.highlight = words[words.length - 1] || lines[0].split(' ')[0] || '';
      break;
    }
    case 'low-poly': {
      spec.lines = splitShortLines(p, 26, 2);
      spec.snow = !/\b(summer|sun|no snow|warm)\b/i.test(p);
      break;
    }
    case 'minecraft': {
      const lines = splitShortLines(p, 16, 2);
      if (lines[1]) lines[1] = lines[1].slice(0, 9);
      spec.lines = lines;
      break;
    }
    case 'kurzgesagt': {
      spec.lines = splitShortLines(p, 30, 3);
      spec.tag = (p.split(/\s+/).slice(-3).join(' ') || 'Scale of space').slice(0, 18);
      break;
    }
    case 'dan-koe':
    case 'minimalistic-graphics': {
      spec.lines = splitShortLines(p, 30, 2);
      spec.light = /\b(light|white)\b/i.test(p);
      break;
    }
    case 'breakdown': {
      spec.title = p.split(/\s+/).slice(0, 2).join(' ').slice(0, 18) || 'Device';
      break;
    }
  }
  return spec;
}
