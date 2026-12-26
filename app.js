(function () {
  'use strict';
  function close(row) {
    row.classList.remove('open');
    var b = row.querySelector('.item');
    if (b) b.setAttribute('aria-expanded', 'false');
    var p = row.querySelector('.player');
    if (p) {
      var m = p.querySelector('audio,video');
      if (m) { try { m.pause(); } catch (e) {} }
      p.innerHTML = '';
      p.hidden = true;
    }
  }
  function open(row) {
    var kind = row.getAttribute('data-kind');
    var src = row.getAttribute('data-src');
    var holder = row.querySelector('.player');
    row.classList.add('open');
    row.querySelector('.item').setAttribute('aria-expanded', 'true');
    holder.hidden = false;
    var tag = kind === 'audio' ? 'audio' : 'video';
    holder.innerHTML = '<' + tag + ' controls autoplay preload="auto" playsinline src="' + src + '"></' + tag + '><p class="status">بيتحمّل…</p>';
    var media = holder.querySelector(tag);
    media.addEventListener('canplay', function () {
      var s = holder.querySelector('.status');
      if (s) s.parentNode.removeChild(s);
    });
    media.addEventListener('error', function () {
      var s = holder.querySelector('.status');
      if (s) { s.textContent = 'الملف مش فاتح — اتأكد من النت وجرّب تاني'; s.className = 'status err'; }
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.row'), function (row) {
    var btn = row.querySelector('.item');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var isOpen = row.classList.contains('open');
      Array.prototype.forEach.call(document.querySelectorAll('.row.open'), function (r) {
        if (r !== row) close(r);
      });
      if (isOpen) { close(row); } else { open(row); }
    });
  });

  var holder = document.getElementById('quiz');
  var dataEl = document.getElementById('quiz-data');
  if (!holder || !dataEl) return;
  var QS = JSON.parse(dataEl.textContent);
  if (!QS.length) return;

  var lectures = [];
  QS.forEach(function (q) { if (lectures.indexOf(q.l) < 0) lectures.push(q.l); });
  lectures.sort(function (a, b) { return a - b; });
  var multi = lectures.length > 1;

  var answers = {};
  var lecture = lectures[0];
  var cursor = 0;

  function items() {
    return QS.map(function (q, i) { return { q: q, i: i }; }).filter(function (x) { return x.q.l === lecture; });
  }
  function pct(a, b) { return b === 0 ? 0 : Math.round(a / b * 100); }

  holder.innerHTML =
    '<div class="qstats"></div>' +
    (multi ? '<div class="qchips"></div>' : '') +
    '<div class="qcard">' +
      '<p class="qhead"></p>' +
      '<p class="qtext"></p>' +
      '<div class="qopts"></div>' +
      '<div class="qfb" hidden></div>' +
      '<div class="qacts"><button type="button" class="qbtn next" hidden>السؤال اللي بعده</button><button type="button" class="qbtn ghost reset">إعادة المحاضرة</button></div>' +
    '</div>';

  var statsEl = holder.querySelector('.qstats');
  var chipsEl = holder.querySelector('.qchips');
  var headEl = holder.querySelector('.qhead');
  var textEl = holder.querySelector('.qtext');
  var optsEl = holder.querySelector('.qopts');
  var fbEl = holder.querySelector('.qfb');
  var nextBtn = holder.querySelector('.next');
  var resetBtn = holder.querySelector('.reset');

  function renderStats() {
    var done = 0, right = 0;
    Object.keys(answers).forEach(function (k) {
      done++;
      if (answers[k] === QS[Number(k)].a) right++;
    });
    statsEl.innerHTML = '<span>أجبت <b>' + done + '</b> من <b>' + QS.length + '</b></span>' +
      '<span>صح <b>' + right + '</b></span>' +
      '<span>النسبة <b>' + pct(right, done) + '٪</b></span>';
    if (chipsEl) {
      chipsEl.innerHTML = '';
      lectures.forEach(function (l) {
        var idx = QS.map(function (q, i) { return { q: q, i: i }; }).filter(function (x) { return x.q.l === l; });
        var d = 0, r = 0;
        idx.forEach(function (x) {
          if (answers[x.i] !== undefined) { d++; if (answers[x.i] === x.q.a) r++; }
        });
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'qchip' + (l === lecture ? ' on' : '');
        b.innerHTML = '<i>' + l + '</i><small>' + (d === 0 ? idx.length + ' سؤال' : r + '/' + d) + '</small>';
        b.addEventListener('click', function () { lecture = l; cursor = 0; renderStats(); renderQ(); });
        chipsEl.appendChild(b);
      });
    }
  }

  function renderQ() {
    var list = items();
    if (cursor >= list.length) cursor = list.length - 1;
    if (cursor < 0) cursor = 0;
    var cur = list[cursor];
    if (!cur) { textEl.textContent = ''; return; }
    var q = cur.q;
    headEl.textContent = multi ? ('المحاضرة ' + lecture + ' — سؤال ' + (cursor + 1) + ' من ' + list.length)
                               : ('سؤال ' + (cursor + 1) + ' من ' + list.length);
    textEl.textContent = q.q;
    var chosen = answers[cur.i];
    var answered = chosen !== undefined;
    optsEl.innerHTML = '';
    q.o.forEach(function (opt, oi) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'qopt';
      if (answered) {
        b.disabled = true;
        if (oi === q.a) b.className += ' right';
        else if (oi === chosen) b.className += ' wrong';
        else b.className += ' mute';
      }
      b.textContent = opt;
      b.addEventListener('click', function () {
        if (answers[cur.i] !== undefined) return;
        answers[cur.i] = oi;
        renderStats(); renderQ();
      });
      optsEl.appendChild(b);
    });
    if (answered) {
      var ok = chosen === q.a;
      fbEl.hidden = false;
      fbEl.className = 'qfb ' + (ok ? 'right' : 'wrong');
      fbEl.innerHTML = '<strong>' + (ok ? 'إجابة صحيحة' : 'الإجابة الصح: ' + q.o[q.a]) + '</strong>' +
        '<p>' + q.e + '</p><p class="qsrc">المصدر: ' + q.s + '</p>';
    } else {
      fbEl.hidden = true;
      fbEl.innerHTML = '';
    }
    if (answered && cursor + 1 < list.length) {
      nextBtn.hidden = false;
    } else if (answered) {
      nextBtn.hidden = true;
      var rightCount = list.filter(function (x) { return answers[x.i] === x.q.a; }).length;
      fbEl.innerHTML += '<p class="qdone">خلصت المحاضرة: ' + rightCount + ' من ' + list.length + '</p>';
    } else {
      nextBtn.hidden = true;
    }
  }

  nextBtn.addEventListener('click', function () { cursor++; renderQ(); });
  resetBtn.addEventListener('click', function () {
    items().forEach(function (x) { delete answers[x.i]; });
    cursor = 0; renderStats(); renderQ();
  });

  renderStats();
  renderQ();
})();
