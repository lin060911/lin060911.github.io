/* ==========================================================================
 * Bg-Lab 渲染引擎（导航站内嵌版）
 *   来源：E:\study\web\WEBGL\js\app.js 的 WebGL 渲染核心
 *   仅保留渲染能力，不包含 Bg-Lab 的图鉴界面；对导航站暴露最小 API：
 *     RMLabBG.scenes                       全部场景定义（来自 bg-lab/scenes.js）
 *     RMLabBG.isSupported()                当前环境是否支持 WebGL
 *     RMLabBG.create(canvas, { fps })      创建独立渲染实例（独立 WebGL 上下文）
 *       instance.start(sceneId, colors)    启动 / 切换场景，colors 为 hex 数组
 *       instance.startScene(scene, colors) 用独立场景对象启动（抽屉的压缩预览变体）
 *       instance.setColors(colors)         平滑切换当前场景配色
 *       instance.resize()                  尺寸变化后重适配
 *       instance.stop()                    停止渲染
 *   主背景与「更多」抽屉预览各用一个实例，互不干扰。
 * ========================================================================== */
(function initLabBgEngine() {
    'use strict';

    var SCENES = window.SCENES || [];
    var VERT = [
        'attribute vec2 aPos;',
        'varying vec2 vUv;',
        'void main() {',
        '    vUv = aPos * 0.5 + 0.5;',
        '    gl_Position = vec4(aPos, 0.0, 1.0);',
        '}'
    ].join('\n');

    var supported = (function () {
        try {
            var c = document.createElement('canvas');
            return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
        } catch (e) { return false; }
    })();

    var sceneById = {};
    for (var si = 0; si < SCENES.length; si++) sceneById[SCENES[si].id] = SCENES[si];

    /* ---------- 颜色工具 ---------- */

    function hexToRgb(hex) {
        var s = String(hex || '#000000').replace('#', '').trim();
        if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
        var n = parseInt(s, 16);
        if (!isFinite(n)) n = 0;
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }

    function copyColors(list) {
        var out = [];
        for (var i = 0; i < list.length; i++) out.push(list[i].slice());
        return out;
    }

    function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

    function warn(msg) {
        try { console.warn('[RMLabBG] ' + msg); } catch (e) { /* ignore */ }
    }

    /* ---------- 渲染实例 ---------- */

    function createRenderer(canvas, options) {
        options = options || {};
        if (!canvas) return null;

        var gl = null;
        try {
            gl = canvas.getContext('webgl', {
                alpha: false, antialias: false, depth: false, stencil: false,
                premultipliedAlpha: false, powerPreference: options.preview ? 'low-power' : 'high-performance'
            }) || canvas.getContext('experimental-webgl');
        } catch (e) { gl = null; }
        if (!gl) return null;

        var isPreview = !!options.preview;
        var targetFps = options.fps || (isPreview ? 24 : 30);
        var MIN_FRAME = 1 / targetFps - 0.002;

        var quad = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);

        canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });

        /* 2D 叠加层：供 kind:'2d' 的 Canvas2D 场景使用，默认隐藏 */
        var layer2d = document.createElement('canvas');
        layer2d.className = 'bg-2d-layer';
        layer2d.setAttribute('aria-hidden', 'true');
        if (canvas.parentNode) canvas.parentNode.insertBefore(layer2d, canvas.nextSibling);
        var ctx2d = layer2d.getContext('2d');

        var programs = new Map();
        var textures = new Map();

        /* ---------- 贴图 ---------- */

        function getTexture(src, label, repeat) {
            if (!src) return null;
            var entry = textures.get(src);
            if (entry) return entry;
            var tex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, tex);
            var wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([150, 152, 156, 255]));
            entry = { tex: tex, ready: false };
            textures.set(src, entry);
            var img = new Image();
            img.onload = function () {
                gl.bindTexture(gl.TEXTURE_2D, tex);
                gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
                gl.bindTexture(gl.TEXTURE_2D, null);
                entry.ready = true;
                if (currentScene && !running) render(0);
            };
            img.onerror = function () { warn('贴图加载失败: ' + (label || 'unknown')); };
            img.src = src;
            return entry;
        }

        /* ---------- 着色器程序 ---------- */

        function compileShader(type, src) {
            var sh = gl.createShader(type);
            gl.shaderSource(sh, src);
            gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
                var log = gl.getShaderInfoLog(sh);
                gl.deleteShader(sh);
                throw new Error('着色器编译失败：' + log);
            }
            return sh;
        }

        function getProgram(scene) {
            var cached = programs.get(scene.id);
            if (cached) return cached;
            var vs = compileShader(gl.VERTEX_SHADER, VERT);
            var fs = compileShader(gl.FRAGMENT_SHADER, scene.fragment);
            var prog = gl.createProgram();
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.bindAttribLocation(prog, 0, 'aPos');
            gl.linkProgram(prog);
            gl.deleteShader(vs);
            gl.deleteShader(fs);
            if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
                var log = gl.getProgramInfoLog(prog);
                gl.deleteProgram(prog);
                throw new Error('程序链接失败：' + log);
            }
            var loc = {};
            var count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
            for (var i = 0; i < count; i++) {
                var info = gl.getActiveUniform(prog, i);
                if (!info) continue;
                loc[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog, info.name);
            }
            var entry = { program: prog, loc: loc };
            programs.set(scene.id, entry);
            return entry;
        }

        /* ---------- 运行状态 ---------- */

        var currentScene = null;
        var running = false;
        var rafId = 0;
        var time = 0;
        var colorsNow = [];
        var colorsTarget = [];
        var cssW = 1, cssH = 1, ratio = 1;
        var quality = 1;
        var frameEma = 1 / 60;
        var adaptAcc = 0;
        var adaptWait = 1.6;
        var lastTs = 0;
        var frameAcc = 0;

        /* 指针与活动强度（每个实例独立，互不影响） */
        var ptr = { tx: 0.5, ty: 0.5, x: 0.5, y: 0.5, inWin: false };
        var pst = { x: 0, y: 0, vx: 0, vy: 0, force: 0, seen: false };
        var activity = 0;
        var lastMX = null, lastMY = null;
        var pressed = false;
        var ptrJump = true;

        var sceneStates = new Map();
        var partStore = new Map();

        /* ---------- 粒子系统（瀑布 / 月夜落水） ---------- */

        function createParticles() {
            var p = {
                kind: 'ripple',
                drops: [], leaves: [], dropIndex: 0, nextDropAt: 0,
                dropsPacked: new Float32Array(32),
                leavesPacked: new Float32Array(24)
            };
            for (var i = 0; i < 8; i++) p.drops.push({ x: 0.5, y: 0.5, at: -999, hard: 0 });
            for (var j = 0; j < 6; j++) {
                p.leaves.push({ alive: false, x: 0, y: 0, vx: 0, vy: 0, turn: 0, spin: 0, pace: 0, half: 0, wait: 0 });
            }
            return p;
        }

        function initParticles(p, kind) {
            var aspect = cssW / Math.max(cssH, 1);
            p.kind = kind;
            p.dropIndex = 3;
            p.nextDropAt = 0.5 + Math.random() * 0.8;
            for (var i = 0; i < 8; i++) p.drops[i] = { x: 0, y: 0, at: -999, hard: 0 };
            for (var n = 0; n < 3; n++) {
                p.drops[n] = {
                    x: 0.08 + 0.84 * Math.random(),
                    y: Math.random(),
                    at: -(0.7 + 0.8 * n),
                    hard: 0.55 + 0.25 * Math.random()
                };
            }
            for (var j = 0; j < 6; j++) {
                var l = p.leaves[j];
                l.alive = false; l.x = 0; l.y = 0; l.vx = 0; l.vy = 0;
                l.turn = 0; l.spin = 0; l.pace = 0; l.half = 0; l.wait = 0;
            }
            if (kind === 'ripple') {
                for (var k = 0; k < 4; k++) {
                    var lf = p.leaves[k];
                    lf.alive = true;
                    lf.x = aspect * (0.12 + 0.76 * Math.random());
                    lf.y = 0.12 + 0.76 * Math.random();
                    lf.pace = 0.014 + 0.02 * Math.random();
                    var a = Math.random() * Math.PI * 2;
                    lf.vx = lf.pace * Math.cos(a);
                    lf.vy = lf.pace * Math.sin(a);
                    lf.turn = Math.random() * 6.28;
                    lf.spin = (Math.random() - 0.5) * 0.3;
                    lf.half = 0.042 + 0.022 * Math.random();
                    lf.wait = 0;
                }
            }
            packParticles(p, aspect);
        }

        function addDrop(p, x, y, hard, t) {
            p.drops[p.dropIndex] = { x: clamp01(x), y: clamp01(y), at: t, hard: hard };
            p.dropIndex = (p.dropIndex + 1) % 8;
        }

        function spawnLeaf(p, l, aspect) {
            var at = Math.random() * 2 * (aspect + 1);
            var nx = 0, ny = 0;
            if (at < aspect) { l.x = at; l.y = -0.07; ny = 1; }
            else if (at < aspect + 1) { l.x = aspect + 0.07; l.y = at - aspect; nx = -1; }
            else if (at < 2 * aspect + 1) { l.x = at - aspect - 1; l.y = 1.07; ny = -1; }
            else { l.x = -0.07; l.y = at - 2 * aspect - 1; nx = 1; }
            var a = Math.atan2(ny, nx) + (Math.random() - 0.5) * 1.9;
            l.pace = 0.014 + 0.02 * Math.random();
            l.vx = l.pace * Math.cos(a);
            l.vy = l.pace * Math.sin(a);
            l.turn = Math.random() * 6.28;
            l.spin = (Math.random() - 0.5) * 0.3;
            l.half = 0.042 + 0.022 * Math.random();
            l.alive = true;
            l.wait = 0;
        }

        function packParticles(p, aspect) {
            var drops = p.dropsPacked, leaves = p.leavesPacked;
            for (var i = 0; i < 8; i++) {
                var d = p.drops[i];
                drops[4 * i] = d.x;
                drops[4 * i + 1] = d.y;
                drops[4 * i + 2] = d.at;
                drops[4 * i + 3] = d.hard;
            }
            for (var j = 0; j < 6; j++) {
                var l = p.leaves[j];
                var k = 4 * j;
                if (l.alive) {
                    leaves[k] = l.x / aspect;
                    leaves[k + 1] = l.y;
                    leaves[k + 2] = l.turn;
                    leaves[k + 3] = l.half;
                } else {
                    leaves[k] = 0; leaves[k + 1] = 0; leaves[k + 2] = 0; leaves[k + 3] = 0;
                }
            }
        }

        function stepParticles(p, dt, aspect, t, act) {
            if (t >= p.nextDropAt) {
                addDrop(p, 0.08 + 0.84 * Math.random(), Math.random(), 0.35 + 0.35 * Math.random(), t);
                p.nextDropAt = t + 2.4 + Math.random() * 2.2 - act * 0.9;
                if (p.nextDropAt < t + 0.6) p.nextDropAt = t + 0.6;
            }
            if (dt <= 0) { packParticles(p, aspect); return; }
            if (p.kind !== 'ripple') { packParticles(p, aspect); return; }
            var alive = 0;
            for (var i = 0; i < 6; i++) {
                var l = p.leaves[i];
                if (!l.alive) {
                    l.wait -= dt;
                    if (l.wait <= 0) spawnLeaf(p, l, aspect);
                    continue;
                }
                var a = (Math.random() - 0.5) * 1.2 * dt;
                var sinA = Math.sin(a), cosA = Math.cos(a);
                var vx = l.vx * cosA - l.vy * sinA;
                var vy = l.vx * sinA + l.vy * cosA;
                l.vx = vx; l.vy = vy;
                for (var j = 0; j < 8; j++) {
                    var d = p.drops[j];
                    var age = t - d.at;
                    if (d.hard <= 0 || age <= 0 || age >= 3.4) continue;
                    var ox = l.x - d.x * aspect;
                    var oy = l.y - (0.08 + 0.84 * d.y);
                    var far = Math.sqrt(ox * ox + oy * oy);
                    var u = far - 0.34 * (1 - Math.exp(-0.7 * age));
                    var push = Math.exp(-u * u / 0.0012) * d.hard * (1 - age / 3.4);
                    if (far > 0.001 && push > 0.01) {
                        l.vx += ox / far * 0.55 * push * dt;
                        l.vy += oy / far * 0.55 * push * dt;
                        l.turn += 1.4 * push * dt;
                    }
                }
                var sp = Math.sqrt(l.vx * l.vx + l.vy * l.vy);
                if (sp > 0.0001) {
                    var kk = 1 + (l.pace - sp) / sp * Math.min(1, 0.7 * dt);
                    l.vx *= kk; l.vy *= kk;
                }
                l.x += l.vx * dt;
                l.y += l.vy * dt;
                l.turn += l.spin * dt;
                if (l.x < -0.09 || l.x > aspect + 0.09 || l.y < -0.09 || l.y > 1.09) {
                    l.alive = false;
                    l.wait = 1 + 5 * Math.random();
                } else {
                    alive++;
                }
            }
            var guard = 0;
            while (alive < 2 && guard < 6) {
                var placed = false;
                for (var q = 0; q < 6; q++) {
                    if (!p.leaves[q].alive) {
                        spawnLeaf(p, p.leaves[q], aspect);
                        alive++;
                        placed = true;
                        break;
                    }
                }
                if (!placed) break;
                guard++;
            }
            packParticles(p, aspect);
        }

        /* ---------- 水墨流体密度场模拟 ---------- */

        var InkSim = (function () {
            var prog = null, loc = {}, failed = false;
            var tex = [null, null], fbo = [null, null];
            var simW = 0, simH = 0, idx = 0;
            var prevX = 0.5, prevY = 0.5, hasPrev = false;

            function build() {
                if (prog || failed) return !!prog;
                try {
                    var simScene = null;
                    for (var s = 0; s < SCENES.length; s++) {
                        if (SCENES[s].sim === 'ink') { simScene = SCENES[s]; break; }
                    }
                    if (!simScene || !simScene.simFragment) { failed = true; return false; }
                    var vs = compileShader(gl.VERTEX_SHADER, VERT);
                    var fs = compileShader(gl.FRAGMENT_SHADER, simScene.simFragment);
                    var p = gl.createProgram();
                    gl.attachShader(p, vs);
                    gl.attachShader(p, fs);
                    gl.bindAttribLocation(p, 0, 'aPos');
                    gl.linkProgram(p);
                    gl.deleteShader(vs);
                    gl.deleteShader(fs);
                    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
                        gl.deleteProgram(p);
                        failed = true;
                        return false;
                    }
                    prog = p;
                    var n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
                    for (var k = 0; k < n; k++) {
                        var info = gl.getActiveUniform(prog, k);
                        if (!info) continue;
                        loc[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog, info.name);
                    }
                    return true;
                } catch (err) {
                    warn('ink sim: ' + err.message);
                    failed = true;
                    prog = null;
                    return false;
                }
            }

            function destroyTargets() {
                for (var i = 0; i < 2; i++) {
                    if (tex[i]) { gl.deleteTexture(tex[i]); tex[i] = null; }
                    if (fbo[i]) { gl.deleteFramebuffer(fbo[i]); fbo[i] = null; }
                }
            }

            function ensureSize() {
                var w = canvas.width || 1, h = canvas.height || 1;
                var aspect = w / Math.max(h, 1);
                var sh = Math.round(Math.sqrt(140000 / Math.max(aspect, 0.2)));
                sh = Math.max(80, Math.min(560, sh));
                var sw = Math.round(aspect * sh);
                sw = Math.max(80, Math.min(720, sw));
                if (sw === simW && sh === simH && tex[0]) return;
                destroyTargets();
                simW = sw;
                simH = sh;
                for (var i = 0; i < 2; i++) {
                    var t = gl.createTexture();
                    gl.bindTexture(gl.TEXTURE_2D, t);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, simW, simH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
                    var f = gl.createFramebuffer();
                    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
                    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
                    tex[i] = t;
                    fbo[i] = f;
                }
                gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                gl.bindTexture(gl.TEXTURE_2D, null);
                hasPrev = false;
                gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[0]);
                var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
                gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                if (!ok) {
                    warn('ink sim framebuffer incomplete');
                    destroyTargets();
                    failed = true;
                }
            }

            function runPass(dt, t, aspect, mx, my, pmx, pmy, vx, vy, force, press, active) {
                var src = idx, dst = 1 - idx;
                gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[dst]);
                gl.viewport(0, 0, simW, simH);
                gl.useProgram(prog);
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, tex[src]);
                if (loc.uPrev) gl.uniform1i(loc.uPrev, 0);
                if (loc.uSimRes) gl.uniform2f(loc.uSimRes, simW, simH);
                if (loc.uTime) gl.uniform1f(loc.uTime, t);
                if (loc.uDt) gl.uniform1f(loc.uDt, dt);
                if (loc.uMouse) gl.uniform2f(loc.uMouse, mx, my);
                if (loc.uMousePrev) gl.uniform2f(loc.uMousePrev, pmx, pmy);
                if (loc.uVel) gl.uniform2f(loc.uVel, vx, vy);
                if (loc.uForce) gl.uniform1f(loc.uForce, force);
                if (loc.uPress) gl.uniform1f(loc.uPress, press);
                if (loc.uActive) gl.uniform1f(loc.uActive, active);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                gl.viewport(0, 0, canvas.width, canvas.height);
                idx = dst;
            }

            function clearTargets() {
                gl.disable(gl.BLEND);
                gl.clearColor(0, 0, 0, 1);
                for (var i = 0; i < 2; i++) {
                    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[i]);
                    gl.clear(gl.COLOR_BUFFER_BIT);
                }
                gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                idx = 0;
            }

            function reset() {
                if (!build()) return;
                ensureSize();
                if (!fbo[0] || failed) return;
                clearTargets();
                var aspect = simW / simH;
                runPass(0.45, 0.35, aspect, 0.5, 0.5, 0.5, 0.5, 0, 0, 0, 0, 0);
                prevX = 0.5; prevY = 0.5; hasPrev = true;
            }

            function step(dt, t, pointer, jump, pstate, isDown) {
                if (!build()) return;
                ensureSize();
                if (!fbo[0] || failed) return;
                var aspect = simW / simH;
                var curX = pointer.x, curY = pointer.y;
                if (!hasPrev || jump) { prevX = curX; prevY = curY; hasPrev = true; }
                var vx = 0, vy = 0;
                if (dt > 0.0005) {
                    vx = (curX - prevX) * aspect / dt;
                    vy = (curY - prevY) / dt;
                    var sp = Math.sqrt(vx * vx + vy * vy);
                    if (sp > 2.2) { vx = vx / sp * 2.2; vy = vy / sp * 2.2; }
                }
                var d = Math.min(dt, 0.08);
                if (d < 0.001) d = 0.016;
                runPass(d, t, aspect, curX, curY, prevX, prevY, vx, vy,
                    pstate.force, isDown ? 1 : 0, pointer.inWin ? 1 : 0);
                prevX = curX; prevY = curY;
            }

            function getTexture() { return tex[idx]; }

            return { reset: reset, step: step, getTexture: getTexture };
        })();

        /* ---------- 尺寸 ---------- */

        function resize() {
            var w = canvas.clientWidth || 0;
            var h = canvas.clientHeight || 0;
            if (!w || !h) return;
            cssW = w; cssH = h;
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            var sc = dpr * quality;
            var budget = w < 768 ? 650000 : 2300000;
            if (isPreview) budget = 360000;
            if (w * h * sc * sc > budget) sc = Math.sqrt(budget / (w * h));
            sc = Math.max(0.35, sc);
            var bw = Math.max(1, Math.round(w * sc));
            var bh = Math.max(1, Math.round(h * sc));
            if (canvas.width !== bw || canvas.height !== bh) {
                canvas.width = bw;
                canvas.height = bh;
            }
            ratio = bw / w;
            gl.viewport(0, 0, bw, bh);
        }

        /* ---------- 指针 ---------- */

        function onPointerMove(e) {
            var r = canvas.getBoundingClientRect();
            if (!r.width || !r.height) return;
            var x = (e.clientX - r.left) / r.width;
            var y = (e.clientY - r.top) / r.height;
            if (x < -0.02 || x > 1.02 || y < -0.02 || y > 1.02) {
                if (ptr.inWin) leavePointer();
                return;
            }
            if (!ptr.inWin) ptrJump = true;
            ptr.tx = clamp01(x);
            ptr.ty = 1 - clamp01(y);
            ptr.inWin = true;
            if (lastMX !== null) {
                var dx = e.clientX - lastMX, dy = e.clientY - lastMY;
                activity = Math.min(1, activity + Math.sqrt(dx * dx + dy * dy) / Math.max(r.height, 1) * 3.5);
            }
            lastMX = e.clientX;
            lastMY = e.clientY;
        }

        function leavePointer() {
            ptr.inWin = false;
            pressed = false;
            lastMX = null;
            lastMY = null;
        }

        function onPointerDown(e) {
            if (e.button != null && e.button !== 0) return;
            if (!ptr.inWin || !currentScene) return;
            if (!isPreview && e.target && e.target.closest && e.target.closest('button, a, input, textarea, select, .bg-picker, .bg-panel, .bg-drawer, .bg-drawer-overlay, .search-bar, .context-menu')) return;
            if (isPreview && e.target !== canvas) return;
            pressed = true;
            var scene = currentScene;
            if (!scene.particles) return;
            var p = partStore.get(scene.id);
            if (!p) return;
            addDrop(p, 0.06 + 0.88 * ptr.tx, 1 - ptr.ty, 0.95, time);
            if (!running) render(0);
        }

        function onPointerUp() { pressed = false; }

        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('pointerdown', onPointerDown, { passive: true });
        window.addEventListener('pointerup', onPointerUp, { passive: true });
        window.addEventListener('pointercancel', onPointerUp, { passive: true });
        document.addEventListener('mouseleave', leavePointer);
        document.documentElement.addEventListener('mouseleave', leavePointer);
        window.addEventListener('blur', leavePointer);

        function stepPointer(dt) {
            var aspect = cssW / Math.max(cssH, 1);
            var tx = (ptr.tx - 0.5) * aspect;
            var ty = ptr.ty - 0.5;
            var k = 1 - Math.exp(-dt * 5);
            if (ptr.inWin && !pst.seen) {
                pst.x = tx; pst.y = ty;
                pst.vx = 0; pst.vy = 0;
                pst.seen = true;
            }
            var dx = tx - pst.x, dy = ty - pst.y;
            pst.x += dx * k;
            pst.y += dy * k;
            pst.vx += (dx - pst.vx) * k;
            pst.vy += (dy - pst.vy) * k;
            var target = ptr.inWin ? Math.min(1, Math.sqrt(dx * dx + dy * dy) * 6) : 0;
            if (target < 0.004) target = 0;
            var rate = target > pst.force ? 8 : 1.2;
            pst.force += (target - pst.force) * (1 - Math.exp(-dt * rate));
            if (pst.force < 0.002 && target === 0) pst.force = 0;
        }

        /* ---------- 渲染 ---------- */

        var env = {
            time: 0, dt: 0, force: 0, activity: 0, aspect: 1, ratio: 1,
            px: 0, py: 0, pullX: 0, pullY: 0, mouseX: 0.5, mouseY: 0.5,
            colors: null, inWin: false, rawX: 0.5, rawY: 0.5,
            ctx: null, w: 0, h: 0, dpr: 1,
            state: null, drops: null, leaves: null, loc: null, set: null
        };
        function envSet(name, v) {
            var l = env.loc ? env.loc[name] : null;
            if (l == null) return;
            if (typeof v === 'number') gl.uniform1f(l, v);
            else if (v && v.length === 2) gl.uniform2f(l, v[0], v[1]);
            else if (v && v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
            else if (v && v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]);
            else if (v && v.length) gl.uniform4fv(l, v);
        }
        env.set = envSet;

        function render(dt) {
            var scene = currentScene;
            if (!scene) return;
            var is2d = scene.kind === '2d';
            var prog = null;
            if (!is2d) {
                try {
                    prog = getProgram(scene);
                } catch (err) {
                    warn('[' + scene.id + '] ' + err.message);
                    return;
                }
            }
            var aspect = cssW / Math.max(cssH, 1);

            if (dt > 0) {
                var k2 = 1 - Math.exp(-dt * 4);
                ptr.x += (ptr.tx - ptr.x) * k2;
                ptr.y += (ptr.ty - ptr.y) * k2;
                stepPointer(dt);
                activity *= Math.exp(-dt * 1.4);
                if (activity < 0.002) activity = 0;
            }

            var kc = dt > 0 ? 1 - Math.exp(-dt * 3.2) : 1;
            for (var i = 0; i < colorsNow.length; i++) {
                var a = colorsNow[i], b = colorsTarget[i];
                if (!b) continue;
                a[0] += (b[0] - a[0]) * kc;
                a[1] += (b[1] - a[1]) * kc;
                a[2] += (b[2] - a[2]) * kc;
            }

            if (scene.particles) {
                var p = partStore.get(scene.id);
                if (!p) {
                    p = createParticles();
                    partStore.set(scene.id, p);
                    initParticles(p, scene.particles);
                }
                if (dt > 0) stepParticles(p, dt, aspect, time, activity);
                env.drops = p.dropsPacked;
                env.leaves = p.leavesPacked;
            } else {
                env.drops = null;
                env.leaves = null;
            }

            env.time = time;
            env.dt = dt;
            env.force = pst.force;
            env.activity = activity;
            env.aspect = aspect;
            env.ratio = ratio;
            env.px = pst.x;
            env.py = pst.y;
            env.pullX = pst.vx;
            env.pullY = pst.vy;
            env.mouseX = ptr.x;
            env.mouseY = ptr.y;
            env.colors = colorsNow;
            env.inWin = ptr.inWin;
            env.rawX = ptr.tx;
            env.rawY = ptr.ty;
            env.loc = prog ? prog.loc : null;
            if (!sceneStates.has(scene.id)) sceneStates.set(scene.id, {});
            env.state = sceneStates.get(scene.id);

            /* 2D 场景：在叠加画布上按 CSS 像素直接绘制（Canvas2D 复刻效果） */
            if (is2d) {
                var dpr2 = Math.min(window.devicePixelRatio || 1, 2);
                var bw2 = Math.max(1, Math.round(cssW * dpr2));
                var bh2 = Math.max(1, Math.round(cssH * dpr2));
                if (layer2d.width !== bw2 || layer2d.height !== bh2) {
                    layer2d.width = bw2;
                    layer2d.height = bh2;
                }
                if (layer2d.style.display !== 'block') layer2d.style.display = 'block';
                env.ctx = ctx2d;
                env.w = cssW;
                env.h = cssH;
                env.dpr = dpr2;
                if (scene.step) scene.step(env);
                if (scene.draw2d) scene.draw2d(env);
                return;
            }
            if (layer2d.style.display !== 'none') layer2d.style.display = 'none';

            if (scene.sim === 'ink') {
                InkSim.step(dt, time, ptr, ptrJump, pst, pressed);
                ptrJump = false;
            }

            gl.useProgram(prog.program);
            var uRes = prog.loc.uRes, uTime = prog.loc.uTime, uMouse = prog.loc.uMouse, uForce = prog.loc.uForce;
            if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
            if (uTime) gl.uniform1f(uTime, time);
            if (uMouse) gl.uniform2f(uMouse, ptr.x, ptr.y);
            if (uForce) gl.uniform1f(uForce, pst.force);

            for (var c = 0; c < scene.colors.length; c++) {
                var l = prog.loc[scene.colors[c]];
                var col = colorsNow[c];
                if (l && col) gl.uniform4f(l, col[0], col[1], col[2], 1);
            }

            if (scene.sim === 'ink') {
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, InkSim.getTexture());
                if (prog.loc.uInk) gl.uniform1i(prog.loc.uInk, 0);
            }

            var texUnit = 0;
            if (scene.textureSrc) {
                var texEntry = getTexture(scene.textureSrc, scene.id);
                if (texEntry) {
                    gl.activeTexture(gl.TEXTURE0 + texUnit);
                    gl.bindTexture(gl.TEXTURE_2D, texEntry.tex);
                    var tl = prog.loc[scene.textureUniform];
                    if (tl) gl.uniform1i(tl, texUnit);
                }
                texUnit++;
            }
            if (scene.textures) {
                for (var tu in scene.textures) {
                    if (!Object.prototype.hasOwnProperty.call(scene.textures, tu)) continue;
                    var rp = !!(scene.repeatTextures && scene.repeatTextures.indexOf(tu) >= 0);
                    var te = getTexture(scene.textures[tu], scene.id + '/' + tu, rp);
                    if (te) {
                        gl.activeTexture(gl.TEXTURE0 + texUnit);
                        gl.bindTexture(gl.TEXTURE_2D, te.tex);
                        var ul = prog.loc[tu];
                        if (ul) gl.uniform1i(ul, texUnit);
                    }
                    texUnit++;
                }
            }

            if (scene.step) scene.step(env);

            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        /* ---------- 主循环 ---------- */

        function loop(ts) {
            if (!running) { rafId = 0; return; }
            rafId = requestAnimationFrame(loop);
            if (!lastTs) { lastTs = ts; return; }
            var raw = (ts - lastTs) / 1000;
            lastTs = ts;
            if (raw <= 0) return;
            if (raw > 0.25) raw = 0.25;
            if (document.hidden) { frameAcc = 0; return; }

            /* 按真实时间累计后再节流到目标帧率：
               高刷新率屏幕（120/144/240Hz）上不会因丢帧导致时间变慢、
               动画看起来像暂停；同时保留 30fps / 24fps 的渲染节流。 */
            frameAcc += raw;
            if (frameAcc < MIN_FRAME) return;
            var dt = Math.min(frameAcc, 0.1);
            frameAcc = 0;
            frameEma += (dt - frameEma) * 0.12;

            /* 持续掉帧时降低渲染分辨率（预览实例保持稳定画质） */
            if (!isPreview) {
                if (adaptWait > 0) {
                    adaptWait -= dt;
                } else if (frameEma > 1 / 24 && quality > 0.56) {
                    adaptAcc += dt;
                    if (adaptAcc > 1.8) {
                        quality = Math.max(0.55, quality * 0.84);
                        adaptAcc = 0;
                        adaptWait = 1.8;
                        resize();
                    }
                } else {
                    adaptAcc = 0;
                }
            }

            time += dt;
            render(dt);
        }

        /* ---------- 对外接口 ---------- */

        function start(sceneId, colors) {
            return startScene(sceneById[sceneId], colors);
        }

        /* 允许调用方传入独立的场景对象：抽屉预览用低清贴图副本，
           与主背景共用同一份场景定义而不改动其中的高清贴图字段。 */
        function startScene(scene, colors) {
            if (!scene) return false;
            if (scene.kind !== '2d') {
                try {
                    getProgram(scene);
                } catch (err) {
                    warn('[' + scene.id + '] ' + err.message);
                    return false;
                }
            }
            stop();
            currentScene = scene;
            time = 0;
            pointerReset();
            quality = 1;
            frameEma = 1 / 60;
            adaptAcc = 0;
            adaptWait = 1.6;
            lastTs = 0;
            frameAcc = 0;
            setColors(colors, true);
            resize();
            if (scene.particles) {
                var p = partStore.get(scene.id);
                if (!p) { p = createParticles(); partStore.set(scene.id, p); }
                initParticles(p, scene.particles);
            }
            if (scene.sim === 'ink') InkSim.reset();
            pressed = false;
            ptrJump = true;
            render(0);
            running = true;
            rafId = requestAnimationFrame(loop);
            return true;
        }

        function pointerReset() {
            ptr.x = 0.5; ptr.y = 0.5;
            pst.x = 0; pst.y = 0; pst.vx = 0; pst.vy = 0; pst.force = 0; pst.seen = false;
            activity = 0;
        }

        function stop() {
            running = false;
            if (rafId) cancelAnimationFrame(rafId);
            rafId = 0;
            if (layer2d && layer2d.style.display !== 'none') layer2d.style.display = 'none';
        }

        function setColors(colors, snap) {
            var list = [];
            if (colors && colors.length) {
                for (var i = 0; i < colors.length; i++) list.push(hexToRgb(colors[i]));
            }
            colorsTarget = list;
            if (snap || !colorsNow.length) {
                colorsNow = copyColors(colorsTarget);
            } else if (!running) {
                colorsNow = copyColors(colorsTarget);
                if (currentScene) render(0);
            }
            /* 截断旧数组长度不足的情况 */
            while (colorsNow.length < colorsTarget.length) colorsNow.push(colorsTarget[colorsNow.length].slice());
        }

        return {
            start: start,
            startScene: startScene,
            stop: stop,
            resize: function () {
                if (!currentScene) return;
                resize();
                render(0);
            },
            setColors: function (colors) { setColors(colors, false); },
            isRunning: function () { return running; },
            sceneId: function () { return currentScene ? currentScene.id : null; }
        };
    }

    window.RMLabBG = {
        scenes: SCENES,
        isSupported: function () { return supported; },
        create: function (canvas, options) {
            if (!supported) return null;
            return createRenderer(canvas, options);
        }
    };
})();
