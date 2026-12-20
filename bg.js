/* ============================================================
   背景效果切换
   - 默认「浅色」：纯 CSS 流动光斑（浅色）
   - 「深色」：纯 CSS 流动光斑（深色玻璃主题）
   - 7 种 WebGL 背景：调用 webgl-bg.js（RMShaderBG）的着色器
     极光 / 丝绸 / 烟雾 / 波纹 / 月夜 / 隐现 / 隐现·柔
   - 「自定义图片」：本地图片作为封面背景，压缩后存 localStorage('navBgImage')
   - 选择结果保存在 localStorage('navBgScene')，主题随背景同步
   - 每个动态背景有独立的配色（最多 3 个可调颜色，角色随场景不同），
     并各自拥有专属的预设色系（不再共用通用色系）；
     状态保存在 localStorage('navBgPalettes') = { 场景: { id, custom } }
   ============================================================ */
(function initNavBackground() {
    'use strict';

    var STORAGE_KEY = 'navBgScene';
    var PALETTE_KEY = 'navBgPalettes';
    var IMAGE_KEY = 'navBgImage';
    var IMAGE_POS_KEY = 'navBgImagePos';
    var IMAGE_ZOOM_MIN = 1;
    var IMAGE_ZOOM_MAX = 4;
    var IMAGE_ZOOM_SPEED = 0.0018;
    var SCENES = ['none', 'dark', 'aurora', 'silk', 'fog', 'ripple', 'moon', 'latent', 'latentsoft', 'image'];
    var WEBGL_SCENES = ['aurora', 'silk', 'fog', 'ripple', 'moon', 'latent', 'latentsoft'];
    var HEX_RE = /^#[0-9a-f]{6}$/i;

    /* 每个动态背景各自拥有一组专属预设色系（原通用色系已废弃）：
       fields   可调颜色项（label 显示在取色器旁，title 为完整含义）
       defaults 该背景「默认」观感及自定义起始色
       presets  该背景的预设列表，colors 顺序与 fields 一一对应；
                「默认」不带 colors，表示使用背景自带配色 */
    var SCENE_PALETTES = {
        aurora: {
            name: '极光',
            fields: [
                { label: '主', title: '光带主色' },
                { label: '辅', title: '副光带色' },
                { label: '芯', title: '光芯高光' }
            ],
            defaults: ['#24f298', '#6ad6d9', '#c9ffe7'],
            presets: [
                { id: 'default', name: '默认', hint: '极光绿 · 背景自带配色' },
                { id: 'violet', name: '紫罗兰', hint: '紫雾 / 玫粉 / 浅紫芯', colors: ['#8f6bff', '#e060c4', '#f3dcff'] },
                { id: 'glacier', name: '冰川', hint: '冰蓝 / 靛蓝 / 雪白芯', colors: ['#38c8ff', '#4d7dff', '#dff4ff'] },
                { id: 'ember', name: '琥珀', hint: '金橙 / 珊瑚 / 暖白芯', colors: ['#ffb02e', '#ff5e7a', '#fff0c9'] },
                { id: 'crimson', name: '绯霞', hint: '绯红 / 玫紫 / 粉白芯', colors: ['#ff4d6d', '#c04be0', '#ffe0ee'] },
                { id: 'ink', name: '墨灰', hint: '深灰 / 银灰 / 雾白芯', colors: ['#b8b8b8', '#7a7a7a', '#f2f2f2'] }
            ]
        },
        silk: {
            name: '丝绸',
            fields: [
                { label: '主', title: '主绸带色' },
                { label: '辅', title: '辅绸带色' },
                { label: '亮', title: '亮绸带高光' }
            ],
            defaults: ['#e2a33b', '#e879a5', '#f6e7c1'],
            presets: [
                { id: 'default', name: '默认', hint: '琥珀金 / 玫粉 / 奶白 · 背景自带配色' },
                { id: 'sea', name: '海盐', hint: '海蓝 / 青碧 / 暖白', colors: ['#1e63c8', '#2fc4b2', '#fff3d6'] },
                { id: 'wisteria', name: '紫藤', hint: '藤紫 / 蜜橘 / 亮白', colors: ['#7b4fd6', '#f2a65a', '#fff0d8'] },
                { id: 'crimson', name: '绯红', hint: '绯红 / 青绿 / 暖白', colors: ['#c9364e', '#2f9ea6', '#ffe8dc'] },
                { id: 'jade', name: '翡冷翠', hint: '祖母绿 / 兰紫 / 淡紫白', colors: ['#129a6e', '#b05ad6', '#f4e8ff'] },
                { id: 'graphite', name: '石墨', hint: '石墨蓝 / 琥珀黄 / 雾白', colors: ['#3d4a5e', '#e0a050', '#eef3f9'] }
            ]
        },
        fog: {
            name: '烟雾',
            fields: [
                { label: '雾', title: '雾色' },
                { label: '底', title: '深底色' }
            ],
            defaults: ['#626eb8', '#111a4d'],
            presets: [
                { id: 'default', name: '默认', hint: '靛紫雾 / 深蓝底 · 背景自带配色' },
                { id: 'ocean', name: '深海', hint: '青蓝雾 / 墨海底', colors: ['#2f9ab8', '#071a33'] },
                { id: 'dusk', name: '暮霞', hint: '玫红雾 / 暗酒红底', colors: ['#e0667a', '#3a1024'] },
                { id: 'pine', name: '松林', hint: '松绿雾 / 深林底', colors: ['#5fc48f', '#0d2b1f'] },
                { id: 'violet', name: '紫夜', hint: '藤紫雾 / 暗紫底', colors: ['#a97be0', '#1e0f3a'] },
                { id: 'amber', name: '黄沙', hint: '琥珀雾 / 暗褐底', colors: ['#d9a441', '#2b1c08'] }
            ]
        },
        ripple: {
            name: '波纹',
            fields: [
                { label: '水', title: '水色' },
                { label: '底', title: '深水底色' },
                { label: '光', title: '焦散高光' }
            ],
            defaults: ['#2a92a0', '#1d7b8f', '#f0fcff'],
            presets: [
                { id: 'default', name: '默认', hint: '碧波 / 深青 / 水光 · 背景自带配色' },
                { id: 'abyss', name: '深海', hint: '雾蓝 / 深海蓝 / 冷白', colors: ['#2f6f9e', '#123a5e', '#d7e6f2'] },
                { id: 'coral', name: '珊瑚', hint: '豆沙红 / 暗梅 / 暖白', colors: ['#c97874', '#6e3f4a', '#f6e3da'] },
                { id: 'amethyst', name: '紫晶', hint: '灰紫 / 暗紫 / 淡紫白', colors: ['#7d6aad', '#3a335e', '#ebe4f5'] },
                { id: 'emerald', name: '翡翠', hint: '青瓷绿 / 墨绿 / 薄荷白', colors: ['#3f9a84', '#1f554c', '#dcf0e6'] },
                { id: 'amber', name: '琥珀', hint: '焦糖 / 深棕 / 米白', colors: ['#c99a5a', '#6a4a2a', '#f5ead6'] }
            ]
        },
        moon: {
            name: '月夜',
            fields: [
                { label: '月', title: '月色光晕' },
                { label: '夜', title: '夜空底色' },
                { label: '辉', title: '月面与星辉' }
            ],
            defaults: ['#4070e6', '#070d1c', '#d4e0ff'],
            presets: [
                { id: 'default', name: '默认', hint: '月蓝 / 深蓝夜 / 星辉白 · 背景自带配色' },
                { id: 'blood', name: '血月', hint: '血红月 / 暗红夜 / 暖白辉', colors: ['#d94646', '#12060a', '#ffd2c2'] },
                { id: 'gold', name: '金月', hint: '金月 / 靛黑夜 / 暖金辉', colors: ['#e0a63a', '#0e0a18', '#ffe7b0'] },
                { id: 'silver', name: '银月', hint: '银月 / 墨黑夜 / 冷白辉', colors: ['#c9d2e0', '#0c0f14', '#f2f5fa'] },
                { id: 'teal', name: '青月', hint: '青月 / 墨青夜 / 青色辉', colors: ['#2fd0b0', '#061418', '#d6fff2'] },
                { id: 'purple', name: '紫月', hint: '紫月 / 暗紫夜 / 淡紫辉', colors: ['#a06ae8', '#0d0820', '#f0dcff'] }
            ]
        },
        latent: {
            name: '隐现',
            fields: [
                { label: '主', title: '主网格色' },
                { label: '底', title: '底色' },
                { label: '亮', title: '亮色' }
            ],
            defaults: ['#6d5dfc', '#2846d8', '#f59e0b'],
            presets: [
                { id: 'default', name: '默认', hint: '紫蓝 / 宝蓝 / 琥珀 · 背景自带配色' },
                { id: 'neon', name: '霓虹', hint: '荧光粉 / 电光紫 / 霓虹青', colors: ['#ff4fa3', '#5a2bd8', '#22e6ff'] },
                { id: 'lava', name: '熔岩', hint: '熔岩橙 / 暗红 / 亮黄', colors: ['#ff7a2f', '#8a1f1f', '#ffe066'] },
                { id: 'aurora', name: '极光', hint: '极光绿 / 深青 / 黄绿', colors: ['#2ee6a6', '#0e6b8a', '#c6ff8a'] },
                { id: 'ice', name: '冰晶', hint: '冰蓝 / 深蓝 / 雪白', colors: ['#6ec8ff', '#1a3f8a', '#eaf6ff'] },
                { id: 'gold', name: '墨金', hint: '暗金 / 墨黑 / 亮金', colors: ['#c9a24a', '#1c1a18', '#ffe9b0'] }
            ]
        }
    };

    /* 隐现·柔：与隐现共用配色与预设，仅去掉马赛克像素光带，改为柔和光带 */
    SCENE_PALETTES.latentsoft = {
        name: '隐现·柔',
        fields: SCENE_PALETTES.latent.fields,
        defaults: SCENE_PALETTES.latent.defaults.slice(),
        presets: SCENE_PALETTES.latent.presets
    };

    function ready(fn) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
        else fn();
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

        var imageLayer = document.getElementById('bgImage');
        var imagePanel = document.getElementById('bgImagePanel');
        var imagePreview = document.getElementById('bgImagePreview');
        var imageZoomBadge = document.getElementById('bgImageZoom');
        var imagePick = document.getElementById('bgImagePick');
        var imageCenter = document.getElementById('bgImageCenter');
        var imageClear = document.getElementById('bgImageClear');
        var imageInput = document.getElementById('bgImageInput');

        var current = 'none';
        var paletteStates = loadPalettes();
        var imageData = readStoredImage();
        var imageStored = readStoredImageState();
        var imagePos = { x: imageStored.x, y: imageStored.y };
        var imageZoom = imageStored.zoom;
        var imageNatural = { w: 0, h: 0 };
        loadImageNatural(imageData);

        function isWebGLScene(name) {
            return WEBGL_SCENES.indexOf(name) >= 0;
        }

        function isHex(value) {
            return HEX_RE.test(String(value || ''));
        }

        function sceneConfig(kind) {
            return Object.prototype.hasOwnProperty.call(SCENE_PALETTES, kind) ? SCENE_PALETTES[kind] : null;
        }

        function findPreset(cfg, id) {
            if (!cfg || !id) return null;
            for (var i = 0; i < cfg.presets.length; i++) {
                if (cfg.presets[i].id === id) return cfg.presets[i];
            }
            return null;
        }

        function normalizeSceneColors(kind, list) {
            var cfg = sceneConfig(kind);
            if (!cfg) return [];
            var out = [];
            for (var i = 0; i < cfg.fields.length; i++) {
                var v = list && isHex(list[i]) ? String(list[i]).toLowerCase() : '';
                if (!isHex(v)) v = isHex(cfg.defaults[i]) ? cfg.defaults[i] : '#808080';
                out.push(v.toLowerCase());
            }
            return out;
        }

        function loadPalettes() {
            var out = {};
            WEBGL_SCENES.forEach(function (kind) {
                out[kind] = { id: 'default', custom: SCENE_PALETTES[kind].defaults.slice() };
            });
            try {
                var raw = JSON.parse(localStorage.getItem(PALETTE_KEY));
                if (raw && typeof raw === 'object') {
                    WEBGL_SCENES.forEach(function (kind) {
                        var saved = raw[kind];
                        if (!saved || typeof saved !== 'object') return;
                        var cfg = SCENE_PALETTES[kind];
                        var id = 'default';
                        /* 仅接受当前背景的预设 / 自定义；旧通用色系等无效记录回落到默认 */
                        if (saved.id === 'custom') id = 'custom';
                        else if (findPreset(cfg, saved.id)) id = saved.id;
                        out[kind] = { id: id, custom: normalizeSceneColors(kind, saved.custom) };
                    });
                }
            } catch (e) { /* ignore */ }
            return out;
        }

        function savePalettes() {
            try { localStorage.setItem(PALETTE_KEY, JSON.stringify(paletteStates)); } catch (e) { /* ignore */ }
        }

        /* 传给 RMShaderBG 的场景配色数组；null 表示使用背景自带配色。
           可显式指定场景（切换场景时 current 尚未更新，需要按新场景取色） */
        function activePaletteTheme(kind) {
            if (kind == null) kind = current;
            if (!isWebGLScene(kind)) return null;
            var cfg = sceneConfig(kind), st = paletteStates[kind];
            if (!cfg || !st) return null;
            if (st.id === 'default') return null;
            if (st.id === 'custom') return normalizeSceneColors(kind, st.custom);
            var preset = findPreset(cfg, st.id);
            return preset && preset.colors ? preset.colors.slice() : null;
        }

        /* 面板中当前应展示的颜色（用于同步取色器） */
        function displayedColors(kind) {
            var cfg = sceneConfig(kind), st = paletteStates[kind];
            if (!cfg || !st) return [];
            if (st.id === 'custom') return normalizeSceneColors(kind, st.custom);
            var preset = findPreset(cfg, st.id) || findPreset(cfg, 'default');
            if (preset && preset.colors) return preset.colors.slice();
            return cfg.defaults.slice();
        }

        /* ---------- 配色联动页面元素配色 ----------
           选中预设 / 自定义色系时，用当前场景的 [主, 辅, 高光] 推导页面强调色变量
           并写回 body（覆盖当前场景自带配色）；「默认」或非动态背景时移除覆盖。 */
        var ELEMENT_VARS = [
            '--primary-color', '--primary-light', '--primary-gradient', '--ring',
            '--title-gradient', '--accent-shadow', '--accent-shadow-strong',
            '--accent-soft', '--accent-soft-strong'
        ];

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

        function mixHex(a, b, t) {
            var ra = hexToRgb(a), rb = hexToRgb(b);
            var out = '#';
            for (var i = 0; i < 3; i++) {
                var n = clampNum(Math.round(ra[i] + (rb[i] - ra[i]) * t), 0, 255);
                out += (n < 16 ? '0' : '') + n.toString(16);
            }
            return out;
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

        /* 按目标明度区间调整颜色；低彩度色（黑白灰 / 象牙等）同步收窄饱和度，
           避免灰度色被明度提升后偏色或渐变发白 */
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

        /* 仅调整明度 / 饱和度（保持色相），用于从主色派生出轻微渐变 */
        function shiftLight(hex, dL, dS) {
            var hsl = hexToHsl(hex);
            return hslToHex(hsl[0], clampNum(hsl[1] + (dS || 0), 0, 100), clampNum(hsl[2] + (dL || 0), 0, 100));
        }

        function buildElementVars(colors) {
            /* 页面元素统一只由主色（colors[0]）派生，不再混入辅色 / 高光色，
               避免同一界面出现多种色相显得花哨 */
            var main = colors[0];
            /* 渐变底（logo / 搜索按钮 / 激活标签 / 激活引擎项）：主色明度轻微变化 */
            var g0 = tuneColor(main, 44, 56, 58, 52, 36);
            var gTop = shiftLight(g0, 5, -2);
            var gEnd = shiftLight(g0, -6, 0);
            /* 强调文字 / 图标（深色玻璃上可读）：主色提亮 */
            var primary = tuneColor(main, 72, 88, 70);
            var primaryLight = tuneColor(main, 84, 94, 68);
            var soft = tuneColor(main, 64, 78, 70);
            /* 标题渐变：主色提亮后的轻微明度渐变 */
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
        }

        function applyElementTheme() {
            clearElementTheme();
            if (!isWebGLScene(current)) return;
            var colors = activePaletteTheme();
            if (!colors || !colors.length) return;
            var vars = buildElementVars(colors);
            ELEMENT_VARS.forEach(function (name) {
                if (vars[name]) body.style.setProperty(name, vars[name]);
            });
        }

        function supportsWebGL() {
            return !!(window.RMShaderBG && window.RMShaderBG.isSupported());
        }

        function syncOptions() {
            options.forEach(function (btn) {
                var active = btn.getAttribute('data-scene') === current;
                btn.classList.toggle('active', active);
                btn.setAttribute('aria-checked', active ? 'true' : 'false');
            });
            toggle.classList.toggle('has-scene', current !== 'none');
            syncPaletteUI();
        }

        /* ---------- 预设色系与自定义取色 ---------- */
        var paletteChipsScene = null;

        function buildPresetChips(kind) {
            paletteChipsScene = kind;
            if (!palettePresetsEl) return;
            palettePresetsEl.innerHTML = '';
            var cfg = sceneConfig(kind);
            if (!cfg) return;
            cfg.presets.forEach(function (preset) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'bg-palette-chip';
                btn.dataset.palette = preset.id;
                btn.title = preset.hint || preset.name;
                btn.setAttribute('role', 'menuitemradio');
                btn.setAttribute('aria-checked', 'false');
                btn.innerHTML = '<span class="bg-chip-dots' + (preset.colors ? '' : ' auto') + '" aria-hidden="true"></span>'
                    + '<span class="bg-chip-name">' + preset.name + '</span>'
                    + '<i class="fas fa-check bg-chip-check"></i>';
                btn.addEventListener('click', function () {
                    if (!isWebGLScene(current)) return;
                    var ck = current, ccfg = sceneConfig(ck), cst = paletteStates[ck];
                    if (!ccfg || !cst) return;
                    var chosen = findPreset(ccfg, preset.id);
                    if (!chosen) return;
                    cst.id = chosen.id;
                    /* 选中预设时让自定义取色器以该色系为起点，继续微调更顺手 */
                    cst.custom = chosen.colors ? chosen.colors.slice() : ccfg.defaults.slice();
                    savePalettes();
                    applyPalette();
                    syncPaletteUI();
                });
                palettePresetsEl.appendChild(btn);
            });
        }

        function buildCustomInputs(kind) {
            paletteInputs = [];
            paletteInputsScene = kind;
            if (!customInputsEl) return;
            var cfg = sceneConfig(kind);
            customInputsEl.innerHTML = '';
            if (!cfg) return;
            cfg.fields.forEach(function (field, index) {
                var label = document.createElement('label');
                label.className = 'bg-color-field';
                label.title = field.title;
                var labelText = document.createElement('span');
                labelText.textContent = field.label;
                var input = document.createElement('input');
                input.type = 'color';
                input.id = 'paletteColor' + index;
                input.setAttribute('aria-label', field.title);
                input.addEventListener('input', function () {
                    var value = String(input.value || '').toLowerCase();
                    if (!isHex(value)) return;
                    var st = paletteStates[kind];
                    if (!st) return;
                    var custom = normalizeSceneColors(kind, st.custom);
                    custom[index] = value;
                    st.custom = custom;
                    st.id = 'custom';
                    savePalettes();
                    applyPalette();
                    syncPaletteUI(input);
                });
                label.appendChild(labelText);
                label.appendChild(input);
                customInputsEl.appendChild(label);
                paletteInputs.push(input);
            });
        }

        if (paletteCustomEl) {
            paletteCustomEl.title = '自定义当前背景的配色';
            paletteCustomEl.addEventListener('click', function (e) {
                if (e.target.closest('input')) return;
                if (!isWebGLScene(current)) return;
                var st = paletteStates[current];
                if (!st || st.id === 'custom') return;
                st.custom = displayedColors(current).slice();
                st.id = 'custom';
                savePalettes();
                applyPalette();
                syncPaletteUI();
            });
        }

        /* ---------- 自定义图片背景 ---------- */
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

        /* 取景位置以百分比表示（对应 background-position），50/50 为居中；
           裁取范围由 imageZoom 控制（1 = 铺满视图，最大 4 倍） */
        function clampImagePos(value) {
            return clampNum(Math.round(value * 10) / 10, 0, 100);
        }

        function storeImagePos() {
            try {
                localStorage.setItem(IMAGE_POS_KEY, JSON.stringify({ x: imagePos.x, y: imagePos.y, zoom: imageZoom }));
            } catch (e) { /* ignore */ }
        }

        function toastMsg(msg, type) {
            if (typeof window.showToast === 'function') window.showToast(msg, type || 'info');
        }

        /* 按「铺满视图」的尺寸乘以缩放倍数设置背景大小，background-position 百分比语义保持不变 */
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

        /* 滚轮缩放裁取范围：向上滚放大（裁取范围变小），向下滚缩小，最小 1 倍铺满 */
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

        /* 预览框保持与当前网页视口相同的宽高比，拖动预览和拖动整页取景比例一致 */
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
                imagePreview.title = imageData ? '拖动调整位置，滚轮缩放裁取大小，方向键微调' : '点击选择图片';
                imagePreview.setAttribute('aria-label', imageData ? '拖动调整背景图显示位置，滚轮缩放裁取大小，方向键微调' : '点击选择图片');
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

        /* 压缩为最长边 1920 的 JPEG，控制在 localStorage 容量内 */
        function encodeImageFile(img) {
            var w = img.naturalWidth || img.width;
            var h = img.naturalHeight || img.height;
            if (!w || !h) throw new Error('empty image');
            var scale = Math.min(1, 1920 / Math.max(w, h));
            var quality = 0.86;
            var canvas = document.createElement('canvas');
            var ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('no canvas context');
            var data = '';
            for (var i = 0; i < 6; i++) {
                var cw = Math.max(1, Math.round(w * scale));
                var ch = Math.max(1, Math.round(h * scale));
                if (canvas.width !== cw) canvas.width = cw;
                if (canvas.height !== ch) canvas.height = ch;
                ctx.fillStyle = '#0b1020';
                ctx.fillRect(0, 0, cw, ch);
                ctx.drawImage(img, 0, 0, cw, ch);
                data = canvas.toDataURL('image/jpeg', quality);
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
                    /* 更换新图片时取景回到居中并恢复 1 倍铺满 */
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
        /* ---------- 拖动取景 ----------
           预览框保持与网页视口相同宽高比；预览内拖动按预览溢出量换算，
           页面背景处拖动按视口溢出量换算，两处都 1:1 跟手 */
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
            '.bg-picker, .search-bar, .engine-menu, .search-suggestions, .suggestion-item, ' +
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
                /* 点击预览即聚焦，拖动后可直接用方向键微调 */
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
            /* 预览框内滚轮直接缩放裁取范围（阻止面板/页面滚动） */
            imagePreview.addEventListener('wheel', function (e) {
                if (!imageData) return;
                var dy = normalizeWheelDelta(e);
                if (!dy) return;
                e.preventDefault();
                zoomImageBy(dy);
            }, { passive: false });
        }

        /* 页面背景处直接拖动取景：只响应非交互区域，4px 内视为普通点击 */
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

        /* 方向键微调：面板打开、预览聚焦或刚拖动过背景时生效 */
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

        /* 页面空白处滚轮缩放：与方向键一致，面板打开、预览聚焦或刚拖动/缩放过背景时生效，
           卡片、搜索框等交互区域仍保持正常滚动 */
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

        function syncPaletteUI(skipInput) {
            var imageActive = current === 'image';
            if (imagePanel) imagePanel.classList.toggle('show', imageActive);
            if (imageLayer) imageLayer.classList.toggle('show', imageActive);
            panel.classList.toggle('has-image', imageActive);
            syncImageUI();
            if (!paletteBox) return;
            var webgl = isWebGLScene(current);
            paletteBox.classList.toggle('show', webgl);
            panel.classList.toggle('has-palette', webgl);
            if (!webgl) return;
            var cfg = sceneConfig(current), st = paletteStates[current];
            if (!cfg || !st) return;
            if (paletteInputsScene !== current) buildCustomInputs(current);
            if (paletteChipsScene !== current) buildPresetChips(current);
            if (paletteNoteEl) paletteNoteEl.textContent = cfg.name + ' · ' + cfg.fields.length + ' 色可调';
            if (palettePresetsEl) {
                Array.prototype.forEach.call(palettePresetsEl.children, function (btn) {
                    var id = btn.dataset.palette;
                    var active = st.id === id;
                    btn.classList.toggle('active', active);
                    btn.setAttribute('aria-checked', active ? 'true' : 'false');
                    var dots = btn.querySelector('.bg-chip-dots');
                    if (!dots) return;
                    var preset = findPreset(cfg, id);
                    var colors = preset && preset.colors;
                    if (!colors) {
                        dots.className = 'bg-chip-dots auto';
                        dots.innerHTML = '';
                    } else {
                        dots.className = 'bg-chip-dots';
                        dots.innerHTML = colors.map(function (c) {
                            return '<i style="background:' + c + '"></i>';
                        }).join('');
                    }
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
                paletteCustomEl.classList.toggle('active', st.id === 'custom');
            }
        }

        function applyPalette() {
            applyElementTheme();
            if (!isWebGLScene(current) || !window.RMShaderBG) return;
            try { window.RMShaderBG.setPalette(activePaletteTheme()); } catch (e) { /* ignore */ }
        }

        function stopScene() {
            if (window.RMShaderBG) {
                try { window.RMShaderBG.stop(); } catch (e) { /* ignore */ }
            }
            canvas.style.display = 'none';
            if (imageLayer) imageLayer.classList.remove('show');
            body.classList.remove('has-scene');
            body.removeAttribute('data-scene');
        }

        function syncTheme(name) {
            var dark = name === 'dark' || name === 'image' || isWebGLScene(name);
            body.classList.toggle('dark-mode', dark);
            try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) { /* ignore */ }
        }

        function finishApply(name, persist) {
            current = name;
            syncTheme(name);
            syncOptions();
            applyElementTheme();
            if (persist) {
                try { localStorage.setItem(STORAGE_KEY, current); } catch (e) { /* ignore */ }
            }
        }

        function applyScene(name, persist) {
            name = SCENES.indexOf(name) >= 0 ? name : 'none';

            if (name === 'none' || name === 'dark') {
                stopScene();
                finishApply(name, persist);
                return;
            }

            if (name === 'image') {
                stopScene();
                if (imageLayer) imageLayer.classList.add('show');
                body.setAttribute('data-scene', 'image');
                finishApply(name, persist);
                return;
            }

            if (!supportsWebGL()) {
                var fallback = current === 'dark' ? 'dark' : 'none';
                stopScene();
                finishApply(fallback, false);
                if (typeof window.showToast === 'function') {
                    window.showToast('当前浏览器不支持 WebGL 背景，已恢复原背景', 'warning');
                }
                return;
            }

            canvas.style.display = 'block';
            var ok = false;
            try { ok = window.RMShaderBG.start(canvas, name, activePaletteTheme(name)); } catch (e) { ok = false; }

            if (!ok) {
                var fallbackFail = current === 'dark' ? 'dark' : 'none';
                stopScene();
                finishApply(fallbackFail, false);
                if (typeof window.showToast === 'function') {
                    window.showToast('该背景初始化失败，已恢复原背景', 'warning');
                }
                return;
            }

            body.classList.add('has-scene');
            body.setAttribute('data-scene', name);
            finishApply(name, persist);
        }

        /* ---------- 面板开合 ---------- */
        /* 按钮固定在视口右上角，面板右缘用 CSS（--action-size / --action-gap）
           对齐页面右内边距，无需脚本测量 */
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
                applyScene(scene, true);
                /* 首次选择自定义图片时保持面板打开，方便直接选择图片 */
                setPanelOpen(scene === 'image' && !imageData);
            });
        });

        document.addEventListener('pointerdown', function (e) {
            if (!panel.classList.contains('show')) return;
            if (e.target.closest('.bg-picker')) return;
            setPanelOpen(false);
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && panel.classList.contains('show')) {
                setPanelOpen(false);
            }
        });

        /* ---------- 窗口尺寸变化 ---------- */
        window.addEventListener('resize', function () {
            syncPreviewSize();
            applyImagePos();
        });

        var resizeTimer = null;
        window.addEventListener('resize', function () {
            if (!isWebGLScene(current) || !window.RMShaderBG) return;
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () {
                try { window.RMShaderBG.resize(); } catch (e) { /* ignore */ }
            }, 120);
        });

        /* ---------- 初始场景 ---------- */
        var saved = null;
        try {
            saved = localStorage.getItem(STORAGE_KEY);
            if (!saved) saved = localStorage.getItem('theme') === 'dark' ? 'dark' : 'none';
        } catch (e) { saved = 'none'; }
        applyScene(saved, false);
    });
})();
