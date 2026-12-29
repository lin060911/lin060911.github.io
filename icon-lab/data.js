/* 背景图标候选数据：来自本地 Font Awesome 6 Free Solid */
window.ICON_LAB_SCENES = [
    {
        id: 'aurora', name: '极光', en: 'AURORA', current: 'rainbow',
        accent: '#2fe08c', grad: ['#020711', '#2fe08c', '#27a7e8', '#c8ffe4'],
        candidates: ['rainbow', 'meteor', 'wand-sparkles', 'star', 'cloud-sun', 'bolt-lightning', 'snowflake']
    },
    {
        id: 'nebula', name: '星云', en: 'NEBULA', current: 'star',
        accent: '#b06bff', grad: ['#05030f', '#5b2be0', '#e03a8a', '#3ab7ff'],
        candidates: ['star', 'meteor', 'atom', 'hurricane', 'arrows-spin', 'circle-nodes', 'tornado']
    },
    {
        id: 'moon', name: '月夜', en: 'MOON', current: 'cloud-moon',
        accent: '#a0baee', grad: ['#040918', '#3f6fe0', '#7fa8ff', '#fff3d6'],
        candidates: ['cloud-moon', 'moon', 'cloud-moon-rain', 'star-and-crescent', 'water', 'mountain', 'cloud-sun']
    },
    {
        id: 'lava', name: '熔岩', en: 'LAVA', current: 'fire',
        accent: '#ffb347', grad: ['#0d0504', '#ff4d00', '#ffd24a', '#3a1208'],
        candidates: ['fire', 'volcano', 'fire-flame-curved', 'fire-flame-simple', 'fire-burner', 'bolt-lightning', 'mountain']
    },
    {
        id: 'ocean', name: '深海', en: 'OCEAN', current: 'water',
        accent: '#4fd2ff', grad: ['#01101f', '#0a4a6b', '#1686a8', '#c8fbff'],
        candidates: ['water', 'water-ladder', 'fish', 'fish-fins', 'anchor', 'sailboat', 'glass-water']
    },
    {
        id: 'ripple', name: '波纹', en: 'RIPPLE', current: 'droplet',
        accent: '#4fd2ff', grad: ['#072c3d', '#17657f', '#4fb4cb', '#f0fdff'],
        candidates: ['droplet', 'wave-square', 'water', 'swimmer', 'glass-water', 'hand-holding-water', 'circle-dot']
    },
    {
        id: 'silk', name: '丝绸', en: 'SILK', current: 'feather-pointed',
        accent: '#eac186', grad: ['#1a0b10', '#6b2a24', '#d98a3a', '#e2555f', '#ffd9a0'],
        candidates: ['feather-pointed', 'ribbon', 'feather', 'wind', 'layer-group', 'fill-drip', 'wave-square']
    },
    {
        id: 'fog', name: '烟雾', en: 'FOG', current: 'smog',
        accent: '#9ca8ee', grad: ['#050814', '#6b7cf0'],
        candidates: ['smog', 'cloud', 'cloud-meatball', 'wind', 'smoking', 'cloud-showers-heavy', 'spray-can']
    },
    {
        id: 'bokeh', name: '浮光', en: 'BOKEH', current: 'wand-magic-sparkles',
        accent: '#ffb347', grad: ['#07060f', '#ff9a5c', '#ff5c8a', '#5ca8ff', '#ffd76a'],
        candidates: ['wand-magic-sparkles', 'arrows-to-dot', 'circle-dot', 'circle-notch', 'braille', 'hand-sparkles', 'lightbulb']
    },
    {
        id: 'kaleido', name: '万花筒', en: 'KALEIDO', current: 'gem',
        accent: '#ff7ac8', grad: ['#08031a', '#ff2f7e', '#2ee6ff', '#ffd166'],
        candidates: ['gem', 'fan', 'shapes', 'dice-d20', 'star-of-life', 'atom', 'yin-yang']
    },
    {
        id: 'ink', name: '水墨', en: 'INK', current: 'brush',
        accent: '#e0704f', grad: ['#ece5d6', '#16181c', '#8d8a84', '#b63a2b'],
        candidates: ['brush', 'pen-nib', 'pen-fancy', 'feather-pointed', 'fill-drip', 'stamp', 'scroll']
    },
    {
        id: 'latent', name: '隐现·噪点', en: 'LATENT DITHER', current: 'braille',
        accent: '#7c8cff', grad: ['#050817', '#0e1740', '#4f6bff', '#7a5cff', '#e070f0'],
        candidates: ['braille', 'qrcode', 'border-all', 'table-cells', 'grip', 'arrows-to-dot', 'barcode']
    },
    {
        id: 'latentsoft', name: '隐现·柔光', en: 'LATENT SOFT', current: 'wind',
        accent: '#c49bff', grad: ['#0a0618', '#1a1038', '#ff7ac8', '#6d5dfc', '#ff5c8a'],
        candidates: ['wind', 'braille', 'circle-notch', 'spa', 'wand-sparkles', 'cloud-sun', 'circle-half-stroke']
    },
    {
        id: 'papercut', name: '樱', en: 'SAKURA', current: 'fan',
        accent: '#ffb27a', grad: ['#1d0f2e', '#2e1236', '#ffd9a0', '#ff8a5c'],
        candidates: ['fan', 'spa', 'clover', 'tree', 'sprout', 'leaf', 'cloud-sun']
    },
    {
        id: 'contour', name: '等高线', en: 'CONTOUR', current: 'mountain',
        accent: '#5f8fa8', grad: ['#f7f6f3', '#141619', '#8f959b', '#ecebe6'],
        candidates: ['mountain', 'mountain-sun', 'map', 'layer-group', 'chart-area', 'chart-line', 'route']
    },
    {
        id: 'opart', name: '欧普', en: 'OP ART', current: 'yin-yang',
        accent: '#f2efe6', grad: ['#f2f1ec', '#111214', '#c9c8c2', '#e6e4dd'],
        candidates: ['yin-yang', 'border-all', 'circle-half-stroke', 'grip-lines', 'wave-square', 'chess-board', 'table-cells']
    },
    {
        id: 'field', name: '磁场', en: 'FIELD', current: 'magnet',
        accent: '#4fd2ff', grad: ['#05060e', '#4fd2ff', '#eaffff', '#ff8a5c'],
        candidates: ['magnet', 'atom', 'circle-nodes', 'arrows-spin', 'bullseye', 'ring', 'radiation']
    },
    {
        id: 'halftone', name: '半调', en: 'HALFTONE', current: 'circle-dot',
        accent: '#ef6a45', grad: ['#f1ebdc', '#15161a', '#ef6a45', '#fff7e8'],
        candidates: ['circle-dot', 'braille', 'dot-circle', 'border-all', 'arrows-to-dot', 'grip', 'table-cells']
    },
    {
        id: 'plexus', name: '脉络', en: 'PLEXUS', current: 'network-wired',
        accent: '#46c8ff', grad: ['#060a18', '#46c8ff', '#e8f6ff', '#7a6bff'],
        candidates: ['network-wired', 'share-nodes', 'circle-nodes', 'sitemap', 'project-diagram', 'atom', 'diagram-project']
    },
    {
        id: 'blackhole', name: '黑洞', en: 'BLACK HOLE', current: 'compact-disc',
        accent: '#ffb347', grad: ['#03040b', '#ff9a3c', '#fff1d6', '#6f8cff'],
        candidates: ['compact-disc', 'circle-notch', 'ring', 'arrows-spin', 'bullseye', 'circle-half-stroke', 'circle-dot']
    },
    {
        id: 'giants', name: '巨行星', en: 'GIANTS', current: 'globe',
        accent: '#e6cf9e', grad: ['#05060e', '#e6cf9e', '#d48752', '#fff4dd'],
        candidates: ['globe', 'earth-americas', 'earth-asia', 'meteor', 'satellite', 'ring', 'star']
    },
    {
        id: 'lunar', name: '月相', en: 'LUNAR PHASE', current: 'moon',
        accent: '#a9c2e8', grad: ['#04060f', '#dfe6f3', '#ffffff', '#7c9be0'],
        candidates: ['moon', 'circle-half-stroke', 'circle-notch', 'star-and-crescent', 'cloud-moon', 'ring', 'star']
    },
    {
        id: 'bluemarble', name: '蓝星', en: 'BLUE PLANET', current: 'earth-americas',
        accent: '#68b8ff', grad: ['#030712', '#7cc2ff', '#2f6fd8', '#e8f6ff'],
        candidates: ['earth-americas', 'globe', 'earth-asia', 'earth-europe', 'water', 'cloud', 'satellite']
    }
];
