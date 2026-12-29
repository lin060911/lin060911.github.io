(function initIconLab() {
    'use strict';

    var SCENES = window.ICON_LAB_SCENES || [];
    var STORAGE_KEY = 'navIconLabSelection';
    var listEl = document.getElementById('sceneList');
    var selCountEl = document.getElementById('selCount');
    var selSummaryEl = document.getElementById('selSummary');
    var clearBtn = document.getElementById('clearBtn');
    var copyTextBtn = document.getElementById('copyTextBtn');
    var copyJsonBtn = document.getElementById('copyJsonBtn');
    var toastEl = document.getElementById('toast');
    if (!listEl || !SCENES.length) return;

    var state = loadState();
    var cardEls = {};
    var toastTimer = 0;

    function loadState() {
        var out = {};
        try {
            var raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (!raw || typeof raw !== 'object') return out;
            SCENES.forEach(function (scene) {
                var icon = raw[scene.id];
                if (typeof icon === 'string' && scene.candidates.indexOf(icon) >= 0) {
                    out[scene.id] = icon;
                }
            });
        } catch (e) { /* ignore */ }
        return out;
    }

    function saveState() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
    }

    function pad2(n) { return (n < 10 ? '0' : '') + n; }

    function coverGradient(scene) {
        var g = scene.grad || ['#0c1222', '#334155', '#94a3b8'];
        if (g.length <= 2) {
            return 'linear-gradient(135deg, ' + g[0] + ' 0%, ' + (g[1] || g[0]) + ' 100%)';
        }
        if (g.length === 3) {
            return 'linear-gradient(135deg, ' + g[0] + ' 0%, ' + g[1] + ' 52%, ' + g[2] + ' 100%)';
        }
        return 'linear-gradient(135deg, ' + g[0] + ' 0%, ' + g[1] + ' 34%, ' + g[2] + ' 70%, ' + g[g.length - 1] + ' 100%)';
    }

    function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
    }

    function buildList() {
        var html = '';
        SCENES.forEach(function (scene, idx) {
            var coverCls = 'scene-cover' + (scene.id === 'opart' ? ' light-cover' : '');
            html += '<article class="scene-card" data-scene="' + scene.id + '" style="--accent:' + scene.accent + '">'
                + '<div class="scene-info">'
                + '<div class="' + coverCls + '" style="background:' + coverGradient(scene) + '">'
                + '<span class="scene-num">' + pad2(idx + 1) + '</span>'
                + '<i class="fas fa-' + scene.current + ' scene-cover-icon" aria-hidden="true"></i>'
                + '</div>'
                + '<div class="scene-text">'
                + '<div class="scene-title"><h2>' + scene.name + '</h2><em>' + scene.en + '</em></div>'
                + '<div class="scene-current">当前 <i class="fas fa-' + scene.current + '" aria-hidden="true"></i> <code>fa-' + scene.current + '</code></div>'
                + '<div class="scene-picked" hidden></div>'
                + '</div>'
                + '</div>'
                + '<div class="cand-grid" role="group" aria-label="' + scene.name + ' 的候选图标">';
            scene.candidates.forEach(function (icon) {
                var isCur = icon === scene.current;
                html += '<button type="button" class="cand' + (isCur ? ' is-current' : '') + '" data-scene="' + scene.id + '" data-icon="' + icon + '" aria-pressed="false" title="fa-' + icon + (isCur ? '（当前）' : '') + '">'
                    + '<i class="fas fa-' + icon + ' cand-icon" aria-hidden="true"></i>'
                    + '<span class="cand-name">' + icon + '</span>'
                    + '<i class="fas fa-check cand-check" aria-hidden="true"></i>'
                    + '</button>';
            });
            html += '</div></article>';
        });
        listEl.innerHTML = html;
        Array.prototype.forEach.call(listEl.querySelectorAll('.scene-card'), function (card) {
            cardEls[card.dataset.scene] = card;
        });
    }

    function updateCard(scene) {
        var card = cardEls[scene.id];
        if (!card) return;
        var picked = state[scene.id] || '';
        var shown = picked || scene.current;
        card.classList.toggle('has-pick', !!picked);
        var coverIcon = card.querySelector('.scene-cover-icon');
        if (coverIcon) coverIcon.className = 'fas fa-' + shown + ' scene-cover-icon';
        var pickedEl = card.querySelector('.scene-picked');
        if (pickedEl) {
            if (picked) {
                pickedEl.hidden = false;
                pickedEl.innerHTML = '已选 <i class="fas fa-' + picked + '" aria-hidden="true"></i> <code>fa-' + picked + '</code>';
            } else {
                pickedEl.hidden = true;
                pickedEl.textContent = '';
            }
        }
        Array.prototype.forEach.call(card.querySelectorAll('.cand'), function (btn) {
            var on = btn.dataset.icon === picked;
            btn.classList.toggle('selected', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }

    function updateBar() {
        var pickedScenes = SCENES.filter(function (s) { return !!state[s.id]; });
        if (selCountEl) selCountEl.textContent = String(pickedScenes.length);
        if (selSummaryEl) {
            if (!pickedScenes.length) {
                selSummaryEl.textContent = '还没有选择，点击候选图标开始挑选';
            } else {
                selSummaryEl.textContent = pickedScenes.slice(-3).map(function (s) {
                    return s.name + ' → ' + state[s.id];
                }).join('，') + (pickedScenes.length > 3 ? ' 等 ' + pickedScenes.length + ' 项' : '');
            }
        }
    }

    function updateAll() {
        SCENES.forEach(updateCard);
        updateBar();
    }

    listEl.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.cand') : null;
        if (!btn || !listEl.contains(btn)) return;
        var sceneId = btn.dataset.scene;
        var icon = btn.dataset.icon;
        var scene = SCENES.filter(function (s) { return s.id === sceneId; })[0];
        if (!scene) return;
        if (state[sceneId] === icon) delete state[sceneId];
        else state[sceneId] = icon;
        saveState();
        updateCard(scene);
        updateBar();
    });

    function selectionLines() {
        return SCENES.filter(function (s) { return !!state[s.id]; }).map(function (s) {
            return s.name + '（' + s.id + '）：fa-' + state[s.id];
        });
    }

    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
        }
        return Promise.resolve(fallbackCopy(text));
    }

    function fallbackCopy(text) {
        try {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.top = '-1000px';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            var ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return ok;
        } catch (e) { return false; }
    }

    if (copyTextBtn) {
        copyTextBtn.addEventListener('click', function () {
            var lines = selectionLines();
            if (!lines.length) {
                showToast('还没有选择图标');
                return;
            }
            var text = '背景图标选择：\n' + lines.join('\n');
            copyText(text).then(function (ok) {
                if (ok) showToast('已复制 ' + lines.length + ' 项图标选择');
                else window.prompt('复制失败，请手动复制下面的内容：', text);
            });
        });
    }

    if (copyJsonBtn) {
        copyJsonBtn.addEventListener('click', function () {
            var keys = Object.keys(state);
            if (!keys.length) {
                showToast('还没有选择图标');
                return;
            }
            var text = JSON.stringify(state, null, 2);
            copyText(text).then(function (ok) {
                if (ok) showToast('已复制 JSON 结果');
                else window.prompt('复制失败，请手动复制下面的内容：', text);
            });
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener('click', function () {
            if (!Object.keys(state).length) {
                showToast('还没有选择可清空');
                return;
            }
            state = {};
            saveState();
            updateAll();
            showToast('已清空所有选择');
        });
    }

    buildList();
    updateAll();
})();
