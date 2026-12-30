/* =========================================================
   Sound Portfolio — interactions
   1) X32 signal flow (interactive diagram)
   2) Pink noise EQ demo (Web Audio)
   3) Before / After A/B player
   4) Nav scrollspy
   5) Print / Save PDF buttons
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     1) SIGNAL FLOW
     --------------------------------------------------------- */
  var FLOW_MEMOS = {
    inputs: {
      tag: 'INPUT',
      title: 'Stage Inputs',
      lead: '보컬·밴드 악기·무대 마이크를 X32 채널로 직접 받습니다.',
      body: '현장에 따라 무선마이크를 아날로그 믹서 대신 X32 빈 채널(예: Ch 15·16)에 직결해 루프와 게인 단계를 줄입니다.',
      specs: [['SOURCE', 'Vocals · Band · Instruments'], ['PATCH', 'X32 Local Input']]
    },
    strip: {
      tag: 'X32 · CHANNEL STRIP',
      title: 'Channel Strip',
      lead: '채널별 게인·EQ·다이내믹스를 정리한 뒤 Main LR과 Mix Bus 9·10으로 동시에 보냅니다.',
      body: '같은 입력을 두 목적지로 나눠 보내되, 현장에서 들리는 소리와 송출에서 들리는 소리는 다르므로 버스에서 밸런스를 한 번 더 잡습니다.',
      specs: [['GAIN', 'Input Preamp'], ['EQ', 'Per Channel'], ['DYNAMICS', 'Gate · Comp']]
    },
    ducker: {
      tag: 'SIDECHAIN · DUCKER',
      title: 'Backing Vox Ducker',
      lead: '백보컬 서브그룹을 리드 보컬로 키잉하는 사이드체인 더커.',
      body: 'X32 더커는 대역이 아니라 전대역 볼륨을 누르는 방식이라 Range를 1.5~2 dB로 작게 두고 Threshold를 높입니다. Hold 0~5 ms·Release 약 180 ms로 짧게, 키 필터 HPF 약 300 Hz로 악기 블리드를 막습니다.',
      specs: [['RANGE', '1.5–2 dB'], ['HOLD', '0–5 ms'], ['RELEASE', '≈180 ms'], ['KEY HPF', '≈300 Hz']]
    },
    main: {
      tag: 'MAIN LR',
      title: 'FOH PA',
      lead: '현장 메인 스피커로 나가는 메인 버스.',
      body: '객석을 기준으로 FOH 밸런스를 잡습니다. 행사에 따라 스테이지 모니터(Mix Bus 1·2 → Out 1·2)와 객석 뒤 벽 스피커(Matrix 1·2 · Delay)를 따로 뺍니다. Matrix를 쓸 때는 Main LR의 SENDS에서 Matrix 레벨을 올리고 MUTE를 풉니다.',
      specs: [['MAIN', 'Main LR'], ['MONITOR', 'Mix Bus 1·2 → Out 1·2'], ['WALL', 'Matrix 1·2 · Delay']]
    },
    bus: {
      tag: 'MIX BUS 9·10',
      title: 'Broadcast Mix',
      lead: '유튜브 송출 전용 스테레오 페어. 현장 소리를 그대로 복사하지 않고 이 버스에서 한 번 더 믹싱합니다.',
      body: 'Mix Bus 9·10을 스테레오 페어로 묶어 송출용 밸런스와 음압을 잡습니다. 프로듀서의 XLR 출력은 Out 1~8뿐이라 9·10에는 아날로그 단자가 없고, USB 카드로 PC에 전달합니다.',
      specs: [['PAIR', '9 · 10 (Stereo)'], ['USE', 'YouTube 송출'], ['ROUTE', 'USB Card → PC']]
    },
    stream: {
      tag: 'USB CARD · OBS',
      title: 'Stream Output',
      lead: 'X32 USB 카드로 들어온 송출 버스를 OBS에서 유튜브로 내보냅니다.',
      body: 'X-USB 카드는 32 IN / 32 OUT 양방향 전송이 됩니다. PC 기본 출력과 X32의 Card 입력 채널 뮤트 상태를 확인한 뒤, 송출 버스의 음압을 OBS 미터로 점검합니다.',
      specs: [['LINK', 'X-USB (32×32)'], ['SOFTWARE', 'OBS Studio'], ['TARGET', 'YouTube Live']]
    }
  };

  var SVG_DEFS =
    '<defs>' +
    '<marker id="arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
    '<polygon points="0,0 10,5 0,10" fill="rgba(242,239,231,.42)"></polygon></marker>' +
    '<marker id="arrowOn" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
    '<polygon points="0,0 10,5 0,10" fill="#d6a24a"></polygon></marker>' +
    '</defs>';

  var flowCanvas = document.getElementById('flowCanvas');
  var flowSvg = document.getElementById('flowLines');
  var flowMemo = document.getElementById('flowMemo');
  var flowNodes = flowCanvas ? Array.prototype.slice.call(flowCanvas.querySelectorAll('.flow-node')) : [];
  var activeFlow = '';
  var pinnedFlow = 'bus';
  var flowRaf = 0;

  function applyFlowHighlight(id) {
    if (!flowSvg) return;
    var edges = flowSvg.querySelectorAll('.flow-edge');
    for (var i = 0; i < edges.length; i++) {
      var e = edges[i];
      e.classList.toggle('is-on', e.dataset.from === id || e.dataset.to === id);
    }
  }

  function renderMemo(id) {
    var m = FLOW_MEMOS[id];
    if (!m || !flowMemo) return;
    var specs = m.specs.map(function (kv) {
      return '<div><dt>' + kv[0] + '</dt><dd>' + kv[1] + '</dd></div>';
    }).join('');
    flowMemo.innerHTML =
      '<div class="memo-copy">' +
        '<p class="memo-tag">MEMO — ' + m.tag + '</p>' +
        '<h3 class="memo-title">' + m.title + '</h3>' +
        '<p class="memo-lead">' + m.lead + '</p>' +
      '</div>' +
      '<div class="memo-detail">' +
        '<p class="memo-body">' + m.body + '</p>' +
        '<dl class="memo-specs">' + specs + '</dl>' +
      '</div>';
    flowMemo.classList.remove('is-swap');
    void flowMemo.offsetWidth;
    flowMemo.classList.add('is-swap');
  }

  function setActiveFlow(id, pin) {
    if (!FLOW_MEMOS[id]) return;
    var changed = id !== activeFlow;
    activeFlow = id;
    if (pin) pinnedFlow = id;
    flowNodes.forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.flow === id ? 'true' : 'false');
    });
    applyFlowHighlight(id);
    if (changed) renderMemo(id);
  }

  function drawFlow() {
    if (!flowCanvas || !flowSvg) return;
    var cr = flowCanvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(cr.width));
    var h = Math.max(1, Math.round(cr.height));
    flowSvg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);

    var n = {};
    flowNodes.forEach(function (el) {
      var r = el.getBoundingClientRect();
      n[el.dataset.flow] = {
        l: r.left - cr.left,
        r: r.right - cr.left,
        t: r.top - cr.top,
        b: r.bottom - cr.top,
        cx: r.left - cr.left + r.width / 2,
        cy: r.top - cr.top + r.height / 2
      };
    });
    if (Object.keys(n).length < 6) return;

    var mobile = window.matchMedia('(max-width: 900px)').matches;
    var edges = [];
    function add(from, to, d, dash) {
      edges.push({ from: from, to: to, d: d, dash: !!dash });
    }

    if (!mobile) {
      add('inputs', 'strip', 'M ' + n.inputs.r + ' ' + n.inputs.cy + ' H ' + n.strip.l);
      add('strip', 'main', 'M ' + n.strip.r + ' ' + n.strip.cy + ' H ' + n.main.l);
      var midX = (n.strip.r + n.main.l) / 2;
      add('strip', 'bus', 'M ' + n.strip.r + ' ' + n.strip.cy + ' H ' + midX + ' V ' + n.bus.cy + ' H ' + n.bus.l);
      add('bus', 'stream', 'M ' + n.bus.r + ' ' + n.bus.cy + ' H ' + n.stream.l);
      add('strip', 'ducker', 'M ' + n.strip.cx + ' ' + n.strip.b + ' V ' + n.ducker.t, true);
    } else {
      add('inputs', 'strip', 'M ' + n.inputs.cx + ' ' + n.inputs.b + ' V ' + n.strip.t);
      add('strip', 'ducker', 'M ' + n.strip.cx + ' ' + n.strip.b + ' V ' + n.ducker.t, true);
      var gx = 14;
      add('strip', 'main', 'M ' + n.strip.l + ' ' + n.strip.cy + ' H ' + gx + ' V ' + n.main.cy + ' H ' + n.main.l);
      add('strip', 'bus', 'M ' + gx + ' ' + n.main.cy + ' V ' + n.bus.cy + ' H ' + n.bus.l);
      add('bus', 'stream', 'M ' + n.bus.cx + ' ' + n.bus.b + ' V ' + n.stream.t);
    }

    flowSvg.innerHTML = SVG_DEFS + edges.map(function (e) {
      return '<path class="flow-edge' + (e.dash ? ' is-dash' : '') + '" d="' + e.d + '" data-from="' + e.from + '" data-to="' + e.to + '"></path>';
    }).join('');
    applyFlowHighlight(activeFlow);
  }

  function scheduleFlowDraw() {
    cancelAnimationFrame(flowRaf);
    flowRaf = requestAnimationFrame(drawFlow);
  }

  if (flowCanvas && flowSvg && flowMemo) {
    flowNodes.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setActiveFlow(btn.dataset.flow, true);
      });
      btn.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse') setActiveFlow(btn.dataset.flow, false);
      });
      btn.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'mouse') setActiveFlow(pinnedFlow, false);
      });
      btn.addEventListener('focus', function () {
        setActiveFlow(btn.dataset.flow, false);
      });
      btn.addEventListener('blur', function () {
        setActiveFlow(pinnedFlow, false);
      });
    });

    setActiveFlow('bus', true);
    drawFlow();
    window.addEventListener('resize', scheduleFlowDraw);
    window.addEventListener('load', scheduleFlowDraw);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleFlowDraw);
    }
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(scheduleFlowDraw);
      ro.observe(flowCanvas);
    }
  }

  /* ---------------------------------------------------------
     2) PINK NOISE EQ DEMO
     --------------------------------------------------------- */
  (function initEqDemo() {
    var demo = document.getElementById('eqDemo');
    if (!demo) return;
    var sliders = Array.prototype.slice.call(demo.querySelectorAll('.fader'));
    var outs = sliders.map(function (s) { return s.parentElement.querySelector('output'); });
    var playBtn = document.getElementById('eqPlay');
    var bypassBtn = document.getElementById('eqBypass');
    var resetBtn = document.getElementById('eqReset');
    var statusEl = document.getElementById('eqStatus');
    var led = document.getElementById('eqLed');

    var ctx = null;
    var buffer = null;
    var filters = null;
    var source = null;
    var playing = false;
    var bypass = false;

    function fmtGain(g) {
      if (g > 0) return '+' + g + ' dB';
      if (g < 0) return '−' + Math.abs(g) + ' dB';
      return '0 dB';
    }

    function ensureAudio() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      if (ctx) return true;
      try {
        ctx = new AC();
      } catch (err) {
        return false;
      }

      // Pink-ish noise buffer (Paul Kellet filter), 3 s loop with 20 ms fades
      var len = Math.floor(ctx.sampleRate * 3);
      buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        var pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
        data[i] = pink;
      }
      var fade = Math.floor(ctx.sampleRate * 0.02);
      for (var j = 0; j < fade; j++) {
        var g = j / fade;
        data[j] *= g;
        data[len - 1 - j] *= g;
      }

      filters = sliders.map(function (s) {
        var f = ctx.createBiquadFilter();
        f.type = 'peaking';
        f.frequency.value = Number(s.dataset.freq);
        f.Q.value = 1.1;
        f.gain.value = 0;
        return f;
      });
      var master = ctx.createGain();
      master.gain.value = 0.14;
      for (var k = 0; k < filters.length - 1; k++) filters[k].connect(filters[k + 1]);
      filters[filters.length - 1].connect(master);
      master.connect(ctx.destination);
      return true;
    }

    function applyGains() {
      sliders.forEach(function (s, i) {
        var v = Number(s.value);
        if (outs[i]) {
          outs[i].textContent = fmtGain(v);
          outs[i].classList.toggle('is-boost', v > 0);
        }
        if (filters) {
          try {
            filters[i].gain.setTargetAtTime(bypass ? 0 : v, ctx.currentTime, 0.02);
          } catch (err) {
            filters[i].gain.value = bypass ? 0 : v;
          }
        }
      });
      updateStatus();
    }

    function updateStatus() {
      if (!statusEl) return;
      if (!playing) {
        statusEl.textContent = '중지됨 · 슬라이더로 부스트/컷을 만든 뒤 재생해 보세요.';
        return;
      }
      if (bypass) {
        statusEl.textContent = '재생 중 · BYPASS (원음 핑크노이즈)';
        return;
      }
      var changed = [];
      sliders.forEach(function (s) {
        var v = Number(s.value);
        if (v !== 0) changed.push(s.dataset.label + ' ' + fmtGain(v));
      });
      if (!changed.length) {
        statusEl.textContent = '재생 중 · FLAT (모든 밴드 0 dB)';
      } else if (changed.length > 3) {
        statusEl.textContent = '재생 중 · ' + changed.slice(0, 3).join(' · ') + ' 외 ' + (changed.length - 3);
      } else {
        statusEl.textContent = '재생 중 · ' + changed.join(' · ');
      }
    }

    function startSource() {
      if (!ctx || !buffer || !filters) return;
      var src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(filters[0]);
      src.start(0);
      source = src;
    }

    function stopSource() {
      if (!source) return;
      try { source.stop(); } catch (err) {}
      try { source.disconnect(); } catch (err) {}
      source = null;
    }

    function updatePlayUi() {
      if (!playBtn) return;
      playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      playBtn.textContent = playing ? '■ 정지' : '▶ 핑크노이즈 재생';
      if (led) led.classList.toggle('is-off', !playing);
    }

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (!playing) {
          if (!ensureAudio()) {
            if (statusEl) statusEl.textContent = '이 브라우저에서는 Web Audio를 사용할 수 없습니다.';
            return;
          }
          var resume = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
          Promise.resolve(resume).catch(function () {}).then(function () {
            applyGains();
            startSource();
            playing = true;
            updatePlayUi();
            updateStatus();
          });
        } else {
          stopSource();
          playing = false;
          updatePlayUi();
          updateStatus();
        }
      });
    }

    if (bypassBtn) {
      bypassBtn.addEventListener('click', function () {
        bypass = !bypass;
        bypassBtn.setAttribute('aria-pressed', bypass ? 'true' : 'false');
        applyGains();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        sliders.forEach(function (s) { s.value = '0'; });
        bypass = false;
        if (bypassBtn) bypassBtn.setAttribute('aria-pressed', 'false');
        applyGains();
      });
    }

    sliders.forEach(function (s) {
      s.addEventListener('input', applyGains);
    });

    applyGains();
  })();

  /* ---------------------------------------------------------
     3) BEFORE / AFTER A/B PLAYER
     --------------------------------------------------------- */
  (function initAbPlayer() {
    var fileA = document.getElementById('fileA');
    var fileB = document.getElementById('fileB');
    if (!fileA || !fileB) return;

    var els = {
      panel: document.getElementById('abPanel'),
      tabA: document.getElementById('abTabA'),
      tabB: document.getElementById('abTabB'),
      play: document.getElementById('abPlay'),
      playIcon: document.getElementById('abPlayIcon'),
      now: document.getElementById('abNow'),
      time: document.getElementById('abTime'),
      seek: document.getElementById('abSeek'),
      nameA: document.getElementById('abNameA'),
      nameB: document.getElementById('abNameB'),
      note: document.getElementById('abNote'),
      slotA: fileA.closest('.ab-slot'),
      slotB: fileB.closest('.ab-slot')
    };

    var state = {
      A: { audio: null, url: null, name: '', ready: false },
      B: { audio: null, url: null, name: '', ready: false },
      active: 'A',
      playing: false,
      errorMsg: ''
    };

    var PLAY_D = 'M8 5.5v13l11-6.5z';
    var PAUSE_D = 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z';

    function fmtTime(t) {
      if (!isFinite(t) || t < 0) t = 0;
      var m = Math.floor(t / 60);
      var s = Math.floor(t % 60);
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function bothReady() {
      return state.A.ready && state.B.ready;
    }

    function updateTabs() {
      els.tabA.setAttribute('aria-pressed', state.active === 'A' ? 'true' : 'false');
      els.tabB.setAttribute('aria-pressed', state.active === 'B' ? 'true' : 'false');
    }

    function updatePlayUi() {
      els.play.setAttribute('aria-label', state.playing ? '일시정지' : '재생');
      els.playIcon.setAttribute('d', state.playing ? PAUSE_D : PLAY_D);
    }

    function updateProgress() {
      var cur = state[state.active];
      var has = !!(cur && cur.audio && cur.ready);
      var dur = has && isFinite(cur.audio.duration) ? cur.audio.duration : 0;
      var pos = has ? (cur.audio.currentTime || 0) : 0;
      els.time.textContent = fmtTime(pos) + ' / ' + fmtTime(dur);
      els.seek.value = dur > 0 ? Math.round((pos / dur) * 1000) : 0;
      if (has && cur.name) {
        els.now.textContent = (state.active === 'A' ? 'A · 원본 — ' : 'B · 마스터 — ') + cur.name;
      } else {
        els.now.textContent = '재생할 파일 없음';
      }
    }

    function refresh() {
      var a = state.A;
      var b = state.B;
      var both = bothReady();

      els.nameA.textContent = a.name || '파일 선택 (.wav / .mp3)';
      els.nameB.textContent = b.name || '파일 선택 (.wav / .mp3)';
      if (els.slotA) els.slotA.classList.toggle('is-loaded', !!(a.name && a.ready));
      if (els.slotB) els.slotB.classList.toggle('is-loaded', !!(b.name && b.ready));

      els.tabA.disabled = !both;
      els.tabB.disabled = !both;
      els.play.disabled = !both;
      els.seek.disabled = !both;

      if (!both) {
        if (a.ready) state.active = 'A';
        else if (b.ready) state.active = 'B';
        else state.active = 'A';
      } else if (!state[state.active].ready) {
        state.active = a.ready ? 'A' : 'B';
      }
      if (!both) {
        state.playing = false;
        ['A', 'B'].forEach(function (id) {
          if (state[id].audio) { try { state[id].audio.pause(); } catch (err) {} }
        });
      }

      if (state.errorMsg) {
        els.note.textContent = state.errorMsg;
      } else if (both) {
        els.note.textContent = '두 파일이 연결되었습니다. 재생 중 A / B 버튼을 눌러 같은 지점에서 바로 전환해 들어보세요. 선택한 파일은 브라우저에서만 재생되며 서버로 전송되지 않습니다.';
      } else if (a.ready || b.ready) {
        els.note.textContent = '한쪽 파일만 연결된 상태입니다. 원본(A)과 마스터(B) 두 파일을 모두 넣으면 A/B 비교 재생이 열립니다. 선택한 파일은 브라우저에서만 재생되며 서버로 전송되지 않습니다.';
      } else {
        els.note.textContent = '아직 실제 원본·마스터 음원은 연결되지 않은 상태입니다. 두 파일을 넣으면 이 플레이어에서 바로 A/B 비교 재생됩니다. 선택한 파일은 브라우저에서만 재생되며 서버로 전송되지 않습니다.';
      }

      updateTabs();
      updatePlayUi();
      updateProgress();
    }

    function attachAudio(id, audio) {
      var t = state[id];
      audio.preload = 'auto';
      t.audio = audio;
      t.ready = false;
      audio.addEventListener('loadedmetadata', function () {
        t.ready = true;
        state.errorMsg = '';
        refresh();
      });
      audio.addEventListener('error', function () {
        t.ready = false;
        state.errorMsg = '「' + t.name + '」 파일을 불러오거나 재생할 수 없습니다. .wav 또는 .mp3 파일인지 확인해 주세요.';
        refresh();
      });
      audio.addEventListener('ended', function () {
        if (state.active === id) {
          state.playing = false;
          updatePlayUi();
          updateProgress();
        }
      });
      audio.addEventListener('timeupdate', function () {
        if (state.active === id) updateProgress();
      });
    }

    function loadLocal(id, file) {
      var t = state[id];
      if (!file) return;
      ['A', 'B'].forEach(function (k) {
        if (state[k].audio) { try { state[k].audio.pause(); } catch (err) {} }
      });
      state.playing = false;
      state.errorMsg = '';
      if (t.url) { try { URL.revokeObjectURL(t.url); } catch (err) {} }
      var url;
      try {
        url = URL.createObjectURL(file);
      } catch (err) {
        state.errorMsg = '이 파일은 브라우저에서 열 수 없습니다. 다른 파일을 선택해 주세요.';
        refresh();
        return;
      }
      t.url = url;
      t.name = file.name;
      var audio = new Audio();
      attachAudio(id, audio);
      audio.src = url;
      audio.load();
      refresh();
    }

    function loadRemote(id, path) {
      var t = state[id];
      t.name = String(path).split('/').pop();
      var audio = new Audio();
      attachAudio(id, audio);
      audio.src = path;
      audio.load();
      refresh();
    }

    function pauseAll() {
      ['A', 'B'].forEach(function (k) {
        if (state[k].audio) { try { state[k].audio.pause(); } catch (err) {} }
      });
      state.playing = false;
      updatePlayUi();
    }

    function switchTo(id) {
      if (!bothReady() || state.active === id) return;
      var cur = state[state.active];
      var next = state[id];
      var t = cur.audio.currentTime || 0;
      var nd = next.audio.duration;
      if (isFinite(nd) && nd > 0) t = Math.min(t, Math.max(0, nd - 0.05));
      try { next.audio.currentTime = t; } catch (err) {}
      state.active = id;
      if (state.playing) {
        try { cur.audio.pause(); } catch (err) {}
        var p = next.audio.play();
        if (p && p.catch) {
          p.catch(function () {
            state.playing = false;
            updatePlayUi();
          });
        }
      }
      updateTabs();
      updateProgress();
    }

    function togglePlay() {
      if (!bothReady()) return;
      var cur = state[state.active];
      var otherId = state.active === 'A' ? 'B' : 'A';
      var other = state[otherId];
      if (state.playing) {
        try { cur.audio.pause(); } catch (err) {}
        state.playing = false;
        updatePlayUi();
        return;
      }
      var dur = cur.audio.duration;
      if (cur.audio.ended || (isFinite(dur) && dur > 0 && cur.audio.currentTime >= dur - 0.03)) {
        try { cur.audio.currentTime = 0; } catch (err) {}
        try { other.audio.currentTime = 0; } catch (err) {}
      } else {
        try { other.audio.currentTime = cur.audio.currentTime || 0; } catch (err) {}
      }
      var p = cur.audio.play();
      if (p && p.then) {
        p.then(function () {
          state.playing = true;
          updatePlayUi();
        }).catch(function () {
          state.playing = false;
          updatePlayUi();
        });
      } else {
        state.playing = true;
        updatePlayUi();
      }
    }

    fileA.addEventListener('change', function () {
      if (fileA.files && fileA.files[0]) loadLocal('A', fileA.files[0]);
    });
    fileB.addEventListener('change', function () {
      if (fileB.files && fileB.files[0]) loadLocal('B', fileB.files[0]);
    });
    els.tabA.addEventListener('click', function () { switchTo('A'); });
    els.tabB.addEventListener('click', function () { switchTo('B'); });
    els.play.addEventListener('click', togglePlay);
    els.seek.addEventListener('input', function () {
      var cur = state[state.active];
      if (!cur || !cur.audio || !cur.ready) return;
      var dur = cur.audio.duration;
      if (!isFinite(dur) || dur <= 0) return;
      var t = (Number(els.seek.value) / 1000) * dur;
      try { cur.audio.currentTime = t; } catch (err) {}
      var otherId = state.active === 'A' ? 'B' : 'A';
      var other = state[otherId];
      if (other.audio && other.ready) {
        var od = other.audio.duration;
        var ot = isFinite(od) && od > 0 ? Math.min(t, Math.max(0, od - 0.05)) : t;
        try { other.audio.currentTime = ot; } catch (err) {}
      }
      els.time.textContent = fmtTime(t) + ' / ' + fmtTime(dur);
    });

    var cfg = (window.AB_TRACKS && typeof window.AB_TRACKS === 'object') ? window.AB_TRACKS : {};
    if (typeof cfg.before === 'string' && cfg.before) loadRemote('A', cfg.before);
    if (typeof cfg.after === 'string' && cfg.after) loadRemote('B', cfg.after);

    refresh();
  })();

  /* ---------------------------------------------------------
     4) NAV SCROLLSPY
     --------------------------------------------------------- */
  // (scrollspy picks up every .site-nav link, #cases included)
  (function initSpy() {
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav a'));
    if (!navLinks.length) return;
    var sections = navLinks.map(function (a) {
      return document.querySelector(a.getAttribute('href'));
    }).filter(Boolean);
    if (!sections.length) return;
    var spyRaf = 0;

    function updateSpy() {
      var y = window.scrollY + 150;
      var current = '';
      sections.forEach(function (sec) {
        if (sec.offsetTop <= y) current = '#' + sec.id;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = '#' + sections[sections.length - 1].id;
      }
      navLinks.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === current);
      });
    }

    window.addEventListener('scroll', function () {
      if (spyRaf) return;
      spyRaf = requestAnimationFrame(function () {
        spyRaf = 0;
        updateSpy();
      });
    }, { passive: true });
    window.addEventListener('resize', updateSpy);
    updateSpy();
  })();

  /* ---------------------------------------------------------
     5) PRINT / SAVE PDF
     --------------------------------------------------------- */
  (function initPrint() {
    var btns = document.querySelectorAll('[data-print]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        window.print();
      });
    }
  })();

})();
