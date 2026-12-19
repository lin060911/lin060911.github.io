/* ============================================================
   背景效果切换
   - 默认「浅色」：纯 CSS 流动光斑（浅色）
   - 「深色」：纯 CSS 流动光斑（深色玻璃主题）
   - 其余 6 种：调用 webgl-bg.js（RMShaderBG）的 WebGL 着色器
     极光 / 丝绸 / 烟雾 / 波纹 / 月夜 / 隐现
   - 选择结果保存在 localStorage('navBgScene')，主题随背景同步
   - WebGL 背景支持预设 / 自定义色系（主色、辅色、高光色），
     保存在 localStorage('navBgPalette')，切换场景时保留
   ============================================================ */
(function initNavBackground() {
    'use strict';

    var STORAGE_KEY = 'navBgScene';
    var PALETTE_KEY = 'navBgPalette';
    var SCENES = ['none', 'dark', 'aurora', 'silk', 'fog', 'ripple', 'moon', 'latent'];
    var WEBGL_SCENES = ['aurora', 'silk', 'fog', 'ripple', 'moon', 'latent'];

    /* 预设色系：[主色, 辅色, 高光色]；default 使用各背景自带配色。
       其余色系取色参考反向扫雷的「个性定制」三态色盘（黑白灰 / 蜘蛛侠 /
       初号机 / 爱乐之城 / 象牙），其中「象牙」改名为「古典」。 */
    var PALETTE_PRESETS = [
        { id: 'default',   name: '默认',     colors: null, hint: '各动态背景自带配色' },
        { id: 'bwg',       name: '黑白灰',   colors: ['#9ca3af', '#e5e7eb', '#1f2937'], hint: '单色明度 · 灰 / 白 / 黑' },
        { id: 'spiderman', name: '蜘蛛侠',   colors: ['#22499c', '#e25858', '#464646'], hint: '深蓝战衣 / 蛛红 / 蛛纹黑' },
        { id: 'eva01',     name: '初号机',   colors: ['#b6df95', '#d5c0ed', '#695bc2'], hint: '荧光绿线条 / 关节淡紫 / 装甲紫' },
        { id: 'lalaland',  name: '爱乐之城', colors: ['#96acde', '#f8e7b5', '#815bc2'], hint: '蓝调夜色 / 黄裙 / 紫暮' },
        { id: 'classic',   name: '古典',     colors: ['#e8e0d0', '#3a5a8a', '#a84a4a'], hint: '象牙白 / 藏青 / 酒红' }
    ];
    var DEFAULT_CUSTOM = ['#7c5cff', '#2aa8e0', '#ffcf70'];
    var HEX_RE = /^#[0-9a-f]{6}$/i;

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
        var paletteInputs = [
            document.getElementById('paletteColor0'),
            document.getElementById('paletteColor1'),
            document.getElementById('paletteColor2')
        ];

        var current = 'none';
        var paletteState = loadPalette();

        function isWebGLScene(name) {
            return WEBGL_SCENES.indexOf(name) >= 0;
        }

        function isHex(value) {
            return HEX_RE.test(String(value || ''));
        }

        function normalizeCustomColors(list, fallback) {
            var base = fallback && fallback.length === 3 ? fallback : DEFAULT_CUSTOM;
            var out = [];
            for (var i = 0; i < 3; i++) {
                var v = list && isHex(list[i]) ? String(list[i]).toLowerCase() : base[i];
                out.push(isHex(v) ? v.toLowerCase() : DEFAULT_CUSTOM[i]);
            }
            return out;
        }

        function loadPalette() {
            var fallback = { id: 'default', custom: DEFAULT_CUSTOM.slice() };
            try {
                var raw = JSON.parse(localStorage.getItem(PALETTE_KEY));
                if (!raw || typeof raw !== 'object') return fallback;
                var id = 'default';
                if (raw.id === 'custom') id = 'custom';
                else if (PALETTE_PRESETS.some(function (p) { return p.id === raw.id; })) id = raw.id;
                var state = { id: id, custom: normalizeCustomColors(raw.custom, null) };
                var preset = findPreset(id);
                if (preset && preset.colors) state.custom = preset.colors.slice();
                return state;
            } catch (e) {
                return fallback;
            }
        }

        function savePalette() {
            try { localStorage.setItem(PALETTE_KEY, JSON.stringify(paletteState)); } catch (e) { /* ignore */ }
        }

        function findPreset(id) {
            for (var i = 0; i < PALETTE_PRESETS.length; i++) {
                if (PALETTE_PRESETS[i].id === id) return PALETTE_PRESETS[i];
            }
            return null;
        }

        /* 传给 RMShaderBG 的三态主题色；null 表示使用背景自带配色 */
        function activePaletteTheme() {
            if (paletteState.id === 'custom') return paletteState.custom.slice();
            var preset = findPreset(paletteState.id);
            return preset && preset.colors ? preset.colors.slice() : null;
        }

        /* 面板中当前应展示的颜色（用于同步三个取色器） */
        function displayedColors() {
            if (paletteState.id === 'custom') return paletteState.custom;
            var preset = findPreset(paletteState.id);
            return preset && preset.colors ? preset.colors : paletteState.custom;
        }

        /* ---------- 色系联动页面元素配色 ----------
           选中预设 / 自定义色系时，用 [主色, 辅色, 高光色] 推导页面强调色变量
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

        function buildElementVars(colors) {
            /* 渐变底（logo / 搜索按钮 / 激活标签 / 激活引擎项）：三色作渐变停靠点，
               明度收到中低区间，保证白色图标与文字清晰 */
            var g0 = tuneColor(colors[0], 42, 56, 90, 50, 34);
            var g1 = tuneColor(colors[1], 42, 56, 90, 50, 34);
            var g2 = tuneColor(colors[2], 42, 56, 90, 50, 34);
            /* 强调文字 / 图标（深色玻璃上可读）：主色提亮 */
            var primary = tuneColor(colors[0], 72, 88, 90);
            var primaryLight = tuneColor(colors[0], 84, 94, 88);
            var soft = tuneColor(colors[0], 64, 78, 90);
            /* 标题渐变：三色分别提亮为浅色调 */
            var titleA = tuneColor(colors[0], 80, 90, 78);
            var titleB = tuneColor(colors[1], 82, 92, 74);
            var titleC = tuneColor(colors[2], 78, 90, 76);
            return {
                '--primary-color': primary,
                '--primary-light': primaryLight,
                /* 主色占前半段（0%~40% 纯主色，再过渡到辅色），辅色居中段、高光只作收尾点缀 */
                '--primary-gradient': 'linear-gradient(135deg, ' + g0 + ' 0%, ' + g0 + ' 40%, ' + g1 + ' 82%, ' + g2 + ' 100%)',
                '--ring': rgbaCss(primary, 0.32),
                '--title-gradient': 'linear-gradient(135deg, ' + titleA + ' 0%, ' + titleA + ' 46%, ' + titleB + ' 82%, ' + titleC + ' 100%)',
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
            if (!colors) return;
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

        /* ---------- 自定义色系 UI ---------- */
        function buildPaletteUI() {
            if (!palettePresetsEl) return;
            palettePresetsEl.innerHTML = '';
            PALETTE_PRESETS.forEach(function (preset) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'bg-palette-chip';
                btn.dataset.palette = preset.id;
                btn.title = preset.hint || preset.name;
                btn.setAttribute('role', 'menuitemradio');
                btn.setAttribute('aria-checked', 'false');
                var dots = preset.colors
                    ? '<span class="bg-chip-dots">' + preset.colors.map(function (c) {
                        return '<i style="background:' + c + '"></i>';
                    }).join('') + '</span>'
                    : '<span class="bg-chip-dots auto" aria-hidden="true"></span>';
                btn.innerHTML = dots + '<span class="bg-chip-name">' + preset.name + '</span><i class="fas fa-check bg-chip-check"></i>';
                btn.addEventListener('click', function () {
                    paletteState.id = preset.id;
                    /* 选中预设时让自定义取色器以该色系为起点，继续微调更顺手 */
                    if (preset.colors) paletteState.custom = preset.colors.slice();
                    savePalette();
                    applyPalette();
                    syncPaletteUI();
                });
                palettePresetsEl.appendChild(btn);
            });

            paletteInputs.forEach(function (input, index) {
                if (!input) return;
                input.addEventListener('input', function () {
                    var value = String(input.value || '').toLowerCase();
                    if (!isHex(value)) return;
                    paletteState.custom[index] = value;
                    paletteState.id = 'custom';
                    savePalette();
                    applyPalette();
                    syncPaletteUI(input);
                });
            });

            if (paletteCustomEl && !paletteCustomEl.dataset.bound) {
                paletteCustomEl.dataset.bound = '1';
                paletteCustomEl.addEventListener('click', function (e) {
                    if (e.target.closest('input')) return;
                    if (paletteState.id === 'custom') return;
                    paletteState.custom = displayedColors().slice();
                    paletteState.id = 'custom';
                    savePalette();
                    applyPalette();
                    syncPaletteUI();
                });
            }
            syncPaletteUI();
        }

        function syncPaletteUI(skipInput) {
            if (!paletteBox) return;
            paletteBox.classList.toggle('show', isWebGLScene(current));
            panel.classList.toggle('has-palette', isWebGLScene(current));
            var colors = displayedColors();
            if (palettePresetsEl) {
                Array.prototype.forEach.call(palettePresetsEl.children, function (btn) {
                    var active = btn.dataset.palette === paletteState.id;
                    btn.classList.toggle('active', active);
                    btn.setAttribute('aria-checked', active ? 'true' : 'false');
                });
            }
            paletteInputs.forEach(function (input, index) {
                if (!input || input === skipInput) return;
                if (colors[index] && input.value.toLowerCase() !== colors[index]) {
                    input.value = colors[index];
                }
            });
            if (paletteCustomEl) {
                paletteCustomEl.classList.toggle('active', paletteState.id === 'custom');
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
            body.classList.remove('has-scene');
            body.removeAttribute('data-scene');
        }

        function syncTheme(name) {
            var dark = name === 'dark' || isWebGLScene(name);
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
            try { ok = window.RMShaderBG.start(canvas, name, activePaletteTheme()); } catch (e) { ok = false; }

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

        /* 预设 UI 必须在首次 applyScene 之前就绪 */
        buildPaletteUI();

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
                applyScene(btn.getAttribute('data-scene'), true);
                setPanelOpen(false);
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
