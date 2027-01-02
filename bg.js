/* ============================================================
   背景效果切换（新版）
   - 桌面 / 系统主题：跟随系统（auto）自动切换浅色 / 深色
   - 纯色玻璃：浅色 / 深色
   - 动态背景：直接读取 bg-lab/scenes.js（来自 WEBGL 项目）
       · 主面板保留常用快捷项：极光 / 丝绸 / 烟雾 / 月夜 / 隐现
       · 「更多」打开右侧抽屉，可选全部 26 套 Bg-Lab 动态背景（WebGL + Canvas2D）
   - 「自定义图片」：本地图片作为封面背景，压缩后存 localStorage('navBgImage')
   - 选择结果保存在 localStorage('navBgScene')；
     「跟随系统」保存 'auto'，实际场景随系统外观变化
   - 每套动态背景拥有各自的预设配色，并可自定义颜色；
     状态保存在 localStorage('navBgLabPalettes')
   ============================================================ */
(function initNavBackground() {
    'use strict';

    var STORAGE_KEY = 'navBgScene';
    var PALETTE_KEY = 'navBgLabPalettes';
    var IMAGE_KEY = 'navBgImage';
    var IMAGE_POS_KEY = 'navBgImagePos';
    var IMAGE_ZOOM_MIN = 1;
    var IMAGE_ZOOM_MAX = 4;
    var IMAGE_ZOOM_SPEED = 0.0018;
    var QUICK_LAB_SCENES = ['aurora', 'silk', 'fog', 'moon', 'latent'];
    var HEX_RE = /^#[0-9a-f]{6}$/i;

    /* 「更多」列表里的符号：与主面板背景选项保持同一套视觉语言 */
    var SCENE_ICONS = {
        aurora: 'fa-rainbow',
        nebula: 'fa-hurricane',
        moon: 'fa-moon',
        lava: 'fa-fire',
        ocean: 'fa-fish-fins',
        silk: 'fa-ribbon',
        fog: 'fa-smog',
        kaleido: 'fa-dice-d20',
        ink: 'fa-scroll',
        latent: 'fa-braille',
        latentsoft: 'fa-wind',
        sakura: 'fa-cloud-sun',
        contour: 'fa-mountain',
        opart: 'fa-chess-board',
        field: 'fa-magnet',
        halftone: 'fa-grip',
        plexus: 'fa-circle-nodes',
        blackhole: 'fa-bullseye',
        giants: 'fa-globe',
        lunar: 'fa-moon',
        bluemarble: 'fa-earth-americas',
        glitch: 'fa-bolt',
        soapfilm: 'fa-droplet',
        ledmatrix: 'fa-table-cells',
        dotrepel: 'fa-circle-dot',
        checker: 'fa-border-all'
    };

    var ELEMENT_VARS = [
        '--primary-color', '--primary-light', '--primary-gradient', '--ring',
        '--title-gradient', '--accent-shadow', '--accent-shadow-strong',
        '--accent-soft', '--accent-soft-strong'
    ];

    /* 场景名称（资源尚未按需加载时也能用于选项状态显示） */
    var LAB_NAMES = {
        aurora: '极光', nebula: '星云', moon: '月夜', lava: '熔岩', ocean: '深海',
        silk: '丝绸', fog: '烟雾', kaleido: '万花筒', ink: '水墨',
        latent: '隐现·噪点', latentsoft: '隐现·柔光', sakura: '樱',
        contour: '等高线', opart: '欧普', field: '磁场', halftone: '半调',
        plexus: '脉络', blackhole: '黑洞', giants: '巨行星', lunar: '月相',
        bluemarble: '蓝星', glitch: '故障', soapfilm: '浮膜',
        ledmatrix: '晶点', dotrepel: '点阵', checker: '棋盘'
    };

    function ready(fn) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
        else fn();
    }

    function pad2(n) { return (n < 10 ? '0' : '') + n; }

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    ready(function () {
        var body = document.body;
        var canvas = document.getElementById('bgCanvas');
        var toggle = document.getElementById('bgToggle');
        var panel = document.getElementById('bgPanel');
        var options = Array.prototype.slice.call(document.querySelectorAll('.bg-option'));
        if (!canvas || !toggle || !panel || !options.length) return;

        var paletteBox = document.getElementById('bgPalette');
        var palettePresetsEl = document.getElementById('bgPalettePresets');
        var paletteCustomEl = document.getElementById('bgPaletteCustom');
        var paletteNoteEl = paletteBox ? paletteBox.querySelector('.bg-palette-note') : null;
        var customInputsEl = document.getElementById('bgCustomInputs');
        var paletteInputs = [];
        var paletteInputsScene = null;
        var paletteChipsScene = null;

        var imageLayer = document.getElementById('bgImage');
        var imagePanel = document.getElementById('bgImagePanel');
        var imagePreview = document.getElementById('bgImagePreview');
        var imageZoomBadge = document.getElementById('bgImageZoom');
        var imagePick = document.getElementById('bgImagePick');
        var imageCenter = document.getElementById('bgImageCenter');
        var imageClear = document.getElementById('bgImageClear');
        var imageInput = document.getElementById('bgImageInput');

        var moreOption = document.getElementById('bgMoreOption');
        var moreCurrentEl = document.getElementById('bgMoreCurrent');

        /* 「更多」抽屉 */
        var drawerOverlay = document.getElementById('bgDrawerOverlay');
        var drawer = document.getElementById('bgDrawer');
        var drawerClose = document.getElementById('bgDrawerClose');
        var drawerDone = document.getElementById('bgDrawerDone');
        var drawerList = document.getElementById('bgDrawerList');
        var drawerCountEl = document.getElementById('bgDrawerCount');
        var previewCanvas = document.getElementById('bgDrawerPreview');
        var previewIndexEl = document.getElementById('bgPreviewIndex');
        var previewNameEl = document.getElementById('bgPreviewName');
        var previewEnEl = document.getElementById('bgPreviewEn');
        var previewDescEl = document.getElementById('bgPreviewDesc');
        var previewTagsEl = document.getElementById('bgPreviewTags');
        var previewSwatchesEl = document.getElementById('bgPreviewSwatches');
        var stageEl = document.getElementById('bgDrawerStage');
        var noticeEl = document.getElementById('bgStageNotice');
        var noticeIconEl = document.getElementById('bgStageNoticeIcon');
        var noticeTitleEl = document.getElementById('bgStageNoticeTitle');
        var noticeSubEl = document.getElementById('bgStageNoticeSub');

        /* ---------- 场景数据（按需加载，见 ensureLabReady） ---------- */
        var labScenes = [];
        var labById = {};
        var labIndexById = {};
        var labReady = false;
        var labLoadingPromise = null;
        var scriptPromises = {};
        var texturePromises = {};
        var textureStates = {};
        var previewTextureMap = null;
        var previewTexturePromise = null;
        var previewTextureState = 'idle'; // idle | loading | ready | error
        var previewSceneVariants = {};
        var applyToken = 0;
        var renderer = null;
        var previewRenderer = null;
        var previewRendererTried = false;
        var drawerOpen = false;
        var drawerToken = 0;
        var drawerActiveScene = null;
        var lastDrawerScene = null;

        var current = 'none';   // 实际应用的场景（auto 已解析为 none / dark）
        var mode = 'none';      // 用户选中的模式，可包含 'auto'

        var darkMq = null;
        try { darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null; } catch (e) { darkMq = null; }

        function systemDark() { return !!(darkMq && darkMq.matches); }
        function isLabScene(id) { return Object.prototype.hasOwnProperty.call(labById, id); }
        function isKnownLabScene(id) { return Object.prototype.hasOwnProperty.call(SCENE_ICONS, id); }
        function isExtraLabScene(id) { return isKnownLabScene(id) && QUICK_LAB_SCENES.indexOf(id) < 0; }
        function labName(id) { return (labById[id] && labById[id].name) || LAB_NAMES[id] || id; }
        function isHex(value) { return HEX_RE.test(String(value || '')); }

        function normalizeMode(value) {
            var v = String(value || '');
            if (v === 'auto' || v === 'none' || v === 'dark' || v === 'image') return v;
            if (isKnownLabScene(v)) return v;
            return 'none';
        }

        /* ---------- 按需加载 Bg-Lab 资源 ---------- */
        var TEXTURE_SCRIPTS = {
            lunar: ['bg-lab/moon-texture.js'],
            giants: ['bg-lab/planet-textures.js'],
            bluemarble: ['bg-lab/astro-textures.js']
        };
        var PREVIEW_TEXTURE_SCRIPT = 'bg-lab/texture-previews.js';
        /* 仅用于提示文案：贴图包体积（gzip 前的大致体积） */
        var TEXTURE_SIZES = {
            lunar: '约 280 KB',
            giants: '约 110 KB',
            bluemarble: '约 2.2 MB'
        };

        function loadScript(src) {
            if (scriptPromises[src]) return scriptPromises[src];
            scriptPromises[src] = new Promise(function (resolve, reject) {
                var s = document.createElement('script');
                s.src = src;
                s.async = true;
                s.onload = function () { resolve(true); };
                s.onerror = function () {
                    delete scriptPromises[src];
                    if (s.parentNode) s.parentNode.removeChild(s);
                    reject(new Error('load failed: ' + src));
                };
                document.head.appendChild(s);
            });
            return scriptPromises[src];
        }

        function patchSceneTextures(sceneId) {
            var scene = labById[sceneId];
            if (!scene) return;
            if (sceneId === 'lunar') {
                if (window.MOON_TEXTURE_SRC) scene.textureSrc = window.MOON_TEXTURE_SRC;
            } else if (sceneId === 'giants') {
                if (!scene.textures) scene.textures = {};
                if (window.SATURN_TEXTURE_SRC) scene.textures.uSaturnTex = window.SATURN_TEXTURE_SRC;
                if (window.JUPITER_TEXTURE_SRC) scene.textures.uJupiterTex = window.JUPITER_TEXTURE_SRC;
            } else if (sceneId === 'bluemarble') {
                if (!scene.textures) scene.textures = {};
                if (window.EARTH_DAY_TEX_SRC) scene.textures.uEarthDayTex = window.EARTH_DAY_TEX_SRC;
                if (window.EARTH_NIGHT_TEX_SRC) scene.textures.uEarthNightTex = window.EARTH_NIGHT_TEX_SRC;
                if (window.EARTH_CLOUDS_TEX_SRC) scene.textures.uEarthCloudsTex = window.EARTH_CLOUDS_TEX_SRC;
            }
        }

        function isTextureScene(sceneId) {
            return Object.prototype.hasOwnProperty.call(TEXTURE_SCRIPTS, sceneId);
        }

        function texturesReady(sceneId) {
            var scene = labById[sceneId];
            if (!isTextureScene(sceneId)) return true;
            if (!scene) return false;
            if (sceneId === 'lunar') return !!scene.textureSrc;
            if (sceneId === 'giants') return !!(scene.textures && scene.textures.uSaturnTex);
            if (sceneId === 'bluemarble') return !!(scene.textures && scene.textures.uEarthDayTex);
            return true;
        }

        /* 只有月相 / 巨行星 / 蓝星需要大体积贴图；
           浏览（悬停预览）时不下载，只有点选应用或恢复上次选择时才加载对应文件 */
        function ensureSceneTextures(sceneId) {
            var files = TEXTURE_SCRIPTS[sceneId];
            var scene = labById[sceneId];
            if (!files || !scene) return Promise.resolve(true);
            if (texturesReady(sceneId)) return Promise.resolve(true);
            if (texturePromises[sceneId]) return texturePromises[sceneId];
            textureStates[sceneId] = 'loading';
            var p = Promise.all(files.map(loadScript)).then(function () {
                patchSceneTextures(sceneId);
                if (!texturesReady(sceneId)) throw new Error('texture patch failed');
                textureStates[sceneId] = 'ready';
                return true;
            }).catch(function () {
                textureStates[sceneId] = 'error';
                return false;
            }).then(function (ok) {
                delete texturePromises[sceneId];
                /* 抽屉正开着且当前预览的就是这个场景：用加载结果刷新舞台（加载中 → 真实画面 / 失败提示） */
                if (drawerOpen && drawerActiveScene === sceneId) previewScene(sceneId);
                return ok;
            });
            texturePromises[sceneId] = p;
            return p;
        }

        /* 悬停预览用的压缩贴图：只有月相 / 巨行星 / 蓝星需要，
           首次打开「更多」抽屉时随背景场景一起加载，体积远小于高清贴图。 */
        function ensurePreviewTextures() {
            if (previewTextureMap) return Promise.resolve(true);
            if (previewTexturePromise) return previewTexturePromise;
            previewTextureState = 'loading';
            previewTexturePromise = loadScript(PREVIEW_TEXTURE_SCRIPT).then(function () {
                var map = window.RMLabTexturePreviews;
                if (!map || typeof map !== 'object') throw new Error('preview textures missing');
                previewTextureMap = map;
                previewTextureState = 'ready';
                return true;
            }).catch(function (err) {
                previewTextureState = 'error';
                previewTexturePromise = null;
                /* 校验失败时 loadScript 的缓存仍可能残留，清掉后下次打开抽屉可重试 */
                delete scriptPromises[PREVIEW_TEXTURE_SCRIPT];
                try { console.warn('[bg] 压缩预览贴图加载失败：' + (err && err.message ? err.message : err)); } catch (e) { /* ignore */ }
                return false;
            }).then(function (ok) {
                /* 当前停在贴图场景上：拿到压缩贴图后立刻替换占位，或更新失败提示 */
                if (drawerOpen && drawerActiveScene && isTextureScene(drawerActiveScene)) previewScene(drawerActiveScene);
                return ok;
            });
            return previewTexturePromise;
        }

        /* 为预览实例构建独立的场景副本：只替换贴图字段，着色器 / 配色 / step 仍共用原定义。
           这样主背景始终持有高清贴图，不被预览的低清贴图覆盖。 */
        function previewVariantFor(sceneId) {
            if (!previewTextureMap) return null;
            var base = labById[sceneId];
            var preview = previewTextureMap[sceneId];
            if (!base || !preview) return null;
            if (previewSceneVariants[sceneId]) return previewSceneVariants[sceneId];
            var variant = {};
            var key;
            for (key in base) {
                if (Object.prototype.hasOwnProperty.call(base, key)) variant[key] = base[key];
            }
            if (preview.textureSrc) variant.textureSrc = preview.textureSrc;
            if (preview.textures) {
                variant.textures = {};
                for (key in base.textures || {}) {
                    if (Object.prototype.hasOwnProperty.call(base.textures, key)) variant.textures[key] = base.textures[key] || '';
                }
                for (key in preview.textures) {
                    if (Object.prototype.hasOwnProperty.call(preview.textures, key) && preview.textures[key]) variant.textures[key] = preview.textures[key];
                }
            }
            previewSceneVariants[sceneId] = variant;
            return variant;
        }

        function ensureLabReady() {
            if (labReady) return Promise.resolve(true);
            if (labLoadingPromise) return labLoadingPromise;
            labLoadingPromise = loadScript('bg-lab/scenes.js')
                .then(function () { return loadScript('bg-lab-engine.js'); })
                .then(function () {
                    if (!window.RMLabBG || !window.RMLabBG.scenes) throw new Error('RMLabBG missing');
                    if (!window.RMLabBG.isSupported()) throw new Error('WebGL unsupported');
                    labScenes = window.RMLabBG.scenes.slice();
                    labById = {};
                    labIndexById = {};
                    labScenes.forEach(function (sc, idx) {
                        labById[sc.id] = sc;
                        labIndexById[sc.id] = idx;
                    });
                    paletteStates = loadPaletteStates();
                    if (drawerCountEl) drawerCountEl.textContent = String(labScenes.length);
                    if (!renderer) {
                        try { renderer = window.RMLabBG.create(canvas, { fps: 30 }); } catch (e) { renderer = null; }
                    }
                    if (!previewRenderer) previewRendererTried = false;
                    labReady = true;
                    return true;
                })
                .catch(function (err) {
                    try { console.warn('[bg] 背景资源加载失败：' + (err && err.message ? err.message : err)); } catch (e) { /* ignore */ }
                    labLoadingPromise = null;
                    return false;
                });
            return labLoadingPromise;
        }

        function resolveActual(m) {
            if (m === 'auto') return systemDark() ? 'dark' : 'none';
            return m;
        }

        /* ---------- 配色状态 ---------- */
        function normalizeColors(sceneId, list) {
            var scene = labById[sceneId];
            if (!scene || !scene.colors) return [];
            var base = (scene.palettes && scene.palettes[0] && scene.palettes[0].colors) || [];
            var out = [];
            for (var i = 0; i < scene.colors.length; i++) {
                var v = list && isHex(list[i]) ? String(list[i]).toLowerCase() : '';
                if (!isHex(v)) v = isHex(base[i]) ? String(base[i]).toLowerCase() : '#808080';
                out.push(v);
            }
            return out;
        }

        function defaultPaletteState(sceneId) {
            var scene = labById[sceneId];
            var base = (scene && scene.palettes && scene.palettes[0] && scene.palettes[0].colors) || [];
            return { index: 0, useCustom: false, custom: normalizeColors(sceneId, base) };
        }

        function loadPaletteStates() {
            var out = {};
            labScenes.forEach(function (sc) { out[sc.id] = defaultPaletteState(sc.id); });
            try {
                var raw = JSON.parse(localStorage.getItem(PALETTE_KEY));
                if (raw && typeof raw === 'object') {
                    labScenes.forEach(function (sc) {
                        var saved = raw[sc.id];
                        if (saved == null) return;
                        var st = out[sc.id];
                        if (typeof saved === 'number') {
                            st.index = clampInt(saved, 0, Math.max(0, (sc.palettes || []).length - 1));
                            return;
                        }
                        if (typeof saved === 'object') {
                            st.index = clampInt(saved.index, 0, Math.max(0, (sc.palettes || []).length - 1));
                            st.useCustom = !!saved.useCustom;
                            st.custom = normalizeColors(sc.id, saved.custom);
                        }
                    });
                }
            } catch (e) { /* ignore */ }
            return out;
        }

        var paletteStates = {};

        function savePaletteStates() {
            try { localStorage.setItem(PALETTE_KEY, JSON.stringify(paletteStates)); } catch (e) { /* ignore */ }
        }

        function clampInt(v, min, max) {
            var n = parseInt(v, 10);
            if (!isFinite(n)) n = min;
            return Math.min(max, Math.max(min, n));
        }

        function scenePalette(sceneId) {
            var scene = labById[sceneId];
            if (!scene || !scene.palettes || !scene.palettes.length) {
                return { name: '', colors: [], accent: (scene && scene.accent) || '#8fd8ff', light: !!(scene && scene.light) };
            }
            var st = paletteStates[sceneId];
            var idx = clampInt(st ? st.index : 0, 0, scene.palettes.length - 1);
            return scene.palettes[idx];
        }

        function paletteMeta(sceneId) {
            var scene = labById[sceneId];
            var p = scenePalette(sceneId);
            return {
                accent: p.accent || (scene && scene.accent) || '#8fd8ff',
                light: typeof p.light === 'boolean' ? p.light : !!(scene && scene.light)
            };
        }

        function activeColors(sceneId) {
            var scene = labById[sceneId];
            if (!scene) return [];
            var st = paletteStates[sceneId];
            if (st && st.useCustom) return normalizeColors(sceneId, st.custom);
            var p = scenePalette(sceneId);
            return p.colors ? p.colors.slice() : normalizeColors(sceneId, []);
        }

        function displayedColors(sceneId) {
            var scene = labById[sceneId];
            if (!scene) return [];
            var st = paletteStates[sceneId];
            if (st && st.useCustom) return normalizeColors(sceneId, st.custom);
            var p = scenePalette(sceneId);
            return p.colors ? p.colors.slice() : normalizeColors(sceneId, []);
        }

        /* 取一组配色里最适合做色卡的 3 个颜色（保证亮度与饱和度） */
        function pickSwatches(colors, fallback) {
            var scored = (colors || []).map(function (hex, i) {
                var rgb = hexToRgb(hex);
                var hsv = rgbToHsv(rgb[0], rgb[1], rgb[2]);
                var score = hsv[2] * (0.3 + hsv[1]) - (hsv[2] < 0.2 ? 0.7 : 0);
                return { hex: hex, i: i, score: score };
            });
            scored.sort(function (a, b) { return b.score - a.score; });
            var top = scored.slice(0, 3).sort(function (a, b) { return a.i - b.i; });
            var out = top.map(function (it) { return it.hex; });
            while (out.length < 3) out.push(fallback || '#ffffff');
            return out;
        }

        /* ---------- 颜色工具 ---------- */
        function clampNum(value, min, max) {
            return Math.min(max, Math.max(min, value));
        }

        function hexToRgb(hex) {
            var h = String(hex || '').replace('#', '');
            if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
            return [
                parseInt(h.slice(0, 2), 16) || 0,
                parseInt(h.slice(2, 4), 16) || 0,
                parseInt(h.slice(4, 6), 16) || 0
            ];
        }

        function rgbToHsv(r, g, b) {
            var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
            var s = mx > 0 ? d / mx : 0;
            if (d > 0) {
                if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
                else if (mx === g) h = ((b - r) / d + 2) * 60;
                else h = ((r - g) / d + 4) * 60;
            }
            return [h, s, mx];
        }

        function rgbToHsl(r, g, b) {
            var max = Math.max(r, g, b), min = Math.min(r, g, b);
            var h = 0, s = 0, l = (max + min) / 2;
            if (max !== min) {
                var d = max - min;
                s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
                if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
                else if (max === g) h = (b - r) / d + 2;
                else h = (r - g) / d + 4;
                h *= 60;
            }
            return [h, s * 100, l * 100];
        }

        function hslToHex(h, s, l) {
            h = ((h % 360) + 360) % 360;
            s = clampNum(s, 0, 100) / 100;
            l = clampNum(l, 0, 100) / 100;
            var c = (1 - Math.abs(2 * l - 1)) * s;
            var x = c * (1 - Math.abs((h / 60) % 2 - 1));
            var m = l - c / 2;
            var r = 0, g = 0, b = 0;
            if (h < 60) { r = c; g = x; }
            else if (h < 120) { r = x; g = c; }
            else if (h < 180) { g = c; b = x; }
            else if (h < 240) { g = x; b = c; }
            else if (h < 300) { r = x; b = c; }
            else { r = c; b = x; }
            function hex2(v) {
                var n = clampNum(Math.round((v + m) * 255), 0, 255);
                return (n < 16 ? '0' : '') + n.toString(16);
            }
            return '#' + hex2(r) + hex2(g) + hex2(b);
        }

        function hexToHsl(hex) {
            var rgb = hexToRgb(hex);
            return rgbToHsl(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
        }

        function tuneColor(hex, minL, maxL, maxS, lowMaxL, lowMinL) {
            var hsl = hexToHsl(hex);
            var chroma = (hsl[1] / 100) * (1 - Math.abs(2 * (hsl[2] / 100) - 1));
            var low = chroma < 0.12;
            var s = clampNum(low ? hsl[1] * 0.45 : hsl[1], 0, maxS == null ? 92 : maxS);
            var lo = low && lowMinL != null ? lowMinL : minL;
            var hi = low && lowMaxL != null ? lowMaxL : maxL;
            return hslToHex(hsl[0], s, clampNum(hsl[2], lo, hi));
        }

        function rgbaCss(hex, alpha) {
            var rgb = hexToRgb(hex);
            return 'rgba(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ', ' + alpha + ')';
        }

        function shiftLight(hex, dL, dS) {
            var hsl = hexToHsl(hex);
            return hslToHex(hsl[0], clampNum(hsl[1] + (dS || 0), 0, 100), clampNum(hsl[2] + (dL || 0), 0, 100));
        }

        /* 由强调色派生页面元素配色（按钮渐变 / 标题渐变 / 阴影 / 浅底） */
        function buildElementVars(main) {
            var g0 = tuneColor(main, 44, 56, 58, 52, 36);
            var gTop = shiftLight(g0, 5, -2);
            var gEnd = shiftLight(g0, -6, 0);
            var primary = tuneColor(main, 72, 88, 70);
            var primaryLight = tuneColor(main, 84, 94, 68);
            var soft = tuneColor(main, 64, 78, 70);
            var titleB = tuneColor(main, 82, 92, 58);
            var titleA = shiftLight(titleB, -4, 2);
            var titleC = shiftLight(titleB, 4, -8);
            return {
                '--primary-color': primary,
                '--primary-light': primaryLight,
                '--primary-gradient': 'linear-gradient(135deg, ' + gTop + ' 0%, ' + g0 + ' 52%, ' + gEnd + ' 100%)',
                '--ring': rgbaCss(primary, 0.32),
                '--title-gradient': 'linear-gradient(135deg, ' + titleA + ' 0%, ' + titleB + ' 52%, ' + titleC + ' 100%)',
                '--accent-shadow': rgbaCss(g0, 0.32),
                '--accent-shadow-strong': rgbaCss(g0, 0.48),
                '--accent-soft': rgbaCss(soft, 0.15),
                '--accent-soft-strong': rgbaCss(soft, 0.24)
            };
        }

        function clearElementTheme() {
            ELEMENT_VARS.forEach(function (name) {
                body.style.removeProperty(name);
            });
            body.classList.remove('light-scene');
        }

        function applyElementTheme(sceneId) {
            clearElementTheme();
            if (!isLabScene(sceneId)) return;
            var meta = paletteMeta(sceneId);
            body.classList.toggle('light-scene', !!meta.light);
            var vars = buildElementVars(meta.accent);
            ELEMENT_VARS.forEach(function (name) {
                if (vars[name]) body.style.setProperty(name, vars[name]);
            });
        }

        /* ---------- 面板选项同步 ---------- */
        function syncOptions() {
            var extra = isExtraLabScene(mode);
            var activeKey = mode === 'auto' ? 'auto' : (extra ? 'more' : mode);
            options.forEach(function (btn) {
                var key = btn.getAttribute('data-scene');
                var active = key === activeKey;
                btn.classList.toggle('active', active);
                if (btn.getAttribute('role') === 'menuitemradio') {
                    btn.setAttribute('aria-checked', active ? 'true' : 'false');
                }
            });
            if (moreOption) {
                moreOption.classList.toggle('has-current', extra);
                moreOption.title = extra ? ('当前：' + labName(mode) + ' · 点击浏览全部背景') : '浏览全部背景效果';
            }
            if (moreCurrentEl) moreCurrentEl.textContent = extra ? labName(mode) : '';
            var autoOption = options.filter(function (btn) { return btn.getAttribute('data-scene') === 'auto'; })[0];
            if (autoOption) {
                autoOption.title = mode === 'auto'
                    ? '跟随系统外观（当前系统：' + (systemDark() ? '深色' : '浅色') + '）'
                    : '跟随系统，自动切换浅色 / 深色';
            }
            toggle.classList.toggle('has-scene', current !== 'none');
        }

        /* ---------- 预设色系与自定义取色 ---------- */
        function colorLabels(scene) {
            if (scene.id === 'latent' || scene.id === 'latentsoft') {
                return ['底', '暗', '带', '色1', '色2', '色3', '色4', '色5', '色6'].slice(0, scene.colors.length);
            }
            var map = {
                uDeep: '底', uBg: '底', uDot: '点', uHot: '热',
                uBack: '暗', uFront: '带', uFog: '雾',
                uA: '主', uB: '辅', uC: '亮', uD: '次',
                uC1: '主', uC2: '辅', uC3: '亮', uC4: '高光'
            };
            return scene.colors.map(function (name, i) {
                return map[name] || ('色' + (i + 1));
            });
        }

        function buildPresetChips(kind, scene) {
            paletteChipsScene = kind;
            if (!palettePresetsEl) return;
            palettePresetsEl.innerHTML = '';
            (scene.palettes || []).forEach(function (preset, idx) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'bg-palette-chip';
                btn.dataset.palette = String(idx);
                btn.title = preset.name + (preset.light ? ' · 浅色画面' : '');
                btn.setAttribute('role', 'menuitemradio');
                btn.setAttribute('aria-checked', 'false');
                var sw = pickSwatches(preset.colors, preset.accent);
                btn.innerHTML = '<span class="bg-chip-dots" aria-hidden="true">'
                    + sw.map(function (c) { return '<i style="background:' + esc(c) + '"></i>'; }).join('')
                    + '</span><span class="bg-chip-name">' + esc(preset.name) + '</span>'
                    + '<i class="fas fa-check bg-chip-check"></i>';
                btn.addEventListener('click', function () {
                    if (current !== kind) return;
                    var st = paletteStates[kind];
                    if (!st) return;
                    st.index = idx;
                    st.useCustom = false;
                    st.custom = normalizeColors(kind, preset.colors);
                    savePaletteStates();
                    applyColorsToEngine();
                    applyElementTheme(kind);
                    syncPaletteUI();
                });
                palettePresetsEl.appendChild(btn);
            });
        }

        function buildCustomInputs(kind, scene) {
            paletteInputs = [];
            paletteInputsScene = kind;
            if (!customInputsEl) return;
            customInputsEl.innerHTML = '';
            var labels = colorLabels(scene);
            var colors = displayedColors(kind);
            for (var i = 0; i < scene.colors.length; i++) {
                (function (index) {
                    var label = document.createElement('label');
                    label.className = 'bg-color-field';
                    label.title = '自定义' + labels[index] + '色';
                    var labelText = document.createElement('span');
                    labelText.textContent = labels[index];
                    var input = document.createElement('input');
                    input.type = 'color';
                    input.id = 'paletteColor' + index;
                    input.value = colors[index] || '#808080';
                    input.setAttribute('aria-label', '自定义' + labels[index] + '色');
                    input.addEventListener('input', function () {
                        var value = String(input.value || '').toLowerCase();
                        if (!isHex(value)) return;
                        var st = paletteStates[kind];
                        if (!st) return;
                        var custom = normalizeColors(kind, st.custom);
                        custom[index] = value;
                        st.custom = custom;
                        st.useCustom = true;
                        savePaletteStates();
                        applyColorsToEngine();
                        applyElementTheme(kind);
                        syncPaletteUI(input);
                    });
                    label.appendChild(labelText);
                    label.appendChild(input);
                    customInputsEl.appendChild(label);
                    paletteInputs.push(input);
                })(i);
            }
        }

        if (paletteCustomEl) {
            paletteCustomEl.title = '自定义当前背景的配色';
            paletteCustomEl.addEventListener('click', function (e) {
                if (e.target.closest && e.target.closest('input')) return;
                if (!isLabScene(current)) return;
                var st = paletteStates[current];
                if (!st || st.useCustom) return;
                st.custom = displayedColors(current).slice();
                st.useCustom = true;
                savePaletteStates();
                applyColorsToEngine();
                applyElementTheme(current);
                syncPaletteUI();
            });
        }

        function applyColorsToEngine() {
            if (!renderer || !isLabScene(current)) return;
            try { renderer.setColors(activeColors(current)); } catch (e) { /* ignore */ }
        }

        function syncPaletteUI(skipInput) {
            var imageActive = current === 'image';
            if (imagePanel) imagePanel.classList.toggle('show', imageActive);
            if (imageLayer) imageLayer.classList.toggle('show', imageActive);
            panel.classList.toggle('has-image', imageActive);
            syncImageUI();
            if (!paletteBox) return;
            var lab = isLabScene(current);
            paletteBox.classList.toggle('show', lab);
            panel.classList.toggle('has-palette', lab);
            if (!lab) return;
            var scene = labById[current];
            var st = paletteStates[current];
            if (!scene || !st) return;
            if (paletteInputsScene !== current) buildCustomInputs(current, scene);
            if (paletteChipsScene !== current) buildPresetChips(current, scene);
            if (paletteNoteEl) paletteNoteEl.textContent = scene.name + ' · ' + (scene.palettes || []).length + ' 套配色';
            if (palettePresetsEl) {
                Array.prototype.forEach.call(palettePresetsEl.children, function (btn) {
                    var idx = parseInt(btn.dataset.palette, 10);
                    var active = !st.useCustom && st.index === idx;
                    btn.classList.toggle('active', active);
                    btn.setAttribute('aria-checked', active ? 'true' : 'false');
                });
            }
            var colors = displayedColors(current);
            paletteInputs.forEach(function (input, index) {
                if (!input || input === skipInput) return;
                if (colors[index] && input.value.toLowerCase() !== colors[index]) {
                    input.value = colors[index];
                }
            });
            if (paletteCustomEl) {
                paletteCustomEl.classList.toggle('active', !!st.useCustom);
            }
        }

        /* ---------- 「更多」抽屉与预览 ---------- */
        function buildDrawerList() {
            if (!drawerList) return;
            drawerList.innerHTML = '';
            var catCounts = {};
            labScenes.forEach(function (scene) {
                var key = scene.cat || '其他';
                catCounts[key] = (catCounts[key] || 0) + 1;
            });
            var lastCat = null;
            labScenes.forEach(function (scene) {
                var cat = scene.cat || '其他';
                if (cat !== lastCat) {
                    var head = document.createElement('div');
                    head.className = 'bg-group-head';
                    head.setAttribute('role', 'presentation');
                    head.dataset.cat = cat;
                    head.innerHTML = '<span class="bg-group-name">' + esc(cat) + '</span>'
                        + '<span class="bg-group-count">' + catCounts[cat] + ' 套</span>'
                        + '<span class="bg-group-line" aria-hidden="true"></span>';
                    drawerList.appendChild(head);
                    lastCat = cat;
                }
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'bg-card';
                btn.dataset.scene = scene.id;
                btn.dataset.cat = cat;
                btn.setAttribute('role', 'option');
                btn.setAttribute('aria-selected', 'false');
                btn.title = (scene.desc || scene.name) + (isTextureScene(scene.id) ? '（悬停显示压缩预览，点击应用时加载高清贴图）' : '');
                var icon = SCENE_ICONS[scene.id] || 'fa-circle-half-stroke';
                btn.innerHTML = '<span class="bg-card-symbol" aria-hidden="true"><i class="fas ' + icon + '"></i></span>'
                    + '<span class="bg-card-meta">'
                    + '<span class="bg-card-name">' + esc(scene.name) + '</span>'
                    + '<span class="bg-card-en">' + esc(scene.en || '') + '</span>'
                    + '</span>'
                    + '<i class="fas fa-circle-notch fa-spin bg-card-loading" aria-hidden="true"></i>'
                    + '<i class="fas fa-check bg-card-check" aria-hidden="true"></i>';
                btn.addEventListener('mouseenter', function () { previewScene(scene.id); });
                btn.addEventListener('focus', function () { previewScene(scene.id); });
                btn.addEventListener('click', function () { activateSceneFromDrawer(scene.id); });
                drawerList.appendChild(btn);
            });
        }

        function setCardLoading(sceneId, on) {
            if (!drawerList) return;
            Array.prototype.forEach.call(drawerList.children, function (card) {
                if (card.dataset && card.dataset.scene === sceneId) card.classList.toggle('is-loading', !!on);
            });
        }

        function clearCardLoading() {
            if (!drawerList) return;
            Array.prototype.forEach.call(drawerList.children, function (card) {
                card.classList.remove('is-loading');
            });
        }

        /* 抽屉卡片点选：
           - 普通场景：立即应用
           - 带真实贴图的场景（月相 / 巨行星 / 蓝星）：点击后才下载贴图，下载期间显示加载态，完成后自动应用 */
        function activateSceneFromDrawer(sceneId) {
            var scene = labById[sceneId];
            if (!scene) return;
            /* 每次点选都递增令牌：作废之前尚未完成的贴图加载回调（避免慢请求回来覆盖新选择） */
            var token = ++applyToken;
            clearCardLoading();
            if (isTextureScene(sceneId) && !texturesReady(sceneId)) {
                setCardLoading(sceneId, true);
                textureStates[sceneId] = 'loading';
                if (drawerOpen) previewScene(sceneId);
                ensureSceneTextures(sceneId).then(function (ok) {
                    setCardLoading(sceneId, false);
                    if (token !== applyToken) return;
                    if (!ok) {
                        if (typeof window.showToast === 'function') {
                            window.showToast('「' + scene.name + '」贴图加载失败，请检查网络后重试', 'warning');
                        }
                        return;
                    }
                    applyMode(sceneId, true);
                    if (drawerOpen && drawerActiveScene === sceneId) previewScene(sceneId);
                    markDrawerActive();
                    if (typeof window.showToast === 'function') {
                        window.showToast('已切换背景「' + scene.name + '」', 'success');
                    }
                });
                return;
            }
            applyMode(sceneId, true);
            previewScene(sceneId);
            markDrawerActive();
            if (typeof window.showToast === 'function') {
                window.showToast('已切换背景「' + scene.name + '」', 'success');
            }
        }

        function ensurePreviewRenderer() {
            if (previewRenderer || previewRendererTried || !previewCanvas) return;
            previewRendererTried = true;
            if (!window.RMLabBG || !window.RMLabBG.isSupported()) return;
            try { previewRenderer = window.RMLabBG.create(previewCanvas, { preview: true, fps: 24 }); } catch (e) { previewRenderer = null; }
        }

        function updatePreviewInfo(scene) {
            var idx = labIndexById[scene.id];
            if (previewIndexEl) previewIndexEl.textContent = pad2(idx + 1) + ' / ' + pad2(labScenes.length) + (scene.cat ? ' · ' + scene.cat : '');
            if (previewNameEl) previewNameEl.textContent = scene.name;
            if (previewEnEl) previewEnEl.textContent = scene.en || '';
            if (previewDescEl) previewDescEl.textContent = scene.desc || '';
            if (previewTagsEl) {
                previewTagsEl.innerHTML = (scene.tags || []).map(function (t) {
                    return '<span class="bg-preview-tag">' + esc(t) + '</span>';
                }).join('');
            }
            if (previewSwatchesEl) {
                var st = paletteStates[scene.id];
                var colors = activeColors(scene.id);
                var meta = paletteMeta(scene.id);
                var sw = pickSwatches(colors, meta.accent);
                previewSwatchesEl.innerHTML = sw.map(function (c) {
                    return '<i style="background:' + esc(c) + '"></i>';
                }).join('');
                if (st && st.useCustom) previewSwatchesEl.classList.add('custom');
                else previewSwatchesEl.classList.remove('custom');
            }
            if (previewCanvas) previewCanvas.style.setProperty('--preview-accent', paletteMeta(scene.id).accent);
            if (stageEl) stageEl.style.setProperty('--preview-accent', paletteMeta(scene.id).accent);
        }

        /* 贴图场景的预览舞台提示：
           preview（压缩预览）→ loading（点击后下载高清，预览保持播放）→ 成功 / error 可重试 */
        function updateStageNotice(sceneId) {
            if (!noticeEl) return;
            if (!isTextureScene(sceneId) || texturesReady(sceneId)) {
                clearStageNotice();
                return;
            }
            var size = (TEXTURE_SIZES[sceneId] || '').replace(/^约\s*/, '');
            var fullState = textureStates[sceneId];
            var hasPreview = !!previewVariantFor(sceneId);
            var state = '';
            var iconClass = 'fas ';
            var title = '';
            var sub = '';
            if (fullState === 'loading') {
                state = 'loading';
                iconClass += 'fa-circle-notch fa-spin';
                title = '正在加载高清贴图…';
                sub = '约 ' + size + ' · 加载完成后自动应用';
            } else if (fullState === 'error') {
                state = 'error';
                iconClass += 'fa-triangle-exclamation';
                title = '高清贴图加载失败 · 点击重试';
                sub = hasPreview ? '已保留压缩预览，可检查网络后重试' : '请检查网络后再次点击卡片重试';
            } else if (!hasPreview) {
                if (previewTextureState === 'error') {
                    state = 'preview-error';
                    iconClass += 'fa-triangle-exclamation';
                    title = '压缩预览暂不可用 · 点击加载高清';
                    sub = '仍可点击卡片加载高清贴图';
                } else {
                    state = 'preview-loading';
                    iconClass += 'fa-circle-notch fa-spin';
                    title = '正在准备压缩预览…';
                }
            } else {
                state = 'preview';
                iconClass += 'fa-wand-magic-sparkles';
                title = '压缩预览 · 点击加载高清';
                sub = '高清贴图约 ' + size;
            }
            if (noticeIconEl) noticeIconEl.className = iconClass;
            if (noticeTitleEl) noticeTitleEl.textContent = title;
            if (noticeSubEl) {
                noticeSubEl.textContent = sub;
                noticeSubEl.hidden = !sub;
            }
            if (stageEl) stageEl.setAttribute('data-notice', state);
            noticeEl.hidden = false;
        }

        function clearStageNotice() {
            if (noticeEl) noticeEl.hidden = true;
            if (stageEl) {
                stageEl.classList.remove('is-pending');
                stageEl.removeAttribute('data-notice');
            }
        }

        function previewScene(sceneId) {
            var scene = labById[sceneId];
            if (!scene) return;
            drawerActiveScene = sceneId;
            lastDrawerScene = sceneId;
            updatePreviewInfo(scene);
            if (drawerList) {
                Array.prototype.forEach.call(drawerList.querySelectorAll('.bg-card'), function (card) {
                    card.classList.toggle('previewing', card.dataset.scene === sceneId);
                });
            }
            ensurePreviewRenderer();
            if (isTextureScene(sceneId)) {
                /* 贴图场景一律用压缩副本做实时预览；高清贴图只供主背景使用。
                   压缩预览加载失败但高清已就绪时，才退回用高清画面做预览。 */
                var variant = previewVariantFor(sceneId);
                if (!variant && texturesReady(sceneId)) variant = scene;
                if (!variant) {
                    if (previewTextureState === 'idle') ensurePreviewTextures();
                    if (previewRenderer) {
                        try { previewRenderer.stop(); } catch (e) { /* ignore */ }
                    }
                    if (stageEl) stageEl.classList.add('is-pending');
                    updateStageNotice(sceneId);
                    return;
                }
                if (stageEl) stageEl.classList.remove('is-pending');
                if (previewRenderer) {
                    try { previewRenderer.startScene(variant, activeColors(sceneId)); } catch (e) { /* ignore */ }
                }
                updateStageNotice(sceneId);
                return;
            }
            clearStageNotice();
            if (previewRenderer) {
                try { previewRenderer.start(sceneId, activeColors(sceneId)); } catch (e) { /* ignore */ }
            }
        }

        function markDrawerActive() {
            if (!drawerList) return;
            var activeId = isKnownLabScene(mode) ? mode : '';
            Array.prototype.forEach.call(drawerList.children, function (card) {
                if (!card.dataset || !card.dataset.scene) return;
                var active = card.dataset.scene === activeId;
                card.classList.toggle('active', active);
                card.setAttribute('aria-selected', active ? 'true' : 'false');
            });
        }

        function startDrawerPreview() {
            var target = isLabScene(mode) ? mode : (lastDrawerScene || (labScenes[0] && labScenes[0].id));
            if (!target) return;
            requestAnimationFrame(function () {
                if (!drawerOpen) return;
                previewScene(target);
                if (previewRenderer) {
                    try { previewRenderer.resize(); } catch (e) { /* ignore */ }
                }
            });
        }

        function openDrawer() {
            if (drawerOpen || !drawerOverlay) return;
            drawerOpen = true;
            setPanelOpen(false);
            var token = ++drawerToken;
            drawerOverlay.classList.add('show');
            drawerOverlay.setAttribute('aria-hidden', 'false');
            body.classList.add('bg-drawer-open');
            /* 打开抽屉即并行准备三套压缩预览贴图（约 200 KB），不阻塞场景列表加载 */
            ensurePreviewTextures();
            setTimeout(function () {
                if (drawerOpen && token === drawerToken && drawerClose) {
                    try { drawerClose.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
                }
            }, 80);

            if (labReady) {
                if (drawerList && !drawerList.children.length) buildDrawerList();
                markDrawerActive();
                startDrawerPreview();
                return;
            }

            /* 首次打开「更多」时才加载 Bg-Lab 场景与引擎 */
            if (drawerList) {
                drawerList.innerHTML = '<div class="bg-drawer-loading"><i class="fas fa-circle-notch fa-spin" aria-hidden="true"></i><span>正在准备背景效果…</span></div>';
            }
            ensureLabReady().then(function (ok) {
                if (!drawerOpen || token !== drawerToken) return;
                if (!ok) {
                    if (drawerList) {
                        drawerList.innerHTML = '<div class="bg-drawer-loading is-error"><i class="fas fa-triangle-exclamation" aria-hidden="true"></i><span>背景资源加载失败，请检查网络后重试</span></div>';
                    }
                    return;
                }
                if (drawerList) buildDrawerList();
                markDrawerActive();
                startDrawerPreview();
            });
        }

        function closeDrawer() {
            if (!drawerOpen) return;
            drawerOpen = false;
            drawerToken++;
            drawerOverlay.classList.remove('show');
            drawerOverlay.setAttribute('aria-hidden', 'true');
            body.classList.remove('bg-drawer-open');
            if (previewRenderer) {
                try { previewRenderer.stop(); } catch (e) { /* ignore */ }
            }
            if (drawerList) {
                Array.prototype.forEach.call(drawerList.children, function (card) {
                    card.classList.remove('previewing');
                });
            }
        }

        if (drawerOverlay) {
            drawerOverlay.addEventListener('click', function (e) {
                if (e.target === drawerOverlay) closeDrawer();
            });
        }
        if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
        if (drawerDone) drawerDone.addEventListener('click', closeDrawer);

        /* ---------- 自定义图片背景（保持原有逻辑） ---------- */
        var imageData = readStoredImage();
        var imageStored = readStoredImageState();
        var imagePos = { x: imageStored.x, y: imageStored.y };
        var imageZoom = imageStored.zoom;
        var imageNatural = { w: 0, h: 0 };
        loadImageNatural(imageData);

        function readStoredImage() {
            try {
                var data = localStorage.getItem(IMAGE_KEY);
                if (data && /^data:image\//.test(data)) return data;
            } catch (e) { /* ignore */ }
            return null;
        }

        function clampImageZoom(value) {
            return Math.round(clampNum(value, IMAGE_ZOOM_MIN, IMAGE_ZOOM_MAX) * 10000) / 10000;
        }

        function clampImagePos(value) {
            return clampNum(Math.round(value * 10) / 10, 0, 100);
        }

        function readStoredImageState() {
            try {
                var raw = JSON.parse(localStorage.getItem(IMAGE_POS_KEY));
                if (raw && typeof raw.x === 'number' && typeof raw.y === 'number' && isFinite(raw.x) && isFinite(raw.y)) {
                    var z = typeof raw.zoom === 'number' && isFinite(raw.zoom) ? raw.zoom : IMAGE_ZOOM_MIN;
                    return { x: clampImagePos(raw.x), y: clampImagePos(raw.y), zoom: clampImageZoom(z) };
                }
            } catch (e) { /* ignore */ }
            return { x: 50, y: 50, zoom: IMAGE_ZOOM_MIN };
        }

        function storeImagePos() {
            try {
                localStorage.setItem(IMAGE_POS_KEY, JSON.stringify({ x: imagePos.x, y: imagePos.y, zoom: imageZoom }));
            } catch (e) { /* ignore */ }
        }

        function toastMsg(msg, type) {
            if (typeof window.showToast === 'function') window.showToast(msg, type || 'info');
        }

        function applyImageSize(el, cw, ch) {
            if (!el) return;
            var nw = imageNatural.w, nh = imageNatural.h;
            if (!imageData || !nw || !nh || !(cw > 0) || !(ch > 0)) {
                el.style.removeProperty('background-size');
                return;
            }
            var scale = Math.max(cw / nw, ch / nh) * imageZoom;
            el.style.backgroundSize = Math.round(nw * scale) + 'px ' + Math.round(nh * scale) + 'px';
        }

        function applyImagePos() {
            var pos = imagePos.x + '% ' + imagePos.y + '%';
            if (imageLayer) {
                imageLayer.style.backgroundPosition = pos;
                applyImageSize(imageLayer, window.innerWidth || 1, window.innerHeight || 1);
            }
            if (imagePreview) {
                imagePreview.style.backgroundPosition = pos;
                var rect = imagePreview.getBoundingClientRect();
                applyImageSize(imagePreview, rect.width, rect.height);
            }
            if (imageZoomBadge) {
                var zoomed = !!imageData && imageZoom > IMAGE_ZOOM_MIN + 0.001;
                imageZoomBadge.textContent = Math.round(imageZoom * 100) + '%';
                imageZoomBadge.classList.toggle('show', zoomed);
            }
            if (imageCenter) {
                imageCenter.disabled = !imageData || (imagePos.x === 50 && imagePos.y === 50);
            }
        }

        function setImagePos(x, y, persist) {
            imagePos.x = clampImagePos(x);
            imagePos.y = clampImagePos(y);
            applyImagePos();
            if (persist) storeImagePos();
        }

        function normalizeWheelDelta(e) {
            var dy = e.deltaY || 0;
            if (e.deltaMode === 1) dy *= 16;
            else if (e.deltaMode === 2) dy *= 100;
            return dy;
        }

        function zoomImageBy(deltaY) {
            if (!imageData || !deltaY) return;
            var next = clampImageZoom(imageZoom * Math.exp(-deltaY * IMAGE_ZOOM_SPEED));
            if (Math.abs(next - imageZoom) < 0.00005) return;
            imageZoom = next;
            applyImagePos();
            storeImagePos();
            body.classList.add('img-recent');
        }

        function loadImageNatural(data) {
            imageNatural = { w: 0, h: 0 };
            if (!data) return;
            var probe = new Image();
            probe.onload = function () {
                if (imageData !== data) return;
                imageNatural = { w: probe.naturalWidth || probe.width || 0, h: probe.naturalHeight || probe.height || 0 };
                applyImagePos();
            };
            probe.src = data;
        }

        function syncPreviewSize() {
            if (!imagePreview) return;
            if (!imageData || !imagePreview.parentElement) {
                imagePreview.style.removeProperty('width');
                imagePreview.style.removeProperty('height');
                return;
            }
            var col = imagePreview.parentElement;
            var cs = window.getComputedStyle(col);
            var avail = col.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
            if (!(avail > 0)) return;
            var ar = (window.innerWidth || 1) / Math.max(1, window.innerHeight || 1);
            var maxH = 190;
            var w = avail;
            var h = w / ar;
            if (h > maxH) {
                h = maxH;
                w = h * ar;
            }
            w = Math.min(avail, Math.max(76, Math.round(w)));
            h = Math.max(54, Math.round(h));
            imagePreview.style.width = w + 'px';
            imagePreview.style.height = h + 'px';
        }

        function syncImageUI() {
            if (imageLayer) {
                if (imageData) imageLayer.style.backgroundImage = 'url("' + imageData + '")';
                else imageLayer.style.removeProperty('background-image');
            }
            if (imagePreview) {
                if (imageData) {
                    imagePreview.style.backgroundImage = 'url("' + imageData + '")';
                    imagePreview.classList.add('has-image');
                } else {
                    imagePreview.style.removeProperty('background-image');
                    imagePreview.classList.remove('has-image');
                }
                imagePreview.title = imageData ? '拖动调整位置，滚轮缩放截取大小，方向键微调' : '点击选择图片';
                imagePreview.setAttribute('aria-label', imageData ? '拖动调整背景图显示位置，滚轮缩放截取大小，方向键微调' : '点击选择图片');
            }
            if (imageClear) imageClear.disabled = !imageData;
            syncPreviewSize();
            applyImagePos();
        }

        function saveImageData(data) {
            try {
                if (data) localStorage.setItem(IMAGE_KEY, data);
                else {
                    localStorage.removeItem(IMAGE_KEY);
                    localStorage.removeItem(IMAGE_POS_KEY);
                }
            } catch (e) {
                toastMsg('图片体积过大，无法保存到浏览器', 'error');
                return false;
            }
            imageData = data || null;
            if (!imageData) {
                imagePos = { x: 50, y: 50 };
                imageZoom = IMAGE_ZOOM_MIN;
            }
            loadImageNatural(imageData);
            syncImageUI();
            return true;
        }

        function encodeImageFile(img) {
            var w = img.naturalWidth || img.width;
            var h = img.naturalHeight || img.height;
            if (!w || !h) throw new Error('empty image');
            var scale = Math.min(1, 1920 / Math.max(w, h));
            var quality = 0.86;
            var c = document.createElement('canvas');
            var ctx = c.getContext('2d');
            if (!ctx) throw new Error('no canvas context');
            var data = '';
            for (var i = 0; i < 6; i++) {
                var cw = Math.max(1, Math.round(w * scale));
                var ch = Math.max(1, Math.round(h * scale));
                if (c.width !== cw) c.width = cw;
                if (c.height !== ch) c.height = ch;
                ctx.fillStyle = '#0b1020';
                ctx.fillRect(0, 0, cw, ch);
                ctx.drawImage(img, 0, 0, cw, ch);
                data = c.toDataURL('image/jpeg', quality);
                if (data.length <= 2600000) break;
                scale *= 0.8;
                quality = Math.max(0.6, quality - 0.05);
            }
            return data;
        }

        function handleImageFile(file) {
            if (!file) return;
            if (!/^image\//.test(file.type || '')) {
                toastMsg('请选择图片文件', 'error');
                return;
            }
            if (file.size > 30 * 1024 * 1024) {
                toastMsg('图片不能超过 30MB', 'error');
                return;
            }
            var reader = new FileReader();
            reader.onerror = function () { toastMsg('读取图片失败', 'error'); };
            reader.onload = function () {
                var img = new Image();
                img.onerror = function () { toastMsg('无法识别该图片', 'error'); };
                img.onload = function () {
                    var data;
                    try { data = encodeImageFile(img); } catch (e) {
                        toastMsg('处理图片失败', 'error');
                        return;
                    }
                    imagePos = { x: 50, y: 50 };
                    imageZoom = IMAGE_ZOOM_MIN;
                    try { localStorage.removeItem(IMAGE_POS_KEY); } catch (e) { /* ignore */ }
                    if (saveImageData(data)) toastMsg('背景图片已更新', 'success');
                };
                img.src = String(reader.result || '');
            };
            reader.readAsDataURL(file);
        }

        function pickImage() {
            if (imageInput) imageInput.click();
        }

        if (imagePick) imagePick.addEventListener('click', pickImage);

        function previewOverflow() {
            var rect = imagePreview.getBoundingClientRect();
            var cw = rect.width || 1, ch = rect.height || 1;
            var nw = imageNatural.w, nh = imageNatural.h;
            if (!nw || !nh) return { ox: cw * 0.5, oy: ch * 0.5 };
            var scale = Math.max(cw / nw, ch / nh) * imageZoom;
            return { ox: nw * scale - cw, oy: nh * scale - ch };
        }

        function viewportOverflow() {
            var cw = window.innerWidth || 1, ch = window.innerHeight || 1;
            var nw = imageNatural.w, nh = imageNatural.h;
            if (!nw || !nh) return { ox: 0, oy: 0, known: false };
            var scale = Math.max(cw / nw, ch / nh) * imageZoom;
            return { ox: nw * scale - cw, oy: nh * scale - ch, known: true };
        }

        var IMAGE_PAN_EXCLUDE = 'a, button, input, textarea, select, option, label, summary, ' +
            '[contenteditable="true"], [role="button"], [role="menuitem"], [role="menuitemradio"], ' +
            '.bg-picker, .bg-drawer, .bg-drawer-overlay, .search-bar, .engine-menu, .search-suggestions, .suggestion-item, ' +
            '.website-card, .quick-site, .work-card, .custom-site, .tab, .category-tabs, ' +
            '.browse-toggle, .hero-brand, .directory, .context-menu, .modal, .modal-overlay, .add-modal, .toast';

        function isImagePanTarget(target) {
            if (current !== 'image' || !imageData || !target || !target.closest) return false;
            return !target.closest(IMAGE_PAN_EXCLUDE);
        }

        var imageDrag = null;

        if (imagePreview) {
            imagePreview.addEventListener('pointerdown', function (e) {
                if (!imageData) return;
                if (e.button != null && e.button !== 0) return;
                try { imagePreview.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
                imageDrag = {
                    id: e.pointerId,
                    sx: e.clientX,
                    sy: e.clientY,
                    ox: imagePos.x,
                    oy: imagePos.y,
                    range: previewOverflow()
                };
                try { imagePreview.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
                imagePreview.classList.add('dragging');
                body.classList.add('img-dragging');
                e.preventDefault();
            });
            imagePreview.addEventListener('pointermove', function (e) {
                if (!imageDrag || e.pointerId !== imageDrag.id) return;
                var dx = e.clientX - imageDrag.sx;
                var dy = e.clientY - imageDrag.sy;
                var range = imageDrag.range;
                var nx = range.ox > 1 ? imageDrag.ox - (dx / range.ox) * 100 : imageDrag.ox;
                var ny = range.oy > 1 ? imageDrag.oy - (dy / range.oy) * 100 : imageDrag.oy;
                setImagePos(nx, ny, false);
            });
            function endImageDrag(e) {
                if (!imageDrag || e.pointerId !== imageDrag.id) return;
                imageDrag = null;
                imagePreview.classList.remove('dragging');
                body.classList.remove('img-dragging');
                try { imagePreview.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
                storeImagePos();
            }
            imagePreview.addEventListener('pointerup', endImageDrag);
            imagePreview.addEventListener('pointercancel', endImageDrag);
            imagePreview.addEventListener('click', function () {
                if (!imageData) pickImage();
            });
            imagePreview.addEventListener('keydown', function (e) {
                if (imageData) return;
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    pickImage();
                }
            });
            imagePreview.addEventListener('wheel', function (e) {
                if (!imageData) return;
                var dy = normalizeWheelDelta(e);
                if (!dy) return;
                e.preventDefault();
                zoomImageBy(dy);
            }, { passive: false });
        }

        var pagePan = null;

        document.addEventListener('pointerdown', function (e) {
            if (e.button != null && e.button !== 0) return;
            if (!isImagePanTarget(e.target)) {
                if (current === 'image') body.classList.remove('img-recent');
                return;
            }
            if (e.target.closest && e.target.closest('.bg-image-preview')) return;
            var range = viewportOverflow();
            if (range.known && range.ox <= 1 && range.oy <= 1) {
                toastMsg('图片比例与屏幕一致，无需调整位置', 'info');
                body.classList.remove('img-recent');
                return;
            }
            pagePan = {
                id: e.pointerId,
                sx: e.clientX,
                sy: e.clientY,
                ox: imagePos.x,
                oy: imagePos.y,
                range: range,
                el: e.target,
                started: false
            };
        });

        document.addEventListener('pointermove', function (e) {
            if (!pagePan || e.pointerId !== pagePan.id) return;
            var dx = e.clientX - pagePan.sx;
            var dy = e.clientY - pagePan.sy;
            if (!pagePan.started) {
                if (Math.abs(dx) + Math.abs(dy) < 4) return;
                pagePan.started = true;
                body.classList.add('img-dragging');
                if (pagePan.el && pagePan.el.setPointerCapture) {
                    try { pagePan.el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
                }
            }
            var range = pagePan.range;
            var nx = range.ox > 1 ? pagePan.ox - (dx / range.ox) * 100 : pagePan.ox;
            var ny = range.oy > 1 ? pagePan.oy - (dy / range.oy) * 100 : pagePan.oy;
            setImagePos(nx, ny, false);
        });

        function endPagePan(e) {
            if (!pagePan || e.pointerId !== pagePan.id) return;
            var pan = pagePan;
            pagePan = null;
            body.classList.remove('img-dragging');
            if (pan.el && pan.el.releasePointerCapture) {
                try { pan.el.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
            }
            if (pan.started) {
                storeImagePos();
                body.classList.add('img-recent');
            }
        }
        document.addEventListener('pointerup', endPagePan);
        document.addEventListener('pointercancel', endPagePan);

        document.addEventListener('keydown', function (e) {
            if (current !== 'image' || !imageData) return;
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            var t = e.target;
            if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
            var engaged = panel.classList.contains('show') ||
                document.activeElement === imagePreview ||
                body.classList.contains('img-recent');
            if (!engaged) return;
            var step = e.shiftKey ? 10 : 2;
            var handled = true;
            if (e.key === 'ArrowLeft') setImagePos(imagePos.x - step, imagePos.y, true);
            else if (e.key === 'ArrowRight') setImagePos(imagePos.x + step, imagePos.y, true);
            else if (e.key === 'ArrowUp') setImagePos(imagePos.x, imagePos.y - step, true);
            else if (e.key === 'ArrowDown') setImagePos(imagePos.x, imagePos.y + step, true);
            else handled = false;
            if (handled) e.preventDefault();
        });

        document.addEventListener('wheel', function (e) {
            if (current !== 'image' || !imageData) return;
            var t = e.target;
            if (t && t.closest && (t.closest('.bg-image-preview') || t.closest('.bg-panel'))) return;
            if (!isImagePanTarget(t)) return;
            var engaged = panel.classList.contains('show') ||
                document.activeElement === imagePreview ||
                body.classList.contains('img-recent');
            if (!engaged) return;
            var dy = normalizeWheelDelta(e);
            if (!dy) return;
            e.preventDefault();
            zoomImageBy(dy);
        }, { passive: false });

        if (imageCenter) {
            imageCenter.addEventListener('click', function () {
                if (!imageData) return;
                setImagePos(50, 50, true);
            });
        }
        if (imageInput) {
            imageInput.addEventListener('change', function () {
                var file = imageInput.files && imageInput.files[0];
                if (file) handleImageFile(file);
                imageInput.value = '';
            });
        }
        if (imageClear) {
            imageClear.addEventListener('click', function () {
                if (!imageData) return;
                if (saveImageData(null)) toastMsg('已清除背景图片', 'info');
            });
        }

        /* ---------- 应用场景 ---------- */
        function syncTheme() {
            var dark = current === 'dark' || current === 'image' || isLabScene(current);
            body.classList.toggle('dark-mode', dark);
            try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) { /* ignore */ }
        }

        function applyResolved(name) {
            if (isLabScene(name)) {
                if (!renderer) return false;
                /* 贴图场景应已由点选 / 初始化流程加载好贴图，这里不再隐式触发下载 */
                /* 先显示画布再启动，保证引擎能读取到真实的视口尺寸 */
                canvas.style.display = 'block';
                var ok = false;
                try { ok = renderer.start(name, activeColors(name)); } catch (e) { ok = false; }
                if (!ok) {
                    canvas.style.display = 'none';
                    return false;
                }
                if (imageLayer) imageLayer.classList.remove('show');
                body.classList.add('has-scene');
                body.setAttribute('data-scene', name);
            } else if (name === 'image') {
                if (renderer) { try { renderer.stop(); } catch (e) { /* ignore */ } }
                canvas.style.display = 'none';
                if (imageLayer) imageLayer.classList.add('show');
                body.classList.remove('has-scene');
                body.setAttribute('data-scene', 'image');
            } else {
                if (renderer) { try { renderer.stop(); } catch (e) { /* ignore */ } }
                canvas.style.display = 'none';
                if (imageLayer) imageLayer.classList.remove('show');
                body.classList.remove('has-scene');
                body.removeAttribute('data-scene');
            }
            current = name;
            applyElementTheme(name);
            return true;
        }

        function storeMode() {
            try { localStorage.setItem(STORAGE_KEY, mode); } catch (e) { /* ignore */ }
        }

        function applyMode(next, persist) {
            next = normalizeMode(next);

            /* 动态背景资源尚未加载：先切换选项状态，再按需加载并应用 */
            if (isKnownLabScene(next) && !labReady) {
                mode = next;
                syncOptions();
                if (persist) storeMode();
                ensureLabReady().then(function (ok) {
                    if (mode !== next) return;
                    if (!ok) {
                        var fb = (body.classList.contains('dark-mode') || current === 'dark' || current === 'image' || isLabScene(current)) ? 'dark' : 'none';
                        mode = fb;
                        applyResolved(fb);
                        syncTheme();
                        syncOptions();
                        syncPaletteUI();
                        markDrawerActive();
                        if (persist) storeMode();
                        if (typeof window.showToast === 'function') {
                            window.showToast('背景资源加载失败，已切换为' + (fb === 'dark' ? '深色' : '浅色'), 'warning');
                        }
                        return;
                    }
                    applyMode(next, false);
                    if (persist) storeMode();
                });
                return;
            }

            var actual = resolveActual(next);
            if (actual === current) {
                mode = next;
            } else {
                var ok = applyResolved(actual);
                if (ok) {
                    mode = next;
                } else {
                    /* WebGL 不可用或初始化失败：回落到浅色 / 深色 */
                    var fb;
                    if (next === 'auto') fb = systemDark() ? 'dark' : 'none';
                    else fb = (body.classList.contains('dark-mode') || current === 'dark' || current === 'image' || isLabScene(current)) ? 'dark' : 'none';
                    mode = fb;
                    applyResolved(fb);
                    if (typeof window.showToast === 'function') {
                        window.showToast(
                            next === 'auto' ? ('无法读取系统外观，已切换为' + (fb === 'dark' ? '深色' : '浅色'))
                                : ('当前环境无法显示该 WebGL 背景，已切换为' + (fb === 'dark' ? '深色' : '浅色')),
                            'warning'
                        );
                    }
                }
            }
            syncTheme();
            syncOptions();
            syncPaletteUI();
            markDrawerActive();
            if (persist) storeMode();
        }

        /* ---------- 面板开合 ---------- */
        function setPanelOpen(open) {
            panel.classList.toggle('show', open);
            toggle.classList.toggle('open', open);
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        }

        toggle.addEventListener('click', function (e) {
            e.stopPropagation();
            setPanelOpen(!panel.classList.contains('show'));
        });

        toggle.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setPanelOpen(!panel.classList.contains('show'));
            }
        });

        options.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var scene = btn.getAttribute('data-scene');
                if (scene === 'more') {
                    openDrawer();
                    return;
                }
                applyMode(scene, true);
                setPanelOpen(scene === 'image' && !imageData);
            });
        });

        document.addEventListener('pointerdown', function (e) {
            if (!panel.classList.contains('show')) return;
            if (e.target.closest('.bg-picker')) return;
            setPanelOpen(false);
        });

        document.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape') return;
            if (drawerOpen) {
                closeDrawer();
                return;
            }
            if (panel.classList.contains('show')) setPanelOpen(false);
        });

        /* 系统外观变化：仅「跟随系统」模式下实时切换 */
        function onSystemThemeChange() {
            if (mode === 'auto') applyMode('auto', false);
            else syncOptions();
        }
        if (darkMq) {
            if (darkMq.addEventListener) darkMq.addEventListener('change', onSystemThemeChange);
            else if (darkMq.addListener) darkMq.addListener(onSystemThemeChange);
        }

        /* ---------- 窗口尺寸变化 ---------- */
        var resizeTimer = null;
        window.addEventListener('resize', function () {
            syncPreviewSize();
            applyImagePos();
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () {
                if (renderer && isLabScene(current)) {
                    try { renderer.resize(); } catch (e) { /* ignore */ }
                }
                if (previewRenderer && drawerOpen) {
                    try { previewRenderer.resize(); } catch (e) { /* ignore */ }
                }
            }, 100);
        });

        /* ---------- 初始场景 ---------- */
        var saved = null;
        try {
            saved = localStorage.getItem(STORAGE_KEY);
            if (!saved) saved = localStorage.getItem('theme') === 'dark' ? 'dark' : 'none';
        } catch (e) { saved = 'none'; }

        var initMode = normalizeMode(saved);
        if (isKnownLabScene(initMode) && !labReady) {
            /* 上次用的是动态背景：先以深色玻璃兜底，不阻塞首屏，再异步加载背景资源 */
            mode = initMode;
            applyResolved('dark');
            syncTheme();
            syncOptions();
            syncPaletteUI();
            markDrawerActive();
            ensureLabReady().then(function (ok) {
                if (mode !== initMode) return;
                if (!ok) {
                    var fbSaved = systemDark() ? 'dark' : 'none';
                    mode = fbSaved;
                    applyResolved(fbSaved);
                    syncTheme();
                    syncOptions();
                    syncPaletteUI();
                    markDrawerActive();
                    storeMode();
                    if (typeof window.showToast === 'function') {
                        window.showToast('背景资源加载失败，已切换为' + (fbSaved === 'dark' ? '深色' : '浅色'), 'warning');
                    }
                    return;
                }
                if (isTextureScene(initMode) && !texturesReady(initMode)) {
                    /* 恢复上次选择：贴图场景等待贴图就绪后再应用，期间保持深色玻璃兜底 */
                    textureStates[initMode] = 'loading';
                    ensureSceneTextures(initMode).then(function (texOk) {
                        if (mode !== initMode) return;
                        if (!texOk) {
                            var fbTex = systemDark() ? 'dark' : 'none';
                            mode = fbTex;
                            applyResolved(fbTex);
                            syncTheme();
                            syncOptions();
                            syncPaletteUI();
                            markDrawerActive();
                            storeMode();
                            if (typeof window.showToast === 'function') {
                                window.showToast('背景贴图加载失败，已切换为' + (fbTex === 'dark' ? '深色' : '浅色'), 'warning');
                            }
                            return;
                        }
                        applyMode(initMode, false);
                    });
                    return;
                }
                applyMode(initMode, false);
            });
        } else {
            var initActual = resolveActual(initMode);
            if (applyResolved(initActual)) {
                mode = initMode;
            } else {
                var fbInit = systemDark() ? 'dark' : 'none';
                mode = fbInit;
                applyResolved(fbInit);
            }
            syncTheme();
            syncOptions();
            syncPaletteUI();
            markDrawerActive();
        }
    });
})();
