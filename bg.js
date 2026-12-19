/* ============================================================
   背景效果切换
   - 默认「极光渐变」：纯 CSS 流动光斑（浅色）
   - 「深色」：纯 CSS 流动光斑（深色玻璃主题）
   - 其余 6 种：调用 webgl-bg.js（RMShaderBG）的 WebGL 着色器
     极光 / 丝绸 / 烟雾 / 波纹 / 月夜 / 隐现
   - 选择结果保存在 localStorage('navBgScene')，主题随背景同步
   ============================================================ */
(function initNavBackground() {
    'use strict';

    var STORAGE_KEY = 'navBgScene';
    var SCENES = ['none', 'dark', 'aurora', 'silk', 'fog', 'ripple', 'moon', 'latent'];
    var WEBGL_SCENES = ['aurora', 'silk', 'fog', 'ripple', 'moon', 'latent'];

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

        var current = 'none';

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
            var dark = name === 'dark' || WEBGL_SCENES.indexOf(name) >= 0;
            body.classList.toggle('dark-mode', dark);
            try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) { /* ignore */ }
        }

        function finishApply(name, persist) {
            current = name;
            syncTheme(name);
            syncOptions();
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
            try { ok = window.RMShaderBG.start(canvas, name, null); } catch (e) { ok = false; }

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
            if (WEBGL_SCENES.indexOf(current) === -1 || !window.RMShaderBG) return;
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
