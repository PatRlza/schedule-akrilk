// ============================================================
// themes/styles.js — реестр стилей оформления
// ------------------------------------------------------------
// Новый стиль добавляется за два шага:
//   1. themes/<id>.css  + <link> в index.html
//   2. одна строка в STYLES ниже — кнопки меню строятся сами
//
// Активация: <html data-style="p5">
// Хранение:  prefs.style  (localStorage)
// API:       window.AppStyles.init({current, onChange})
//            .apply(id)  .syncChrome()  .onScreenChange(id)
// ============================================================

window.AppStyles = (function(){
  'use strict';

  // id — значение data-style; accent — цвет свотча в меню
  var STYLES = [
    { id:'default', label:'Классика',  accent:'#4B4ADB' },
    { id:'p5',      label:'Персона 5', accent:'#E8112D' }
  ];

  var current = 'default';
  var onChangeCb = null;
  var toastTimer = null;

  function doc(){ return document.documentElement; }
  function find(id){
    for(var i=0;i<STYLES.length;i++){ if(STYLES[i].id===id) return STYLES[i]; }
    return null;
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

  // ---------- вспышка «All-Out Attack» ----------
  function flash(){
    if(current!=='p5') return;
    var el = doc();
    el.classList.remove('p5-attack');
    void el.offsetWidth;              // рестарт анимации
    el.classList.add('p5-attack');
    setTimeout(function(){ el.classList.remove('p5-attack'); }, 700);
  }

  // ---------- план глубины (параллакс-фон) ----------
  // Отдельный элемент первым потомком #app, а не псевдоэлемент:
  // у #app оба слота заняты (::before фон, ::after вспышка), а z-index:-1
  // спрятался бы под непрозрачный background:var(--bg) у #app.
  // position:fixed извлекает его из flex-потока — раскладка #app не меняется.
  var depthEl = null;
  function buildDepth(){
    if(depthEl) return;
    var app = document.getElementById('app');
    if(!app) return;
    var el = document.createElement('div');
    el.id = 'p5-depth';
    el.setAttribute('aria-hidden','true');
    app.insertBefore(el, app.firstChild);
    depthEl = el;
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
    if(opts.fx===false) return;
    if(id==='p5'){
      flash();
      toast('Метаморфоза', 'Персона 5 · Metaverse');
    }else{
      toast('Классика', 'Стандартное оформление');
    }
  }

  // ---------- смена экрана ----------
  function onScreenChange(id){
    if(current!=='p5') return;
    if(id==='screen-main' || id==='screen-pick') flash();
  }

  // ---------- init ----------
  function init(cfg){
    cfg = cfg || {};
    onChangeCb = cfg.onChange || null;
    buildSeg();
    bindSeg();
    bindEasterEgg();
    bindWheel();
    buildDepth();
    apply(cfg.current || 'default', {fx:false});
  }

  // ---------- колесо атаки ----------
  // Шесть дублёров шапки. act: 'view' - переключить день/неделя через
  // .vt-btn (контейнер, а не кнопка), 'top' - подъём к тамам дня.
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
    // long-press мог отпустить пальцем мимо цели: click не пришёл,
    // флаг завис бы и capture-гаситель глушил следующий клик по спице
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
    // даём колесу уйти, иначе клик приедет под шторку, которая поднимется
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

    // разные радиусы - «ломаная» развеска, не ровный круг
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
      // иконка - копия из живой кнопки: для #view-toggle это второй svg (неделя)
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

    // клик внутри колеса: спица / хаб / промах по подложке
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

    // long-press 420 мс. Делегирование на document: #day-tabs наполняется JS,
    // а слушателей на самих целях быть не должно - init может вызваться снова.
    document.addEventListener('pointerdown', function(e){
      if(!awFrom(e.target)) return;
      lpX = e.clientX; lpY = e.clientY;
      if(lpTimer) clearTimeout(lpTimer);
      lpTimer = setTimeout(function(){
        lpTimer = null; lpFired = true; awOpen();
      }, 420);
    }, {passive:true});

    // палец уехал - это скролл, а не удержание
    function awCancel(){ if(lpTimer){ clearTimeout(lpTimer); lpTimer = null; } }
    document.addEventListener('pointermove', function(e){
      if(!lpTimer) return;
      if(Math.abs(e.clientX-lpX)>12 || Math.abs(e.clientY-lpY)>12) awCancel();
    }, {passive:true});
    document.addEventListener('pointerup', awCancel, {passive:true});
    document.addEventListener('pointercancel', awCancel, {passive:true});
    document.addEventListener('scroll', awCancel, {passive:true});

    // дожидаемый клик по реальной цели должен уметь после long-press:
    // capture-фаза на document перехватывает его до target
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
    flash: flash,
    styles: STYLES,
    get currentStyle(){ return current; }
  };
})();
