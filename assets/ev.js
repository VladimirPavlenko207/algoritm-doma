/* События для GoatCounter: что люди делают на страницах (без cookies и без личных данных).
   В панели GoatCounter они видны в списке Pages с пометкой «event».
   v55: вопрос под результатом калькулятора («подходит ли ответ» / «что выбираете»), причины,
   переход к разбору ситуации с цифрами из калькулятора, причины «нет» на статьях. */
(function(){
  var P = location.pathname, UK = document.documentElement.lang === 'uk', sent = {};
  function ev(name, title){
    if (sent[name]) return; sent[name] = 1;
    var send = function(){
      if (window.goatcounter && window.goatcounter.count) { window.goatcounter.count({path: name, title: title, event: true}); return true; }
    };
    if (!send()) { var n = 0, t = setInterval(function(){ if (send() || ++n > 20) clearInterval(t); }, 500); }
  }
  function T(ru, uk){ return UK ? uk : ru; }
  function store(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (x) { return null; } }
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return '&#' + c.charCodeAt(0) + ';'; }); }
  var inCalc = /\/kalkulyatory\/[^\/]+/.test(P);
  var inHelper = P.indexOf('/pomoshchnik') >= 0;
  var inRz = P.indexOf('/razbor') >= 0;
  var slug = (P.match(/\/kalkulyatory\/([^\/]+)/) || [])[1] || '';
  var RZ = UK ? '/uk/razbor/' : '/razbor/';

  /* стили блока-вопроса (style-src разрешает встроенные стили) */
  var st = document.createElement('style');
  st.textContent = '.fb [hidden],.ask [hidden]{display:none!important}.ask{margin:22px 0 6px}.ask .fb-q{flex:1 1 100%}.ask .btn{padding:8px 14px;font-weight:600}.ask .fb-thanks{flex:1 1 100%}.ask .fb-thanks .btn{margin-top:10px}.fb .fb-thanks a{white-space:nowrap}';
  document.head.appendChild(st);

  /* калькулятор: что выбирают после расчёта (для калькуляторов выбора) */
  var PICK = {
    'stanciya-ili-komplekt': [['station', 'Зарядную станцию', 'Зарядну станцію', 'станция'], ['kit', 'Свой комплект', 'Свій комплект', 'свой комплект']],
    'agm-ili-lifepo4': [['lfp', 'LiFePO4', 'LiFePO4', 'LiFePO4'], ['agm', 'AGM', 'AGM', 'AGM']],
    'generator-ili-stanciya': [['gen', 'Генератор', 'Генератор', 'генератор'], ['station', 'Зарядную станцию', 'Зарядну станцію', 'станция'], ['both', 'И то и другое', 'І те, і те', 'и то и другое']],
    'obogrevatel-ili-kondicioner': [['heater', 'Обогреватель', 'Обігрівач', 'обогреватель'], ['ac', 'Кондиционер', 'Кондиціонер', 'кондиционер']],
    'rele-ili-stabilizator': [['relay', 'Реле напряжения', 'Реле напруги', 'реле'], ['stab', 'Стабилизатор', 'Стабілізатор', 'стабилизатор']]
  };
  var pick = PICK[slug];
  var FIT = [['yes', 'Да', 'Так', 'да'], ['almost', 'Почти', 'Майже', 'почти'], ['no', 'Нет', 'Ні', 'нет']];
  var OPTS = pick ? pick.concat([['und', 'Пока не знаю', 'Поки не знаю', 'пока не знаю']]) : FIT;
  function whyList(){
    var w = [];
    if (document.querySelector('form.calc input[placeholder*="цен"], form.calc input[placeholder*="цін"]'))
      w.push(['price', 'Не знаю, какие цены вписать', 'Не знаю, які ціни вписати', 'не знаю, какие цены вписать']);
    return w.concat([
      ['nodev', 'Нет моего прибора или варианта', 'Немає мого приладу чи варіанта', 'нет моего прибора или варианта'],
      ['next', 'Непонятно, что делать дальше', 'Незрозуміло, що робити далі', 'непонятно, что делать дальше'],
      ['nums', 'Цифры кажутся странными', 'Цифри здаються дивними', 'цифры кажутся странными'],
      ['other', 'Моя ситуация другая', 'Моя ситуація інша', 'ситуация другая']]);
  }
  var lastForm = null, used = false, edits = 0, lastEdit = 0;
  function anchor(){
    var s = null;
    if (lastForm) { var n = lastForm.nextElementSibling; while (n && n.tagName !== 'FORM' && !(n.matches && n.matches('section.cres'))) n = n.nextElementSibling; if (n && n.tagName !== 'FORM') s = n; }
    if (!s) s = document.querySelector('main section.cres');
    if (!s) { var hs = document.querySelectorAll('main section h2'); for (var i = 0; i < hs.length; i++) if (/^Результат/.test(hs[i].textContent.trim())) { s = hs[i].closest('section'); break; } }
    return s;
  }
  function calcUrl(){
    try { if (window.__shareUrl) return window.__shareUrl(); } catch (x) {}
    var f = lastForm || document.querySelector('form.calc:not(.helper)');
    if (!f) return location.href.split('#')[0];
    var q = [];
    Array.prototype.forEach.call(f.elements, function(el){ if (el.name && (el.tagName === 'INPUT' || el.tagName === 'SELECT') && el.value !== '') q.push(encodeURIComponent(el.name) + '=' + encodeURIComponent(el.value)); });
    return location.href.split('#')[0] + '#' + q.join('&');
  }
  function rzUrl(){
    var h = document.querySelector('main h1'), nm = h ? h.textContent.trim().slice(0, 90) : '';
    return RZ + '#calc=' + encodeURIComponent(calcUrl()) + '&name=' + encodeURIComponent(nm);
  }
  function btns(list, cls){ return list.map(function(o){ return '<button type="button" class="btn ghost ' + cls + '" data-a="' + o[0] + '">' + esc(UK ? o[2] : o[1]) + '</button>'; }).join(' '); }
  function showAsk(){
    if (document.querySelector('.ask') || store('ask:' + P)) return;
    var a = anchor(); if (!a) return;
    var box = document.createElement('div'); box.className = 'fb ask'; box.setAttribute('role', 'group');
    box.innerHTML = '<span class="fb-q">' + (pick ? T('Что выбираете после расчёта?', 'Що обираєте після розрахунку?') : T('Ответ подходит к вашей ситуации?', 'Відповідь підходить до вашої ситуації?')) + '</span>' + btns(OPTS, 'ask-btn');
    a.appendChild(box);
  }
  function seenWatch(){
    var a = anchor(); if (!a || !window.IntersectionObserver) return;
    var tm = null, io = new IntersectionObserver(function(es){ es.forEach(function(e){
      if (e.isIntersecting) { if (!tm) tm = setTimeout(function(){ ev('res-seen' + P, 'Калькулятор: посмотрели результат'); io.disconnect(); }, 1500); }
      else { clearTimeout(tm); tm = null; } }); }, {threshold: 0.2});
    io.observe(a);
  }
  function calcUsed(el){
    var f = el && el.closest && el.closest('form.calc'); if (f) lastForm = f;
    var now = Date.now(); if (now - lastEdit > 1500) { edits++; if (edits === 3) ev('calc-tweak' + P, 'Калькулятор: меняли цифры 3 раза и больше'); } lastEdit = now;
    ev('calc-use' + P, 'Калькулятор: вписали свои цифры');
    if (!used) { used = true; setTimeout(showAsk, 1200); seenWatch(); }
  }
  function onInput(e){
    var el = e.target;
    if (!e.isTrusted || !el || !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) || !el.closest('main') || el.closest('.ask')) return;
    if (inCalc) calcUsed(el);
    else if (inHelper) ev('helper-use' + P, 'Помощник: начали отвечать');
    else if (inRz) ev('rz-start' + P, 'Разбор: начали заполнять');
  }
  function askClick(b){
    var c = b.dataset.a, box = b.closest('.ask'), o;
    if (box.dataset.stage !== 'why') {
      OPTS.forEach(function(x){ if (x[0] === c) o = x; }); if (!o) return;
      ev((pick ? 'pick-' : 'fit-') + c + P, (pick ? 'Выбор после расчёта: ' : 'Ответ подходит: ') + o[3]);
      store('ask:' + P, c);
      if (c === 'yes') { box.innerHTML = '<span class="fb-thanks">' + T('Спасибо! Если появится вопрос — <a class="ask-rz" href="' + RZ + '">опишите свою ситуацию</a>, разберём.', 'Дякуємо! Якщо з\'явиться питання — <a class="ask-rz" href="' + RZ + '">опишіть свою ситуацію</a>, розберемо.') + '</span>'; return; }
      if (pick && c !== 'und') { box.innerHTML = '<span class="fb-thanks">' + T('Спасибо! Хотите, чтобы мы проверили расчёт? <a class="ask-rz" href="' + RZ + '">Отправьте его на разбор</a> — цифры подставятся сами.', 'Дякуємо! Хочете, щоб ми перевірили розрахунок? <a class="ask-rz" href="' + RZ + '">Надішліть його на розбір</a> — цифри підставляться самі.') + '</span>'; return; }
      box.dataset.stage = 'why';
      box.innerHTML = '<span class="fb-q">' + (c === 'und' ? T('Что мешает решить?', 'Що заважає вирішити?') : T('Чего не хватило?', 'Чого забракло?')) + '</span>' + btns(whyList(), 'ask-btn');
      return;
    }
    whyList().forEach(function(x){ if (x[0] === c) o = x; }); if (!o) return;
    ev('why-' + c + P, (pick ? 'Что мешает решить: ' : 'Чего не хватило: ') + o[3]);
    box.innerHTML = '<span class="fb-thanks">' + T('Спасибо, это поможет улучшить калькулятор. Опишите свою ситуацию — посчитаем вместе. Ваши цифры из калькулятора подставятся в шаблон сами.', 'Дякуємо, це допоможе покращити калькулятор. Опишіть свою ситуацію — порахуємо разом. Ваші цифри з калькулятора підставляться в шаблон самі.') +
      '<br><a class="btn ask-rz" href="' + RZ + '">' + T('Разобрать мою ситуацию', 'Розібрати мою ситуацію') + '</a></span>';
  }
  /* статьи: причина «нет» под «Было полезно?» */
  var FBW = [['noans', 'Нет ответа на мой вопрос', 'Немає відповіді на моє питання', 'нет ответа на вопрос'],
             ['hard', 'Сложно написано', 'Складно написано', 'сложно написано'],
             ['err', 'Есть ошибка', 'Є помилка', 'есть ошибка']];
  function fbDone(box){
    box.querySelectorAll('.fb-btn,.fbw-btn,.fb-q').forEach(function(x){ x.hidden = true; });
    var th = box.querySelector('.fb-thanks'); th.hidden = false;
    if (!th.querySelector('.ask-rz')) th.insertAdjacentHTML('beforeend', ' ' + T('Или <a class="ask-rz" href="' + RZ + '">опишите свою ситуацию</a> — разберём.', 'Або <a class="ask-rz" href="' + RZ + '">опишіть свою ситуацію</a> — розберемо.'));
  }

  try { if (store('fb:' + P)) document.querySelectorAll('.fb:not(.ask)').forEach(function(b){ b.querySelectorAll('.fb-btn,.fb-q').forEach(function(x){ x.hidden = true; }); b.querySelector('.fb-thanks').hidden = false; }); } catch (x) {}
  /* на калькуляторах нижний «Было полезно?» заменён вопросом под результатом */
  if (inCalc) document.querySelectorAll('.read.fb').forEach(function(b){ b.style.display = 'none'; });
  if (inCalc && (window.__openedLink || /=/.test(location.hash))) ev('link-open' + P, 'Открыли присланную ссылку на расчёт');
  if (inRz && /(^|[#&])calc=/.test(location.hash)) ev('rz-from-calc' + P, 'Разбор: пришли из калькулятора');
  document.addEventListener('input', onInput, true);
  document.addEventListener('change', onInput, true);
  document.addEventListener('copy', function(){
    if (!inCalc) return;
    try { var s = getSelection(), a = anchor(); if (s && s.anchorNode && a && a.contains(s.anchorNode)) ev('res-copy' + P, 'Скопировали текст результата'); } catch (x) {}
  }, true);
  document.addEventListener('click', function(e){
    var el = e.target; if (!el || !el.closest) return;
    var ab = el.closest('.ask-btn'); if (ab) { askClick(ab); return; }
    var rz = el.closest('a.ask-rz');
    if (rz) { if (inCalc) { rz.href = rzUrl(); ev('rz-go' + P, 'Калькулятор → разбор ситуации'); } else ev('rz-go' + P, 'Статья → разбор ситуации'); return; }
    if (inCalc && el.closest('.chip')) { calcUsed(el); return; }
    var fb = el.closest('.fb-btn');
    if (fb) { var yes = fb.dataset.fb === 'yes', box = fb.closest('.fb'); ev('helpful-' + (yes ? 'yes' : 'no') + P, yes ? 'Было полезно: да' : 'Было полезно: нет');
      try { store('fb:' + P, yes ? 'yes' : 'no'); } catch (x) {}
      if (yes) { fbDone(box); return; }
      box.querySelectorAll('.fb-btn').forEach(function(x){ x.hidden = true; });
      var q = box.querySelector('.fb-q'); q.textContent = T('Чего не хватило?', 'Чого забракло?');
      q.insertAdjacentHTML('afterend', ' ' + btns(FBW, 'fbw-btn'));
      return; }
    var fw = el.closest('.fbw-btn');
    if (fw) { var w; FBW.forEach(function(x){ if (x[0] === fw.dataset.a) w = x; }); if (w) ev('fbwhy-' + w[0] + P, 'Статья, чего не хватило: ' + w[3]); fbDone(fw.closest('.fb')); return; }
    if (el.closest('#rzcopy')) { ev('rz-copy' + P, 'Разбор: скопировали текст'); return; }
    if (el.closest('#rzmail')) { ev('rz-mail' + P, 'Разбор: «Отправить на почту»'); return; }
    if (el.closest('#rzgm')) { ev('rz-gmail' + P, 'Разбор: «Через Gmail»'); return; }
    if (el.closest('.copy-msg')) { ev('spec-copy' + P, 'Специалистам: скопировали сообщение для клиента'); return; }
    if (el.closest('.print-btn')) { ev('print' + P, 'Распечатали / сохранили в PDF'); return; }
    if (el.closest('#share, .share button')) { ev('share-copy' + P, 'Скопировали ссылку на расчёт'); return; }
    var v = el.closest('.video[data-yt]');
    if (v) { ev('video-play' + P, 'Запустили ролик на сайте'); return; }
    var a = el.closest('a[href]'); if (!a) return;
    var href = a.getAttribute('href') || '', u;
    try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (a.closest('.lang')) { ev('lang-' + (a.dataset.lang || '') + P, 'Переключили язык'); return; }
    if (href.indexOf('#add=') >= 0) {
      var name = ''; try { name = decodeURIComponent(href.split('#add=')[1]).split('|')[0]; } catch (x) {}
      ev('watt-add/' + name, 'Справочник → в калькулятор: ' + name); return;
    }
    if (/(^|\.)youtu(\.be|be\.com)$/.test(u.hostname)) { ev('out-youtube' + P, 'Переход на YouTube'); return; }
    if (inHelper && a.closest('main') && /\/(kalkulyatory|algoritmy)\//.test(u.pathname))
      ev('helper-go' + u.pathname.replace(/index\.html$/, ''), 'Помощник → ' + u.pathname.replace(/index\.html$/, ''));
  }, true);
})();
