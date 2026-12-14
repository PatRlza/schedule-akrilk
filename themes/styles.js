// ============================================================
// themes/styles.js — реестр стилей оформления и P5R-движок
// ------------------------------------------------------------
// Активация: <html data-style="p5">
// Хранение:  prefs.style  (localStorage)
// API:       window.AppStyles.init({current, onChange})
//            .apply(id)  .syncChrome()  .onScreenChange(id)
//            .refreshTypography()  .flash()
// ============================================================

window.AppStyles = (function(){
  'use strict';

  var STYLES = [
    { id:'default', label:'Классика',  accent:'#4B4ADB' },
    { id:'p5',      label:'Персона 5', accent:'#E8112D' }
  ];

  var current = 'default';
  var onChangeCb = null;
  var toastTimer = null;
  var wipeTimer = null;
  var bootDone = false;

  function doc(){ return document.documentElement; }
  function find(id){
    for(var i=0;i<STYLES.length;i++){ if(STYLES[i].id===id) return STYLES[i]; }
    return null;
  }
  function reducedMotion(){
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // ---------- цвет системных полос / meta theme-color ----------
  function chromeBg(){
    var dark = doc().getAttribute('data-theme')==='dark';
    if(current==='p5') return dark ? '#0A0A0F' : '#EFE6D4';
    return dark ? '#131218' : '#F6F5FB';
  }
  function syncChrome(){
    var bg = chromeBg();
    var meta = document.querySelector('meta[name="theme-color"]');
    if(meta) meta.setAttribute('content', bg);
    try{
      if(window.AndroidBridge && window.AndroidBridge.setSystemBars){
        window.AndroidBridge.setSystemBars(doc().getAttribute('data-theme')==='dark', bg);
      }
    }catch(e){}
  }

  // ---------- тост ----------
  function toast(main, sub){
    var old = document.getElementById('apstyles-toast');
    if(old && old.parentNode) old.parentNode.removeChild(old);
    var el = document.createElement('div');
    el.id = 'apstyles-toast';
    el.className = 'apstyles-toast';
    var a = document.createElement('span');
    a.className = 'apstyles-toast-main';
    a.textContent = main;
    el.appendChild(a);
    if(sub){
      var b = document.createElement('span');
      b.className = 'apstyles-toast-sub';
      b.textContent = sub;
      el.appendChild(b);
    }
    document.body.appendChild(el);
    if(toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){
      el.classList.add('out');
      setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, 280);
    }, 2200);
  }

  // ---------- кинематографичный переход P5R (диагональные лезвия + звезда) ----------
  var wipeEl = null;
  function buildWipe(){
    if(wipeEl) return;
    var w = document.createElement('div');
    w.id = 'p5-wipe';
    w.setAttribute('aria-hidden','true');
    w.innerHTML =
      '<div class="p5-w-curtain"></div>'+
      '<div class="p5-w-blade p5-wb1"></div>'+
      '<div class="p5-w-blade p5-wb2"></div>'+
      '<div class="p5-w-blade p5-wb3"></div>'+
      '<svg class="p5-w-star" viewBox="0 0 100 100"><polygon points="50,3 63,36 98,38 70,60 79,95 50,75 21,95 30,60 2,38 37,36"/></svg>';
    document.body.appendChild(w);
    wipeEl = w;
  }

  function flash(){
    if(current!=='p5') return;
    if(!wipeEl) buildWipe();
    var el = doc();
    var sheet = document.getElementById('settings-sheet');
    var sheetOpen = !!(sheet && sheet.classList.contains('show'));
    var wasAttack = el.classList.contains('p5-attack');
    var wasWiping = wipeEl.classList.contains('p5-wiping');
    if(wasAttack) el.classList.remove('p5-attack');
    if(wasWiping) wipeEl.classList.remove('p5-wiping');
    if(wasAttack || wasWiping){
      requestAnimationFrame(function(){
        if(!sheetOpen) el.classList.add('p5-attack');
        if(wipeEl) wipeEl.classList.add('p5-wiping');
      });
    }else{
      if(!sheetOpen) el.classList.add('p5-attack');
      wipeEl.classList.add('p5-wiping');
    }
    if(wipeTimer) clearTimeout(wipeTimer);
    wipeTimer = setTimeout(function(){
      el.classList.remove('p5-attack');
      if(wipeEl) wipeEl.classList.remove('p5-wiping');
    }, 560);
  }

  // ---------- план глубины и интерактивный параллакс ----------
  var depthEl = null;
  var stageEl = null;
  var parallaxBound = false;

  function buildDepth(){
    if(!depthEl){
      var app = document.getElementById('app');
      if(app){
        var el = document.createElement('div');
        el.id = 'p5-depth';
        el.setAttribute('aria-hidden','true');
        app.insertBefore(el, app.firstChild);
        depthEl = el;
      }
    }
    if(!stageEl){
      var st = document.createElement('div');
      st.id = 'p5-stage';
      st.setAttribute('aria-hidden','true');
      st.innerHTML =
        '<div class="p5-layer p5-layer-back"></div>'+
        '<div class="p5-layer p5-layer-mid">'+
          '<svg class="p5-star p5-s1" viewBox="0 0 100 100"><polygon points="50,3 63,36 98,38 70,60 79,95 50,75 21,95 30,60 2,38 37,36"/></svg>'+
          '<svg class="p5-star p5-s2" viewBox="0 0 100 100"><polygon points="50,3 63,36 98,38 70,60 79,95 50,75 21,95 30,60 2,38 37,36"/></svg>'+
          '<svg class="p5-star p5-s3" viewBox="0 0 100 100"><polygon points="50,3 63,36 98,38 70,60 79,95 50,75 21,95 30,60 2,38 37,36"/></svg>'+
          '<div class="p5-shard p5-sh1"></div>'+
          '<div class="p5-shard p5-sh2"></div>'+
          '<div class="p5-shard p5-sh3"></div>'+
        '</div>'+
        '<div class="p5-layer p5-layer-front">'+
          '<div class="p5-slash-bar p5-sb1"></div>'+
          '<div class="p5-slash-bar p5-sb2"></div>'+
        '</div>';
      document.body.insertBefore(st, document.body.firstChild);
      stageEl = st;
    }
    buildWipe();
    bindParallax();
  }

  function bindParallax(){
    if(parallaxBound) return;
    parallaxBound = true;
    var targetX = 0, targetY = 0, curX = 0, curY = 0;
    var rafId = null;

    function tick(){
      rafId = null;
      if(current !== 'p5' || reducedMotion()) return;
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      var pxStr = curX.toFixed(4);
      var pyStr = curY.toFixed(4);
      if(stageEl){
        stageEl.style.setProperty('--p5-px', pxStr);
        stageEl.style.setProperty('--p5-py', pyStr);
      }
      if(depthEl){
        depthEl.style.setProperty('--p5-px', pxStr);
        depthEl.style.setProperty('--p5-py', pyStr);
      }
      if(Math.abs(targetX - curX) > 0.004 || Math.abs(targetY - curY) > 0.004){
        rafId = requestAnimationFrame(tick);
      }
    }
    function schedule(){
      if(current !== 'p5' || reducedMotion()) return;
      if(!rafId) rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('pointermove', function(e){
      if(current !== 'p5' || reducedMotion()) return;
      if(e.pointerType !== 'mouse' || (window.innerWidth || 0) < 768) return;
      var w = window.innerWidth || 1, h = window.innerHeight || 1;
      targetX = Math.max(-1, Math.min(1, (e.clientX / w - 0.5) * 2));
      targetY = Math.max(-1, Math.min(1, (e.clientY / h - 0.5) * 2));
      schedule();
    }, { passive: true });

    document.addEventListener('pointerdown', function(e){
      if(current !== 'p5' || reducedMotion()) return;
      var hit = e.target && e.target.closest ? e.target.closest('.day-tab, .type-toggle-btn, .mode-btn, .vt-btn, .week-badge, .gh-card, .group-item, .lesson.is-tappable .lesson-card, .btn, .topbar, .progress-card') : null;
      if(!hit) return;
      spawnHitSpark(e.clientX, e.clientY);
    }, { passive: true });
  }

  function spawnHitSpark(x, y){
    if(!x && !y) return;
    var burst = document.createElement('div');
    burst.className = 'p5-spark-burst';
    burst.style.left = x + 'px';
    burst.style.top = y + 'px';

    var core = document.createElement('span');
    core.className = 'p5-spark-core';
    core.style.setProperty('--cr', (Math.random() * 60 - 30).toFixed(1) + 'deg');
    burst.appendChild(core);

    var count = 7 + Math.floor(Math.random() * 3);
    var baseAngle = Math.random() * Math.PI * 2;
    var shapes = ['p5-sp-star', 'p5-sp-shard', 'p5-sp-tri'];
    var colors = ['p5-sc-red', 'p5-sc-gold', 'p5-sc-white'];

    for(var i = 0; i < count; i++){
      var sp = document.createElement('span');
      var sh = shapes[Math.floor(Math.random() * shapes.length)];
      var cl = colors[Math.floor(Math.random() * colors.length)];
      sp.className = 'p5-spark ' + sh + ' ' + cl;

      var ang = baseAngle + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.95;
      var dist = 18 + Math.random() * 38;
      var sx = Math.cos(ang) * dist;
      var sy = Math.sin(ang) * dist;
      var sc = 0.72 + Math.random() * 0.85;
      var rot = (Math.random() * 340 - 170);
      var dur = 240 + Math.floor(Math.random() * 170);

      sp.style.setProperty('--sx', sx.toFixed(1) + 'px');
      sp.style.setProperty('--sy', sy.toFixed(1) + 'px');
      sp.style.setProperty('--sr', rot.toFixed(0) + 'deg');
      sp.style.setProperty('--ss', sc.toFixed(2));
      sp.style.animationDuration = dur + 'ms';
      burst.appendChild(sp);
    }
    document.body.appendChild(burst);
    setTimeout(function(){ if(burst.parentNode) burst.parentNode.removeChild(burst); }, 460);
  }

  // ---------- фирменная типографика P5R (буквы вразнобой + рандомные плашки) ----------
  var ROTS = [-7, 5, -4, 8, -6, 4, -8, 6, -3, 7];
  var YOFF = [-1.5, 1.5, -1, 2, -2, 1, 0, -1.5];
  var SCALES = [1.06, 0.95, 1.1, 0.97, 1.04, 0.96, 1.08];

  function textHash(str){
    var h = 2166136261;
    for(var i = 0; i < str.length; i++){
      h ^= str.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h;
  }

  function decorateRansom(el, opts){
    if(!el) return;
    opts = opts || {};
    var raw = el.querySelector('.p5-ch') ? (el.getAttribute('data-p5-raw') || el.textContent) : el.textContent;
    raw = (raw || '').replace(/\s+/g, ' ').trim();
    if(!raw) return;
    if(el.querySelector('.p5-ch') && el.getAttribute('data-p5-raw') === raw) return;

    el.setAttribute('data-p5-raw', raw);
    el.setAttribute('aria-label', raw);
    el.classList.add('p5-ransom');
    el.textContent = '';

    var seed = textHash(raw);
    var words = raw.split(' ');
    var charPos = 0;
    var lastBoxAt = -9;

    words.forEach(function(word, wi){
      if(wi > 0) el.appendChild(document.createTextNode(' '));
      var wSpan = document.createElement('span');
      wSpan.className = 'p5-word';
      wSpan.setAttribute('aria-hidden','true');

      for(var ci = 0; ci < word.length; ci++){
        var ch = word.charAt(ci);
        var h = (seed + charPos * 37 + ci * 13) >>> 0;
        var span = document.createElement('span');
        span.className = 'p5-ch';
        span.textContent = ch;

        var isAlphaNum = /[A-Za-zА-Яа-яЁё0-9]/.test(ch);
        var rot = ROTS[h % ROTS.length] || 0;
        var yy = YOFF[(h >>> 3) % YOFF.length] || 0;
        var sc = SCALES[(h >>> 6) % SCALES.length] || 1;

        var wantBox = false;
        if(isAlphaNum && (charPos - lastBoxAt >= 3)){
          if(word.length >= 4 && ci === 0 && (h % 3 === 0)) wantBox = true;
          else if((h % 5) === 1 || (charPos === 2 && words.length === 1 && word.length >= 5)) wantBox = true;
        }
        if(wantBox){
          lastBoxAt = charPos;
          var palette = opts.palette || ['ink','red','paper'];
          var bx = palette[(h >>> 4) % palette.length] || 'ink';
          span.classList.add('p5-ch-box', 'p5-bx-' + bx);
          sc = Math.max(1.02, sc);
        }

        span.style.setProperty('--ch-r', rot + 'deg');
        span.style.setProperty('--ch-y', yy + 'px');
        span.style.setProperty('--ch-s', Number(sc).toFixed(2));
        wSpan.appendChild(span);
        charPos++;
      }
      el.appendChild(wSpan);
      charPos++;
    });
  }

  function restoreRansom(el){
    if(!el) return;
    var raw = el.getAttribute('data-p5-raw');
    if(raw != null && el.querySelector('.p5-ch')){
      el.textContent = raw;
    }
    el.classList.remove('p5-ransom');
    el.removeAttribute('data-p5-raw');
  }

  function refreshTypography(){
    var targets = [
      { sel: '.onboard h1', palette: ['ink','red','paper'] },
      { sel: '.picker-top h2', palette: ['ink','red','paper'] },
      { sel: '#current-group', palette: ['ink','red'] },
      { sel: '.p5-cmd-title', palette: ['red','paper'] },
      { sel: '.sunday-info-main', palette: ['ink','paper'] },
      { sel: '.p5-cmd-main', palette: ['red','ink','paper'] }
    ];
    targets.forEach(function(t){
      var nodes = document.querySelectorAll(t.sel);
      Array.prototype.forEach.call(nodes, function(el){
        if(current === 'p5') decorateRansom(el, { palette: t.palette });
        else restoreRansom(el);
      });
    });
  }

  // ---------- меню стилей ----------
  function buildSeg(){
    var seg = document.getElementById('style-seg');
    if(!seg || seg.getAttribute('data-built')) return;
    STYLES.forEach(function(s){
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-style-id', s.id);
      b.setAttribute('role','radio');
      b.setAttribute('aria-checked','false');
      var sw = document.createElement('span');
      sw.className = 'style-swatch';
      sw.style.background = s.accent;
      b.appendChild(sw);
      b.appendChild(document.createTextNode(s.label));
      seg.appendChild(b);
    });
    seg.setAttribute('data-built','1');
  }

  function renderSeg(){
    var seg = document.getElementById('style-seg');
    if(!seg) return;
    var btns = seg.querySelectorAll('button[data-style-id]');
    Array.prototype.forEach.call(btns, function(b){
      var on = b.getAttribute('data-style-id')===current;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function bindSeg(){
    var seg = document.getElementById('style-seg');
    if(!seg) return;
    seg.addEventListener('click', function(e){
      var btn = e.target.closest ? e.target.closest('button[data-style-id]') : null;
      if(!btn) return;
      var id = btn.getAttribute('data-style-id');
      if(id===current) return;
      if(onChangeCb) onChangeCb(id);
      apply(id);
    });
  }

  // ---------- пасхалка: логотип на экране входа ----------
  function bindEasterEgg(){
    var mark = document.querySelector('.onboard-mark');
    if(!mark || mark.getAttribute('data-egg')) return;
    mark.setAttribute('data-egg','1');
    mark.setAttribute('role','button');
    mark.setAttribute('tabindex','0');
    mark.setAttribute('title','Сменить стиль');
    var fire = function(){
      var next = (current==='p5') ? 'default' : 'p5';
      mark.classList.remove('apstyles-jag');
      void mark.offsetWidth;
      mark.classList.add('apstyles-jag');
      if(onChangeCb) onChangeCb(next);
      apply(next);
    };
    mark.addEventListener('click', fire);
    mark.addEventListener('keydown', function(e){
      if(e.key==='Enter' || e.key===' '){ e.preventDefault(); fire(); }
    });
  }

  // ---------- лучевой барабан настроек P5R (5 основных + полупрозрачные след. плитки сверху/снизу + подменю) ----------
  var DRUM_KEYS_WEB = ['appearance', 'file', 'share', 'center', 'about', 'contact', 'mygroup', 'group'];
  var DRUM_KEYS_ANDROID = ['appearance', 'file', 'share', 'notify', 'data', 'center', 'about', 'contact', 'mygroup', 'group'];
  var DRUM_SUBMENUS = {
    appearance: ['app-system', 'app-light', 'app-dark', 'app-classic', 'app-p5', 'app-demo', 'app-back'],
    share: ['share-qr', 'share-copy', 'share-native', 'share-save-this', 'share-save-both', 'share-save-next', 'share-img-this', 'share-img-both', 'share-img-next', 'share-back'],
    imgtheme: ['img-light', 'img-dark', 'img-back'],
    mygroup: ['mg-info', 'mg-set', 'mg-pick', 'mg-clear', 'mg-back']
  };
  var drumMode = 'main';
  var raysBound = false;
  var drumPos = 0;
  var drumTarget = 0;
  var drumVel = 0;
  var drumRaf = 0;
  var drumRayPool = {};
  var drumStyleCache = {};
  var drumGeo = null;
  var drumSuppressClick = false;
  var drumLiveTimer = 0;

  function isDrumLocked(){
    return drumMode === 'imgtheme';
  }

  function activeDrumKeys(){
    if(drumMode !== 'main' && DRUM_SUBMENUS[drumMode]) return DRUM_SUBMENUS[drumMode];
    return doc().classList.contains('is-android-app') ? DRUM_KEYS_ANDROID : DRUM_KEYS_WEB;
  }

  function wrapDelta(raw, n){
    return ((raw % n) + n + n / 2) % n - n / 2;
  }

  function setActiveRay(key){
    var svg = document.getElementById('p5-ray-beams');
    if(!svg) return;
    var polys = svg.querySelectorAll('.p5-ray-poly');
    Array.prototype.forEach.call(polys, function(p){
      p.classList.toggle('is-active', !!key && p.getAttribute('data-ray') === key);
    });
  }

  function cancelDrumAnim(){
    if(drumRaf){
      cancelAnimationFrame(drumRaf);
      drumRaf = 0;
    }
    drumVel = 0;
    if(drumLiveTimer){
      clearTimeout(drumLiveTimer);
      drumLiveTimer = 0;
    }
  }

  function startDrumCoast(velStepsPerMs){
    cancelDrumAnim();
    if(isDrumLocked()) return;
    drumVel = Math.max(-0.042, Math.min(0.042, velStepsPerMs));
    if(Math.abs(drumVel) < 0.00035){
      drumVel = 0;
      return;
    }
    var arena = document.getElementById('p5-radial-arena');
    if(arena) arena.classList.add('p5-drum-live');
    var prevT = performance.now();
    var step = function(now){
      var dt = Math.max(1, Math.min(40, now - prevT));
      prevT = now;
      drumPos += drumVel * dt;
      drumVel *= Math.pow(0.930, dt / 16.67);
      drumTarget = drumPos;
      renderDrum(false);
      if(Math.abs(drumVel) < 0.00018){
        drumVel = 0;
        drumRaf = 0;
        return;
      }
      drumRaf = requestAnimationFrame(step);
    };
    drumRaf = requestAnimationFrame(step);
  }

  function animateDrumTo(target){
    cancelDrumAnim();
    drumTarget = target;
    var step = function(){
      var diff = drumTarget - drumPos;
      if(Math.abs(diff) < 0.006){
        drumPos = drumTarget;
        drumRaf = 0;
        renderDrum(false);
        return;
      }
      drumPos += diff * 0.34;
      renderDrum(false);
      drumRaf = requestAnimationFrame(step);
    };
    drumRaf = requestAnimationFrame(step);
  }

  function spinDrumBy(delta){
    var sheet = document.getElementById('settings-sheet');
    var arena = document.getElementById('p5-radial-arena');
    if(current !== 'p5' || !sheet || !sheet.classList.contains('show')) return;
    if(isDrumLocked()) return;
    if(arena) arena.classList.add('p5-drum-live');
    var base = (drumRaf && drumVel === 0) ? drumTarget : drumPos;
    animateDrumTo(base + delta);
  }

  function bindRayEvents(){
    if(raysBound) return;
    raysBound = true;
    var arena = document.getElementById('p5-radial-arena');
    var sheet = document.getElementById('settings-sheet');
    var upBtn = document.getElementById('p5-drum-up');
    var downBtn = document.getElementById('p5-drum-down');

    if(upBtn){
      upBtn.addEventListener('click', function(e){
        e.stopPropagation();
        spinDrumBy(-1);
      });
    }
    if(downBtn){
      downBtn.addEventListener('click', function(e){
        e.stopPropagation();
        spinDrumBy(1);
      });
    }

    if(arena){
      arena.addEventListener('pointerover', function(e){
        var btn = e.target && e.target.closest ? e.target.closest('.p5-cmd[data-ray]') : null;
        if(btn) setActiveRay(btn.getAttribute('data-ray'));
      });
      arena.addEventListener('pointerout', function(e){
        var btn = e.target && e.target.closest ? e.target.closest('.p5-cmd[data-ray]') : null;
        if(btn) setActiveRay(null);
      });
      arena.addEventListener('focusin', function(e){
        var btn = e.target && e.target.closest ? e.target.closest('.p5-cmd[data-ray]') : null;
        if(btn) setActiveRay(btn.getAttribute('data-ray'));
      });
      arena.addEventListener('focusout', function(){
        setActiveRay(null);
      });
    }

    if(sheet){
      var dragging = false;
      var dragStartX = 0;
      var dragStartY = 0;
      var dragStartAngle = 0;
      var dragStartPos = 0;
      var dragMoved = false;
      var lastAngle = 0;
      var lastT = 0;
      var velDegPerMs = 0;

      var angleDegAt = function(cx, cy){
        var ox = (drumGeo && drumGeo.ox) ? drumGeo.ox : ((window.innerWidth || 375) - 32);
        var oy = (drumGeo && drumGeo.oy) ? drumGeo.oy : ((window.innerHeight || 667) * 0.5);
        var dxLeft = Math.max(64, ox - cx);
        return Math.atan2(cy - oy, dxLeft) * 180 / Math.PI;
      };

      sheet.addEventListener('click', function(e){
        if(drumSuppressClick){
          drumSuppressClick = false;
          e.stopPropagation();
          e.preventDefault();
        }
      }, true);

      var onStart = function(clientX, clientY, target){
        if(current !== 'p5' || !sheet.classList.contains('show')) return;
        if(isDrumLocked()) return;
        if(target && target.closest && target.closest('#p5-cmd-close, .p5-drum-nav')) return;
        cancelDrumAnim();
        dragging = true;
        dragMoved = false;
        dragStartX = clientX;
        dragStartY = clientY;
        dragStartAngle = angleDegAt(clientX, clientY);
        lastAngle = dragStartAngle;
        lastT = performance.now();
        velDegPerMs = 0;
        dragStartPos = drumPos;
      };

      var onMove = function(clientX, clientY){
        if(!dragging) return;
        var dx = clientX - dragStartX;
        var dy = clientY - dragStartY;
        var curAngle = angleDegAt(clientX, clientY);
        var now = performance.now();
        var dt = Math.max(4, now - lastT);
        var instVel = (curAngle - lastAngle) / dt;
        velDegPerMs = velDegPerMs * 0.45 + instVel * 0.55;
        lastAngle = curAngle;
        lastT = now;
        if(!dragMoved && (dx * dx + dy * dy) > 25){
          dragMoved = true;
          drumSuppressClick = true;
          dragStartAngle = curAngle;
          dragStartPos = drumPos;
          if(arena) arena.classList.add('p5-drum-live');
          if(drumGeo) drumGeo.isLive = true;
        }
        if(dragMoved){
          var stepDeg = (drumGeo && drumGeo.stepAngleDeg) ? drumGeo.stepAngleDeg : 28.5;
          drumPos = dragStartPos - (curAngle - dragStartAngle) / stepDeg;
          drumTarget = drumPos;
          renderDrum(false);
        }
      };

      var onEnd = function(){
        if(!dragging) return;
        dragging = false;
        if(dragMoved){
          var stepDeg = (drumGeo && drumGeo.stepAngleDeg) ? drumGeo.stepAngleDeg : 28.5;
          var sinceLast = performance.now() - lastT;
          var releaseVel = sinceLast > 90 ? 0 : (-velDegPerMs / stepDeg) * 1.05;
          startDrumCoast(releaseVel);
          setTimeout(function(){ drumSuppressClick = false; }, 120);
        }
      };

      sheet.addEventListener('pointerdown', function(e){
        if(e.pointerType === 'touch') return;
        if(e.button !== 0) return;
        onStart(e.clientX, e.clientY, e.target);
      });
      window.addEventListener('pointermove', function(e){
        if(!dragging || e.pointerType === 'touch') return;
        onMove(e.clientX, e.clientY);
      });
      window.addEventListener('pointerup', function(e){
        if(!dragging || e.pointerType === 'touch') return;
        onEnd();
      });
      window.addEventListener('pointercancel', function(e){
        if(!dragging || e.pointerType === 'touch') return;
        onEnd();
      });

      sheet.addEventListener('touchstart', function(e){
        var t = e.touches && e.touches[0];
        if(!t) return;
        onStart(t.clientX, t.clientY, e.target);
      }, { passive: true });
      window.addEventListener('touchmove', function(e){
        if(!dragging) return;
        var t = e.touches && e.touches[0];
        if(!t) return;
        onMove(t.clientX, t.clientY);
      }, { passive: true });
      window.addEventListener('touchend', onEnd, { passive: true });
      window.addEventListener('touchcancel', onEnd, { passive: true });

      sheet.addEventListener('wheel', function(e){
        if(current !== 'p5' || !sheet.classList.contains('show')) return;
        e.preventDefault();
        if(isDrumLocked()) return;
        if(arena) arena.classList.add('p5-drum-live');
        var sy = (drumGeo && drumGeo.stepY) ? drumGeo.stepY : 62;
        var modeMult = (e.deltaMode === 1) ? 32 : ((e.deltaMode === 2) ? 320 : 1);
        var rawDy = e.deltaY * modeMult;
        var stepDelta = rawDy / sy;
        drumPos += stepDelta * 0.12;
        drumTarget = drumPos;
        renderDrum(false);
        var impulse = Math.max(-0.020, Math.min(0.020, stepDelta * 0.0052));
        startDrumCoast(drumVel * 0.78 + impulse);
      }, { passive: false });

      window.addEventListener('keydown', function(e){
        if(current !== 'p5' || !sheet.classList.contains('show')) return;
        if(e.key === 'ArrowUp'){ e.preventDefault(); if(!isDrumLocked()) spinDrumBy(-1); }
        else if(e.key === 'ArrowDown'){ e.preventDefault(); if(!isDrumLocked()) spinDrumBy(1); }
        else if(e.key === 'Escape'){
          if(drumMode !== 'main'){
            e.preventDefault();
            drumBack();
          }
        }
      });
    }

    window.addEventListener('resize', function(){
      var sh = document.getElementById('settings-sheet');
      if(current === 'p5' && sh && sh.classList.contains('show')){
        layoutRays();
      }
    });
  }

  function openDrumSub(mode){
    if(!DRUM_SUBMENUS[mode] && mode !== 'main') return;
    var arena = document.getElementById('p5-radial-arena');
    cancelDrumAnim();
    drumMode = mode;
    drumPos = (mode === 'imgtheme') ? 1 : 0;
    drumTarget = drumPos;
    drumSuppressClick = false;
    if(arena) arena.classList.remove('p5-drum-live');
    if(current === 'p5') flash();
    layoutRays({ intro: true });
  }

  function drumBack(){
    if(drumMode === 'imgtheme'){
      openDrumSub('share');
      return true;
    }
    if(drumMode !== 'main'){
      openDrumSub('main');
      return true;
    }
    return false;
  }

  function resetDrum(){
    drumMode = 'main';
    drumPos = 0;
    drumTarget = 0;
    cancelDrumAnim();
    var arena = document.getElementById('p5-radial-arena');
    if(arena) arena.setAttribute('data-drum-mode', 'main');
  }

  var vinylBuilt = false;
  function buildVinylSvg(){
    if(vinylBuilt) return;
    var svg = document.getElementById('p5-vinyl-svg');
    if(!svg) return;
    vinylBuilt = true;
    svg.setAttribute('shape-rendering', 'optimizeSpeed');
    var ns = 'http://www.w3.org/2000/svg';
    function addEl(tag, attrs){
      var el = document.createElementNS(ns, tag);
      Object.keys(attrs).forEach(function(k){ el.setAttribute(k, attrs[k]); });
      svg.appendChild(el);
    }
    var grooveRadii = [44, 52, 62, 74, 86, 98, 110, 122, 134, 146, 158, 170, 182, 192];
    grooveRadii.forEach(function(r, i){
      var cls = i % 4 === 0 ? 'p5-vinyl-g-hi' : (i % 4 === 2 ? 'p5-vinyl-g-acc' : 'p5-vinyl-g-lo');
      addEl('circle', {
        cx: '0', cy: '0', r: String(r),
        fill: 'none',
        'class': cls,
        'stroke-width': i % 4 === 0 ? '1.25' : '0.85'
      });
    });
    addEl('circle', { cx:'0', cy:'0', r:'36', fill:'none', 'class':'p5-vinyl-hub-ring', 'stroke-width':'2.2' });
    addEl('circle', { cx:'0', cy:'0', r:'29', fill:'none', 'class':'p5-vinyl-hub-dash', 'stroke-width':'1.2', 'stroke-dasharray':'6 4' });
    for(var a = 0; a < 360; a += 15){
      var rad = a * Math.PI / 180;
      var rIn = (a % 30 === 0) ? 28 : 42;
      var rOut = (a % 45 === 0) ? 196 : (a % 30 === 0 ? 184 : 162);
      var x1 = (Math.cos(rad) * rIn).toFixed(1);
      var y1 = (Math.sin(rad) * rIn).toFixed(1);
      var x2 = (Math.cos(rad) * rOut).toFixed(1);
      var y2 = (Math.sin(rad) * rOut).toFixed(1);
      var rCls = (a % 45 === 0) ? 'p5-vinyl-r-hi' : (a % 30 === 0 ? 'p5-vinyl-r-acc' : 'p5-vinyl-r-lo');
      addEl('line', {
        x1: x1, y1: y1, x2: x2, y2: y2,
        'class': rCls,
        'stroke-width': (a % 45 === 0) ? '1.5' : '0.95',
        'stroke-linecap': 'round'
      });
    }
  }

  function renderDrum(isIntro){
    if(current !== 'p5' || !drumGeo) return;
    var arena = drumGeo.arena || document.getElementById('p5-radial-arena');
    var beamsSvg = drumGeo.beamsSvg || document.getElementById('p5-ray-beams');
    if(!arena || !beamsSvg) return;

    if(!isIntro && !drumGeo.isLive){
      drumGeo.isLive = true;
      arena.classList.add('p5-drum-live');
    }

    var keys = drumGeo.keys;
    var n = keys.length;
    var ox = drumGeo.ox, oy = drumGeo.oy;
    var R = drumGeo.R;
    var stepAngleDeg = drumGeo.stepAngleDeg;

    var rotor = drumGeo.rotor || document.getElementById('p5-vinyl-rotor');
    if(rotor){
      var vinylDeg = drumPos * stepAngleDeg;
      rotor.style.transform = 'rotate(' + vinylDeg.toFixed(2) + 'deg) translateZ(0)';
    }

    var qrIdx = keys.indexOf('share-qr');
    var dQr = qrIdx >= 0 ? wrapDelta(qrIdx - drumPos, n) : 99;

    if(isIntro){
      var allBtns = arena.querySelectorAll('.p5-cmd[data-ray]');
      Array.prototype.forEach.call(allBtns, function(b){
        var k = b.getAttribute('data-ray');
        if(keys.indexOf(k) < 0){
          b.classList.add('p5-cmd-hidden');
          b.classList.remove('is-center');
          b.style.transform = '';
          b.style.opacity = '';
          if(drumRayPool[k]) drumRayPool[k].style.display = 'none';
        }
      });
    }

    var introDelays = [120, 88, 56, 24, 60, 92, 124];

    for(var idx = 0; idx < n; idx++){
      var key = keys[idx];
      var btn = drumGeo.btnPool[key];
      var poly = drumRayPool[key];
      if(!btn) continue;

      var c = drumStyleCache[key] || (drumStyleCache[key] = {});

      if(isIntro){
        btn.classList.toggle('p5-tone-paper', idx % 2 === 1);
      }

      var d = wrapDelta(idx - drumPos, n);
      var isQr = (idx === qrIdx);
      var extraDeg = 0;
      if(!isQr && qrIdx >= 0 && Math.abs(dQr) < 2.2){
        extraDeg = (d > dQr ? 1 : -1) * 14 * Math.max(0, 1 - Math.abs(dQr) / 2.2);
      }

      var thetaDeg = d * stepAngleDeg + extraDeg;
      var adeg = Math.abs(thetaDeg);

      if(adeg >= 90){
        if(c.hidden !== true){
          c.hidden = true;
          c.isCenter = false;
          btn.classList.add('p5-cmd-hidden');
          btn.classList.remove('is-center');
          btn.style.transform = '';
          btn.style.opacity = '';
        }
        if(poly && c.polyDisplay !== 'none'){
          c.polyDisplay = 'none';
          poly.style.display = 'none';
        }
        continue;
      }

      var t = Math.min(1, adeg / 90);
      var isCenter = adeg < (stepAngleDeg * 0.35);

      if(c.hidden !== false){
        c.hidden = false;
        btn.classList.remove('p5-cmd-hidden');
      }
      if(c.isCenter !== isCenter){
        c.isCenter = isCenter;
        btn.classList.toggle('is-center', isCenter);
      }

      var scale = isQr ? (1.02 - 0.18 * t) : (1.03 - 0.20 * Math.pow(t, 1.12));
      var thetaRad = thetaDeg * Math.PI / 180;
      var ux = -Math.cos(thetaRad);
      var uy = Math.sin(thetaRad);
      var absX = ox + R * ux;
      var absY = oy + R * uy;
      var tilt = -thetaDeg;

      var darkAlpha = Math.max(0, Math.min(0.78, 0.78 * Math.pow(t, 1.3)));
      var opa = t < 0.48
        ? (1.0 - t * 0.14)
        : Math.max(0, 0.94 * (1 - Math.pow((t - 0.48) / 0.52, 1.45)));
      var z = Math.round(14 - t * 10);

      var zStr = String(z);
      if(c.z !== zStr){
        c.z = zStr;
        btn.style.zIndex = zStr;
      }
      var darkQ = Math.round(darkAlpha * 50) / 50;
      if(c.dark !== darkQ){
        c.dark = darkQ;
        btn.style.setProperty('--cmd-dark', darkQ.toFixed(2));
      }

      if(isIntro){
        btn.style.transform = '';
        btn.style.opacity = '';
        btn.style.setProperty('--tx', absX.toFixed(1) + 'px');
        btn.style.setProperty('--ty', absY.toFixed(1) + 'px');
        btn.style.setProperty('--cmd-tilt', tilt.toFixed(2) + 'deg');
        btn.style.setProperty('--cmd-scale', scale.toFixed(3));
        btn.style.setProperty('--cmd-opa', opa.toFixed(3));
        btn.style.setProperty('--shoot-x', (ox - absX).toFixed(1) + 'px');
        btn.style.setProperty('--shoot-y', (oy - absY).toFixed(1) + 'px');
        var slotIdx = Math.max(0, Math.min(6, Math.round(d) + 3));
        var delayMs = introDelays[slotIdx] || 75;
        var hitRot = ((slotIdx % 2 === 0 ? 1 : -1) * (3.2 + (slotIdx % 2) * 1.4)).toFixed(1) + 'deg';
        btn.style.setProperty('--p5-delay', delayMs + 'ms');
        btn.style.setProperty('--hit-r', hitRot);
      }else{
        btn.style.transform =
          'translate3d(' + absX.toFixed(1) + 'px,' + absY.toFixed(1) + 'px,0) translate(-50%,-50%) rotate(' + tilt.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
        btn.style.opacity = opa.toFixed(3);
      }

      if(poly){
        if(c.polyDisplay !== 'block'){
          c.polyDisplay = 'block';
          poly.style.display = 'block';
        }
        poly.setAttribute('opacity', opa.toFixed(3));
        poly.setAttribute('transform', 'rotate(' + tilt.toFixed(2) + ' ' + ox.toFixed(1) + ' ' + oy.toFixed(1) + ')');
        if(c.polyCenter !== isCenter){
          c.polyCenter = isCenter;
          poly.classList.toggle('is-center', isCenter);
        }
      }
    }

    if(isIntro){
      if(drumLiveTimer) clearTimeout(drumLiveTimer);
      drumLiveTimer = setTimeout(function(){
        var ar = document.getElementById('p5-radial-arena');
        if(ar) ar.classList.add('p5-drum-live');
        if(drumGeo) drumGeo.isLive = true;
      }, 370);
    }
  }

  function layoutRays(opts){
    if(current !== 'p5') return;
    opts = opts || {};
    var sheet = document.getElementById('settings-sheet');
    var arena = document.getElementById('p5-radial-arena');
    var beamsSvg = document.getElementById('p5-ray-beams');
    if(!sheet || !arena || !beamsSvg) return;

    buildVinylSvg();

    var wasOpen = sheet.classList.contains('show');
    if(!wasOpen){
      cancelDrumAnim();
      drumMode = 'main';
      drumPos = 0;
      drumTarget = 0;
      drumSuppressClick = false;
      arena.classList.remove('p5-drum-live');
    }
    arena.setAttribute('data-drum-mode', drumMode);

    var app = document.getElementById('app');
    var trigger = document.getElementById('settings-btn');
    var vw = window.innerWidth || document.documentElement.clientWidth || 375;
    var vh = window.innerHeight || document.documentElement.clientHeight || 667;
    var appRect = app ? app.getBoundingClientRect() : { left: 0, right: vw, width: vw, top: 0, bottom: vh };
    var appW = appRect.width || Math.min(vw, 520);
    var tr = trigger ? trigger.getBoundingClientRect() : null;

    var sx = (tr && tr.width > 0 && tr.height > 0) ? (tr.left + tr.width / 2) : (appRect.right - 34);
    var sy = (tr && tr.width > 0 && tr.height > 0) ? (tr.top + tr.height / 2) : 44;

    var rightOff = Math.round(Math.max(28, Math.min(34, appW * 0.075)));
    var ox = appRect.right - rightOff;
    var oy = Math.max(200, Math.min(vh - 200, Math.round(vh * 0.50)));

    var leftSpace = ox - appRect.left;
    var halfH = Math.min(oy, vh - oy);
    var maxOuter = Math.max(185, Math.min(leftSpace - 10, halfH - 10));
    var innerGap = Math.round(Math.max(36, Math.min(48, maxOuter * 0.17)));
    var wBase = Math.round(Math.max(156, Math.min(284, maxOuter - innerGap)));
    var R = innerGap + wBase * 0.5;
    var hBase = Math.round(Math.max(54, Math.min(64, vh * 0.082)));
    var discR = Math.round(maxOuter + 14);

    sheet.style.setProperty('--p5-ox', ox.toFixed(1) + 'px');
    sheet.style.setProperty('--p5-oy', oy.toFixed(1) + 'px');
    sheet.style.setProperty('--hub-dx', (sx - ox).toFixed(1) + 'px');
    sheet.style.setProperty('--hub-dy', (sy - oy).toFixed(1) + 'px');
    sheet.style.setProperty('--vinyl-d', (discR * 2) + 'px');

    var keys = activeDrumKeys();
    var stepAngleDeg = (drumMode === 'imgtheme') ? 32 : (keys.length <= 6 ? (176 / keys.length) : 28.5);
    var stepY = Math.max(52, Math.round(R * stepAngleDeg * Math.PI / 180));
    var qrW = Math.round(Math.min(wBase * 1.06, maxOuter - innerGap + 16, 294));
    var qrH = Math.round(Math.max(138, Math.min(180, vh * 0.24)));

    beamsSvg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    beamsSvg.setAttribute('width', String(vw));
    beamsSvg.setAttribute('height', String(vh));
    beamsSvg.setAttribute('preserveAspectRatio', 'none');
    beamsSvg.setAttribute('shape-rendering', 'optimizeSpeed');
    beamsSvg.style.width = vw + 'px';
    beamsSvg.style.height = vh + 'px';
    while(beamsSvg.firstChild) beamsSvg.removeChild(beamsSvg.firstChild);
    drumRayPool = {};
    drumStyleCache = {};
    var btnPool = {};

    var ns = 'http://www.w3.org/2000/svg';
    keys.forEach(function(key, idx){
      var isQr = (key === 'share-qr');
      var wItem = isQr ? qrW : wBase;
      var hItem = isQr ? qrH : hBase;
      var btn = arena.querySelector('.p5-cmd[data-ray="' + key + '"]');
      if(btn){
        btnPool[key] = btn;
        btn.style.width = wItem + 'px';
        btn.style.height = hItem + 'px';
      }

      var rayPoly = document.createElementNS(ns, 'polygon');
      rayPoly.setAttribute('class', 'p5-ray-poly ' + (idx % 2 === 0 ? 'p5-ray-crimson' : 'p5-ray-dark'));
      rayPoly.setAttribute('data-ray', key);
      var tipDist = R + wItem * 0.50;
      var lx = ox - tipDist;
      var halfTip = 2;
      var halfEnd = hItem * 0.46 + 3;
      var spear = 14;
      rayPoly.setAttribute('points',
        ox.toFixed(1) + ',' + (oy + halfTip).toFixed(1) + ' ' +
        lx.toFixed(1) + ',' + (oy + halfEnd).toFixed(1) + ' ' +
        (lx - spear).toFixed(1) + ',' + oy.toFixed(1) + ' ' +
        lx.toFixed(1) + ',' + (oy - halfEnd).toFixed(1) + ' ' +
        ox.toFixed(1) + ',' + (oy - halfTip).toFixed(1)
      );
      rayPoly.setAttribute('transform', 'rotate(0 ' + ox.toFixed(1) + ' ' + oy.toFixed(1) + ')');
      beamsSvg.appendChild(rayPoly);
      drumRayPool[key] = rayPoly;
    });

    drumGeo = {
      keys: keys,
      btnPool: btnPool,
      arena: arena,
      beamsSvg: beamsSvg,
      rotor: document.getElementById('p5-vinyl-rotor'),
      isLive: arena.classList.contains('p5-drum-live'),
      ox: ox, oy: oy,
      R: R,
      wBase: wBase, hBase: hBase,
      qrW: qrW, qrH: qrH,
      stepAngleDeg: stepAngleDeg,
      stepY: stepY
    };

    renderDrum(!wasOpen || !!opts.intro);
  }

  // ---------- применение ----------
  function apply(id, opts){
    opts = opts || {};
    if(!find(id)) id = 'default';
    current = id;
    var el = doc();
    if(id==='default') el.removeAttribute('data-style');
    else el.setAttribute('data-style', id);
    el.classList.remove('p5-attack');
    syncChrome();
    renderSeg();
    refreshTypography();
    var hintText = document.getElementById('logo-hint-text');
    if(hintText){
      hintText.textContent = (id==='p5')
        ? 'Нажмите на логотип, чтобы вернуть классику'
        : 'Нажмите на логотип, чтобы включить тему';
    }
    if(id==='p5'){
      var sheet = document.getElementById('settings-sheet');
      if(sheet && sheet.classList.contains('show')) requestAnimationFrame(layoutRays);
    }
    if(opts.fx===false) return;
    if(id==='p5'){
      flash();
      toast('Take Your Time', 'Персона 5 Роял · Metaverse');
    }else{
      toast('Классика', 'Стандартное оформление');
    }
  }

  // ---------- смена экрана ----------
  function onScreenChange(id){
    refreshTypography();
    if(current!=='p5') return;
    if(!bootDone){
      bootDone = true;
      return;
    }
    if(id==='screen-main' || id==='screen-pick' || id==='screen-pick-teacher' || id==='screen-upload'){
      flash();
    }
  }

  // ---------- init ----------
  function init(cfg){
    cfg = cfg || {};
    onChangeCb = cfg.onChange || null;
    buildSeg();
    bindSeg();
    bindEasterEgg();
    bindWheel();
    bindRayEvents();
    buildDepth();
    apply(cfg.current || 'default', {fx:false});
    setTimeout(function(){ bootDone = true; }, 120);
  }

  // ---------- колесо атаки ----------
  var AW_LIST = [
    {sel:'#settings-btn',     label:'Настройки',     ic:0, act:'click'},
    {sel:'#group-switch-btn', label:'Группа',        ic:0, act:'click'},
    {sel:'#mode-teacher-btn', label:'Преподаватели', ic:0, act:'click'},
    {sel:'#view-toggle',      label:'День/Неделя',   ic:1, act:'view'},
    {sel:'#week-badge',       label:'Неделя',        ic:0, act:'click'},
    {sel:'#day-tabs',         label:'К дням',        ic:0, act:'top'}
  ];
  var wheelEl = null;
  var lpTimer = null, lpX = 0, lpY = 0, lpFired = false;

  function awClose(){
    if(!wheelEl) return;
    wheelEl.classList.remove('open');
    wheelEl.setAttribute('aria-hidden','true');
    lpFired = false;
  }
  function awOpen(){
    if(!wheelEl) buildWheel();
    if(!wheelEl) return;
    wheelEl.classList.add('open');
    wheelEl.setAttribute('aria-hidden','false');
    if(current==='p5') flash();
  }
  function awAim(item){
    if(item.act==='top'){
      window.scrollTo({top:0, behavior:'smooth'});
      return;
    }
    if(item.act==='view'){
      var btns = document.querySelectorAll('#view-toggle .vt-btn');
      for(var i=0;i<btns.length;i++){
        if(!btns[i].classList.contains('active')){ btns[i].click(); return; }
      }
      return;
    }
    var el = document.querySelector(item.sel);
    if(el) el.click();
  }
  function awFire(key){
    var item = null;
    for(var i=0;i<AW_LIST.length;i++) if(AW_LIST[i].sel===key) item = AW_LIST[i];
    awClose();
    setTimeout(function(){ awAim(item); }, 190);
  }

  function buildWheel(){
    if(document.getElementById('attack-wheel')) return;
    var w = document.createElement('div');
    w.id = 'attack-wheel';
    w.setAttribute('role','menu');
    w.setAttribute('aria-label','Колесо атаки');
    w.setAttribute('aria-hidden','true');

    var bd = document.createElement('div');
    bd.className = 'aw-backdrop';
    w.appendChild(bd);

    var RADII = [104,88,112,94,108,86];
    AW_LIST.forEach(function(item, i){
      var target = document.querySelector(item.sel);
      var sp = document.createElement('button');
      sp.type = 'button';
      sp.className = 'aw-spoke';
      sp.setAttribute('role','menuitem');
      sp.setAttribute('data-key', item.sel);
      sp.style.setProperty('--i', i);
      sp.style.setProperty('--aw-a', (i*60)+'deg');
      sp.style.setProperty('--aw-r', RADII[i]+'px');

      var face = document.createElement('span');
      face.className = 'aw-face';
      if(target){
        var svg = target.querySelectorAll('svg');
        var pick = svg[(item.ic||0)] || svg[0];
        if(pick){
          var wrap = document.createElement('span');
          wrap.className = 'aw-ic';
          wrap.appendChild(pick.cloneNode(true));
          face.appendChild(wrap);
        }
      }
      var lb = document.createElement('span');
      lb.className = 'aw-lb';
      lb.textContent = item.label;
      face.appendChild(lb);
      sp.appendChild(face);
      w.appendChild(sp);
    });

    var hub = document.createElement('button');
    hub.type = 'button';
    hub.className = 'aw-hub';
    hub.setAttribute('aria-label','Атака');
    var hf = document.createElement('span');
    hf.className = 'aw-hub-face';
    var hx = document.createElement('span');
    hx.className = 'aw-hub-x';
    hx.textContent = 'Attack';
    hf.appendChild(hx);
    hub.appendChild(hf);
    w.appendChild(hub);

    document.body.appendChild(w);
    wheelEl = w;
  }

  function bindWheel(){
    buildWheel();
    if(!wheelEl || wheelEl.getAttribute('data-bound')) return;
    wheelEl.setAttribute('data-bound','1');

    wheelEl.addEventListener('click', function(e){
      var sp = e.target.closest ? e.target.closest('.aw-spoke') : null;
      if(sp){ awFire(sp.getAttribute('data-key')); return; }
      var onHub = e.target.closest && e.target.closest('.aw-hub');
      awClose();
      if(onHub) flash();
    });

    function awFrom(t){
      if(!t || !t.closest) return null;
      for(var i=0;i<AW_LIST.length;i++){
        if(t.closest(AW_LIST[i].sel)) return AW_LIST[i];
      }
      return null;
    }

    document.addEventListener('pointerdown', function(e){
      if(!awFrom(e.target)) return;
      lpX = e.clientX; lpY = e.clientY;
      if(lpTimer) clearTimeout(lpTimer);
      lpTimer = setTimeout(function(){
        lpTimer = null; lpFired = true; awOpen();
      }, 420);
    }, {passive:true});

    function awCancel(){ if(lpTimer){ clearTimeout(lpTimer); lpTimer = null; } }
    document.addEventListener('pointermove', function(e){
      if(!lpTimer) return;
      if(Math.abs(e.clientX-lpX)>12 || Math.abs(e.clientY-lpY)>12) awCancel();
    }, {passive:true});
    document.addEventListener('pointerup', awCancel, {passive:true});
    document.addEventListener('pointercancel', awCancel, {passive:true});
    document.addEventListener('scroll', awCancel, {passive:true});

    document.addEventListener('click', function(e){
      if(!lpFired) return;
      lpFired = false;
      e.preventDefault();
      if(e.stopPropagation) e.stopPropagation();
    }, true);

    document.addEventListener('keydown', function(e){
      if(e.key==='Escape' && wheelEl && wheelEl.classList.contains('open')) awClose();
    });
  }

  return {
    init: init,
    apply: apply,
    syncChrome: syncChrome,
    onScreenChange: onScreenChange,
    refreshTypography: refreshTypography,
    layoutRays: layoutRays,
    openDrumSub: openDrumSub,
    drumBack: drumBack,
    resetDrum: resetDrum,
    flash: flash,
    styles: STYLES,
    get currentStyle(){ return current; }
  };
})();
