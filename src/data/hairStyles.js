// src/data/hairStyles.js — 20 curated men's hairstyle presets

export const HAIR_STYLES = [
  // ── Mens Styles ─────────────────────────────────────────────
  {
    id: 'two-block',
    name: 'Two Block Cut',
    category: 'Men',
    description: 'Classic Korean K-Pop style, disconnected undercut with heavy top',
    prompt: 'Korean two block haircut, thick volume on top, parted fringe, extremely realistic, highly detailed, photorealistic mens hairstyle, 8k',
    thumbnail: '/assets/thumbnails/two_block.png',
    defaultColor: '#1a0e08',
  },
  {
    id: 'comma-hair',
    name: 'Comma Hair (쉼표머리)',
    category: 'Men',
    description: 'Elegant front fringe curving inward like a comma',
    prompt: 'Korean comma hairstyle for men, front fringe curved inwards, textured layers, extremely realistic, highly detailed photo, 8k',
    thumbnail: '/assets/thumbnails/comma_hair.png',
    defaultColor: '#2c1810',
  },
  {
    id: 'mid-fade',
    name: 'Mid Fade + Crop',
    category: 'Men',
    description: 'Clean mid skin fade, short textured crop on top',
    prompt: 'mid skin fade haircut with short textured crop top, elegant barber style, highly realistic, 8k resolution',
    thumbnail: '/assets/thumbnails/mid_fade.png',
    defaultColor: '#1a0e08',
  },
  {
    id: 'curly-fade',
    name: 'Curly Top Fade',
    category: 'Men',
    description: 'Natural curly top with a clean fade on the sides',
    prompt: 'mens curly hair top with a clean skin fade on the sides, natural defined curls, professional haircut, photorealistic 8k',
    thumbnail: '/assets/thumbnails/curly_fade.png',
    defaultColor: '#1a0e08',
  },

  // ── Womens Styles ─────────────────────────────────────────────
  {
    id: 'french-bob',
    name: 'French Bob',
    category: 'Women',
    description: 'Chic chin-length bob with a slight wave',
    prompt: 'womens trendy sleek french bob haircut, chin length with a slight beautiful wave, 8k photorealistic photography',
    thumbnail: '/assets/thumbnails/french_bob.png',
    defaultColor: '#2c1810',
  },
  {
    id: 'long-wavy',
    name: 'Long Beach Waves',
    category: 'Women',
    description: 'Luxurious, voluminous long hair with natural beach waves',
    prompt: 'womens long luxurious beach waves hairstyle, extremely voluminous flowing hair, natural movement, photorealistic 8k',
    thumbnail: '/assets/thumbnails/long_wavy.png',
    defaultColor: '#3d2010',
  },
  {
    id: 'pixie-cut',
    name: 'Modern Pixie Cut',
    category: 'Women',
    description: 'Sharp, elegant and highly textured short pixie cut',
    prompt: 'womens sharp modern pixie cut hairstyle, short textured layers, highly elegant photography, realistic 8k',
    thumbnail: '/assets/thumbnails/pixie_cut.png',
    defaultColor: '#12121e',
  },
  {
    id: 'curtain-bangs',
    name: 'Layered Curtain Bangs',
    category: 'Women',
    description: 'Medium length layers with elegant curtain bangs framing the face',
    prompt: 'womens beautiful layered haircut with elegant curtain bangs framing the face, trendy seoul fashion, 8k realistic',
    thumbnail: '/assets/thumbnails/long_wavy.png',
    defaultColor: '#1a0e08',
  }
];

export const CATEGORIES = ['Men', 'Women'];

export const HAIR_COLORS = [
  { name: 'Jet Black',    hex: '#0a0604', pantone: 'Natural Black' },
  { name: 'Dark Brown',   hex: '#2c1810', pantone: 'Espresso' },
  { name: 'Brown',        hex: '#6b3a2a', pantone: 'Walnut' },
  { name: 'Auburn',       hex: '#8b3a1a', pantone: 'Auburn' },
  { name: 'Caramel',      hex: '#c67c3a', pantone: 'Caramel' },
  { name: 'Honey Blonde', hex: '#d4a56a', pantone: 'Golden' },
  { name: 'Platinum',     hex: '#c8c0b0', pantone: 'Platinum' },
  { name: 'Salt & Pepper',hex: '#888890', pantone: 'Grey Mix' },
  { name: 'Burgundy',     hex: '#6b1a2a', pantone: 'Burgundy' },
  { name: 'Blue Black',   hex: '#12121e', pantone: 'Blue Black' },
];
