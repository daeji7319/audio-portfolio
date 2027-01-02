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

    // 현재 플레이어에 연결된 A/B 경로 (data.json 과 tracks.js 가 같은 트랙을 가리킬 때 중복 로드를 막는다)
    var loaded = { before: '', after: '' };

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
      var base = String(path).split('/').pop().split('?')[0];
      try { base = decodeURIComponent(base); } catch (err) {}
      t.name = base;
      var audio = new Audio();
      attachAudio(id, audio);
      audio.src = path;
      audio.load();
      refresh();
    }

    function clearSlot(id) {
      var t = state[id];
      if (t.audio) { try { t.audio.pause(); } catch (err) {} }
      if (t.url) { try { URL.revokeObjectURL(t.url); } catch (err) {} }
      state[id] = { audio: null, url: null, name: '', ready: false };
    }

    // Public hook used by the content/admin module to apply data.json's A/B URLs
    window.PortfolioAB = {
      setTracks: function (before, after) {
        var b = typeof before === 'string' ? before.trim() : '';
        var a = typeof after === 'string' ? after.trim() : '';
        if (b === loaded.before && a === loaded.after) return; // 이미 같은 트랙이 연결되어 있으면 그대로 유지
        loaded.before = b;
        loaded.after = a;
        ['A', 'B'].forEach(function (k) {
          if (state[k].audio) { try { state[k].audio.pause(); } catch (err) {} }
        });
        state.playing = false;
        state.errorMsg = '';
        clearSlot('A');
        clearSlot('B');
        if (b) loadRemote('A', b);
        if (a) loadRemote('B', a);
        refresh();
      }
    };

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
    if (typeof cfg.before === 'string' && cfg.before.trim()) { loaded.before = cfg.before.trim(); loadRemote('A', loaded.before); }
    if (typeof cfg.after === 'string' && cfg.after.trim()) { loaded.after = cfg.after.trim(); loadRemote('B', loaded.after); }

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

  /* ---------------------------------------------------------
     6) CONTENT DATA + ADMIN EDIT MODE
     - Default content lives in data.json (published) and in
       DEFAULT_DATA below (fallback when fetch is unavailable).
     - Admin edits are stored in localStorage for this browser;
       export data.json to publish them to every visitor.
     - The admin PIN is verified only against its SHA-256 hash.
     --------------------------------------------------------- */
  (function initContentAdmin() {
    'use strict';

    var STORE_KEY = 'soundfolio:content:v1';
    var PIN_SALT = 'sf-admin:';
    var PIN_HASH = '1723fcdf83dce5405ea1152cd26554a4588880b04c11cda18b060e0d065f1f86';

    var DEFAULT_DATA = {
      version: 1,
      hero: {
        headline: ['Live FOH', 'Broadcast Audio', 'Mixing & Mastering.'],
        lead: '베링거 X32로 4년째 현장 FOH와 유튜브 송출을 운용하고, REAPER로 라이브 밴드의 보컬과 악기를 믹싱·마스터링합니다.',
        readout: [
          { k: 'CONSOLE', v: 'Behringer X32', hot: false },
          { k: 'EXPERIENCE', v: '4년차', hot: false },
          { k: 'FOH', v: 'Main LR', hot: false },
          { k: 'STREAM', v: 'Mix Bus 9 · 10', hot: true },
          { k: 'DAW', v: 'REAPER', hot: false },
          { k: 'MASTER CEILING', v: '−1.0 dBTP', hot: false }
        ],
        overview: [
          { index: '01 — LIVE FOH', title: '현장 소리', text: 'X32 4년차. 축제와 학교 행사 현장에서 Main LR, Matrix 벽 스피커, 스테이지 모니터 라우팅과 FOH 밸런스를 맡습니다.' },
          { index: '02 — BROADCAST', title: '유튜브 송출', text: '같은 입력을 Mix Bus 9·10 스테레오 페어로 분리해 보내고, 송출 버스에서 밸런스와 음압을 따로 잡습니다.' },
          { index: '03 — STUDIO', title: '믹싱 · 마스터링', text: 'REAPER로 라이브 밴드 멀티트랙의 보컬과 악기를 믹싱·마스터링합니다. 고교 방송부 부장으로 촬영·편집·운영을 총괄했습니다.' }
        ]
      },
      works: [
        {
          layout: 'feature',
          kicker: 'LIVE BAND · 2026',
          title: '진양고 축제 〈월아한마당〉 밴드부 라이브',
          body: '교내 축제 《월아한마당》 밴드부 ‘인트로’ 무대. 카메라 4대 멀티캠과 X32 믹서 음원으로 촬영·편집하고, REAPER에서 보컬과 밴드 사운드를 믹싱·마스터링했습니다.',
          tags: ['Multicam Direction & Edit', 'Vocal & Band Mix', 'Mastering · REAPER'],
          videos: [
            { title: '〈사랑하긴 했었나요〉', artist: '잔나비', sub: '밴드부 인트로 · 2026 월아한마당', url: 'https://youtu.be/jlkpCuE3ZVU', thumb: 'https://i.ytimg.com/vi/jlkpCuE3ZVU/maxresdefault.jpg' },
            { title: '〈넌 내게 반했어〉', artist: '노브레인', sub: '밴드부 인트로 · 2026 월아한마당', url: 'https://youtu.be/ybqtLrj-CHE', thumb: 'https://i.ytimg.com/vi/ybqtLrj-CHE/maxresdefault.jpg' }
          ],
          tools: []
        },
        {
          layout: 'split',
          kicker: 'LIVE BROADCAST · 2026',
          title: '스포츠 생중계 오디오 운용',
          body: '2026 진양고 스포츠리그 배구 생중계 — 1학년 vs 3학년 올스타전. 현장 음향과 생중계 송출 오디오를 운용했습니다.',
          tags: ['Live Broadcast Audio', 'FOH · Stream'],
          videos: [
            { title: '2026 진양고 스포츠리그 올스타전', artist: '배구', sub: '1학년 VS 3학년 · 배구 생중계', url: 'https://youtu.be/82yiKwRdTHQ', thumb: 'https://i.ytimg.com/vi/82yiKwRdTHQ/maxresdefault.jpg' }
          ],
          tools: []
        },
        {
          layout: 'tools',
          kicker: 'TOOLS BUILT · 2026',
          title: '직접 만든 음향·방송 소프트웨어',
          body: '방송부 현장 운영과 귀 훈련을 위해 직접 기획·제작한 웹 도구.',
          tags: [],
          videos: [],
          tools: [
            {
              label: 'WEB APP · GEAR & EVENT OPS',
              title: '방송부 장비·행사 관리 웹앱',
              desc: '진양고 방송부의 장비·케이블 점검과 반납, 행사 타임테이블, 파트별 담당 인원, 인수인계를 한 화면에서 관리하는 웹앱. 부원용 화면과 관리자 화면을 분리해 운영합니다.',
              list: ['케이블·장비 체크 및 반납 토글', '행사 타임테이블 · 진행 체크', '파트별 담당 인원 · 인수인계 텍스트', '클라우드 자동 저장 · 위치 사진'],
              url: 'https://jbs-gear-check.vercel.app/',
              eqDemo: false
            },
            {
              label: 'EAR TRAINING · PINK NOISE EQ',
              title: 'X32 콘솔 감성 EQ 귀 트레이닝',
              desc: '좁은 공진이 솟는 대역을 찾는 ‘하울링 잡기’와 원음·+7 dB 부스트를 번갈아 듣는 ‘핑크 A/B’ 모드. 7밴드·15밴드·31밴드 난이도로 주파수 대역을 귀로 맞히는 훈련 앱입니다.',
              list: [],
              url: '',
              eqDemo: true
            }
          ]
        }
      ],
      cases: [
        {
          tag: 'LIVE FOH · BROADCAST — BEHRINGER X32',
          title: '학교 축제 현장 FOH와 유튜브 송출 분리 운용',
          meta: [
            { k: 'CONSOLE', v: 'Behringer X32' },
            { k: 'LINK', v: 'X-USB 32×32' },
            { k: 'OUT', v: 'Main LR · Mix Bus 9·10 · Matrix 1·2' }
          ],
          problem: '강당 현장 PA 밸런스와 유튜브 라이브 송출 사운드를 같은 믹스로 보내면, 현장 룸 잔향과 악기 생소리 때문에 송출에서 보컬이 묻히거나 저역이 과하게 뜹니다. 게다가 X32 Producer의 물리 XLR 출력은 Out 1~8뿐이라 송출 버스를 아날로그로 뽑을 단자도 없습니다.',
          judgment: '현장(Main LR)과 송출 소리는 재생 환경이 완전히 다릅니다 — 강당 스피커와 폰·이어폰. 같은 믹스를 그대로 복사하면 한쪽은 반드시 손해이므로 버스를 분리해 송출 버스에서 밸런스와 음압을 한 번 더 잡아야 합니다. 아날로그 출력이 모자란 부분은 USB 카드로 PC/OBS에 직송해 우회합니다.',
          actions: [
            '동일 입력을 **Mix Bus 9·10 스테레오 페어**로 분리해 송출 전용 밸런스·음압을 별도 조정',
            '**X-USB 32×32** 카드로 PC/OBS에 직접 전송',
            '현장 보조 스피커는 **Matrix 1·2**로 분리 — 빈 XLR 단자(Out 5·6 등)에 할당하고 거리 차이만큼 Delay 적용',
            '스테이지 모니터는 Mix Bus 1·2 → Out 1·2로 분리, Main LR은 FOH 메인 스피커 전담'
          ],
          specs: [
            { k: 'STREAM BUS', v: 'Mix Bus 9 · 10 (Stereo)' },
            { k: 'LINK', v: 'X-USB 32×32' },
            { k: 'WALL', v: 'Matrix 1 · 2' },
            { k: 'MONITOR', v: 'Mix Bus 1·2 → Out 1·2' }
          ],
          result: '현장 볼륨을 수정해도 송출 밸런스가 망가지지 않는 안정적인 동시 송출 파이프라인을 확립했습니다. 같은 입력을 쓰더라도 출력 목적별로 버스를 나눠야 한다는 것이 이 작업의 기준입니다.'
        },
        {
          tag: 'SIDECHAIN · VOCAL BALANCE — BEHRINGER X32',
          title: '교회 찬양팀 백보컬 뭉개짐 해결 — X32 Ducker & EQ',
          meta: [
            { k: 'CONSOLE', v: 'Behringer X32' },
            { k: 'MODULE', v: 'Gate Ducker (Sidechain)' },
            { k: 'KEY', v: 'Lead Vocal' }
          ],
          problem: '리드 보컬과 백보컬이 동시에 들어가는 후렴 구간에서 중역대가 겹치며 가사 전달력이 떨어지고, 백보컬이 뭉개져 들렸습니다.',
          judgment: '무작정 볼륨을 내리면 백보컬이 아예 사라집니다. 리드 보컬이 나올 때만 미세하게 자리를 비켜 주는 사이드체인 더킹(Ducker)으로 공간을 만들고, 주파수 역할을 나눠 중역대 겹침을 줄여야 했습니다. X32 더커는 대역이 아니라 전대역 볼륨을 누르는 방식이라 Range를 작게, 키 필터로 악기 블리드를 막는 설정이 핵심입니다.',
          actions: [
            '백보컬 버스/채널에 **리드 보컬을 키(Key) 소스**로 건 더커 적용',
            '처음 제안한 −2~−3 dB 세팅에서 “백보컬이 다 뭉개진다”는 실측 피드백을 받고, 전대역을 누르는 방식에 맞게 **Range 1.5~2 dB**로 축소',
            '**Hold 0~5 ms · Release 약 180 ms**로 짧게, **Key HPF 약 300 Hz**로 저역 팝·공명에 의한 오작동 차단',
            'Gate 세팅은 UTILITY Copy/Paste 대신 **LIBRARY** Gate 프리셋으로 저장·불러오기'
          ],
          specs: [
            { k: 'RANGE', v: '1.5 – 2 dB' },
            { k: 'HOLD', v: '0 – 5 ms' },
            { k: 'RELEASE', v: '≈ 180 ms' },
            { k: 'KEY HPF', v: '≈ 300 Hz' }
          ],
          result: '후렴 구간에서도 리드 가사 명료도를 유지하면서 백보컬 화음의 자연스러운 두께를 확보했습니다. 사이드체인 하나를 걸 때도 장비가 볼륨을 누르는 방식(전대역)을 먼저 이해하고 수치를 잡아야 한다는 점을 배웠습니다.'
        },
        {
          tag: 'MIXING · MASTERING — REAPER',
          title: '밴드부 무대 음원 보컬·마스터링 & 오버더빙 정돈',
          meta: [
            { k: 'DAW', v: 'REAPER' },
            { k: 'PLUGINS', v: 'ReaPlugs · JS' },
            { k: 'RENDER', v: '48 kHz · 24-bit WAV' }
          ],
          problem: '《월아한마당》 밴드부 〈사랑하긴 했었나요〉·〈넌 내게 반했어〉 등 무대 영상 음원과 별도 녹음한 오버더빙 보컬은 선명해서 반주 위에 붕 뜨기 쉽고, 폰 스피커로 들으면 스네어 피크와 음압 편차가 크게 들렸습니다.',
          judgment: '공간계(리버브·딜레이)를 채널에 직접 얹으면 나중에 수정하기 어렵고, 마스터 리미터를 과하게 누르면 드럼 타격감이 죽습니다. 보컬은 정리 → 음정 → 다이내믹 → 디에서 → 톤 순서로 쌓고, 공간계는 Send 트랙으로 분리하며, 마스터는 True Peak 상한만 지키고 음압은 별도로 맞추는 쪽이 수정에 유리합니다.',
          actions: [
            '**ReaGate → ReaTune(Attack 45~60 ms) → ReaEQ(HPF 90 Hz, 280 Hz −2.5 dB) → ReaComp(3:1~4:1, GR −4~−6 dB) → ReaXcomp(6~8 kHz 디에서) → Saturation** 순서로 정리',
            '공간계는 **Send(Dry −inf / Wet)** 트랙으로 분리 — ReaVerbate / ReaDelay',
            '마스터는 **ReaLimit Ceiling −1.0 dBTP · True Peak ON**으로 유튜브·스트리밍 기준 음압(−14~−11 LUFS 범위) 확보'
          ],
          specs: [
            { k: 'CEILING', v: '−1.0 dBTP · True Peak ON' },
            { k: 'LOUDNESS', v: '−14 ~ −11 LUFS' },
            { k: 'FX SEND', v: 'Dry −inf · Wet (ReaVerbate / ReaDelay)' }
          ],
          result: '보컬을 다시 손봐도 공간계 트랙을 건드리지 않는 수정 유연성과, 폰 스피커에서도 무너지지 않는 모바일 재생 호환성을 동시에 확보했습니다.'
        }
      ],
      videos: [
        {
          "cat": "band",
          "kicker": "LIVE BAND · 2026 월아한마당",
          "title": "밴드부 인트로 — 〈사랑하긴 했었나요〉",
          "artist": "잔나비",
          "roles": [
            "Multicam",
            "Audio Mix",
            "Thumbnail"
          ],
          "desc": "2026 《월아한마당》 밴드부 ‘인트로’ 무대. 카메라 4대(캠코더 3대 + 카메라 1대)로 찍은 4K 원본을 프리미어 프로에서 멀티캠 편집하고, X32 믹서 음원에 REAPER 보컬 체인·마스터링을 적용했습니다. 무대 캡처 3장으로 유튜브 썸네일을 만들고 설명란 크레딧까지 정리했습니다.",
          "specs": [
            {
              "k": "CAMERA",
              "v": "4 CAMS · 4K"
            },
            {
              "k": "AUDIO",
              "v": "X32 → REAPER"
            },
            {
              "k": "EDIT",
              "v": "Premiere Pro"
            },
            {
              "k": "THUMBNAIL",
              "v": "1280×720"
            }
          ],
          "thumb": "assets/video/band-saranghagin.jpg",
          "url": "https://youtu.be/jlkpCuE3ZVU",
          "linkLabel": "YouTube에서 보기"
        },
        {
          "cat": "band",
          "kicker": "LIVE BAND · 2026 월아한마당",
          "title": "밴드부 인트로 — 〈넌 내게 반했어〉",
          "artist": "노브레인",
          "roles": [
            "Multicam",
            "Audio Mix",
            "Caption",
            "Thumbnail"
          ],
          "desc": "100GB가 넘는 4K 원본을 V1·V2 파형으로 수동 싱크해 편집하고, 흔들린 구간만 소스 시퀀스에서 안정화했습니다. TV 오버스캔에 맞춰 캡컷 자막 좌표를 보정하고 REAPER로 보컬·마스터를 마무리한 뒤, 유튜브 썸네일 2종과 인스타 릴스용 9:16 커버 2종을 제작했습니다.",
          "specs": [
            {
              "k": "CAMERA",
              "v": "4 CAMS · 4K"
            },
            {
              "k": "EDIT",
              "v": "Premiere Pro · CapCut"
            },
            {
              "k": "AUDIO",
              "v": "X32 → REAPER"
            },
            {
              "k": "EXTRA",
              "v": "Reels 9:16 Cover"
            }
          ],
          "thumb": "assets/video/band-nonnaegae.jpg",
          "url": "https://youtu.be/ybqtLrj-CHE",
          "linkLabel": "YouTube에서 보기"
        },
        {
          "cat": "dance",
          "kicker": "DANCE STAGE · 2026 월아한마당",
          "title": "댄스부 VAMOS — 〈NEON〉",
          "artist": "A2O LITE",
          "roles": [
            "Stage Edit",
            "Thumbnail"
          ],
          "desc": "《월아한마당》 댄스부 VAMOS의 〈NEON〉 무대 영상을 편집했습니다. 흰 의상 2인 컷 무대 캡처를 기준으로 양옆 검은 테두리와 앞쪽 스피커를 정리하고, 네온 블루 조명에 맞춰 1280×720 썸네일을 제작했습니다.",
          "specs": [
            {
              "k": "SONG",
              "v": "A2O LITE — NEON"
            },
            {
              "k": "ROLE",
              "v": "Stage Edit · Thumbnail"
            },
            {
              "k": "FORMAT",
              "v": "1280×720"
            },
            {
              "k": "STYLE",
              "v": "Neon Blue · Modern"
            }
          ],
          "thumb": "assets/video/vamos-neon.jpg",
          "url": "",
          "linkLabel": ""
        },
        {
          "cat": "dance",
          "kicker": "DANCE STAGE · 2026 월아한마당",
          "title": "댄스부 VAMOS — 〈체포하겠어〉",
          "artist": "ILLIT",
          "roles": [
            "Stage Edit",
            "Thumbnail"
          ],
          "desc": "VAMOS 무대 영상 2편 중 〈체포하겠어〉. 4명 전원의 표정이 가장 선명한 컷을 골라 인물 뒤에 큰 타이틀을 배치한 1280×720 썸네일을 제작하고, 〈NEON〉과 같은 모던 시리즈 톤으로 통일했습니다.",
          "specs": [
            {
              "k": "SONG",
              "v": "ILLIT — 체포하겠어"
            },
            {
              "k": "ROLE",
              "v": "Stage Edit · Thumbnail"
            },
            {
              "k": "FORMAT",
              "v": "1280×720"
            },
            {
              "k": "STYLE",
              "v": "Tilted Title · Modern"
            }
          ],
          "thumb": "assets/video/vamos-arrest.jpg",
          "url": "",
          "linkLabel": ""
        },
        {
          "cat": "trailer",
          "kicker": "FESTIVAL TRAILER · 2026 월아한마당",
          "title": "축제 패러디 예고편 《축제와 사는 남자》",
          "artist": "2026 월아한마당",
          "roles": [
            "Ending Edit",
            "Teaser Edit",
            "Sound Design"
          ],
          "desc": "83.6초 원본의 9초 검은 공백을 1.13초 블랙 비트로 줄이고, 타이틀에 슬로우 푸시인·비네트·서브 드롭(68→36 Hz)을 넣어 75.5초 엔딩 편집본을 완성했습니다. 스포가 되는 대사와 날짜를 덜어낸 17.15초 인스타 릴스 티저(1080×1920)도 따로 제작했습니다.",
          "specs": [
            {
              "k": "RUNTIME",
              "v": "75.5s · 17.15s"
            },
            {
              "k": "FORMAT",
              "v": "1280×720 · 1080×1920"
            },
            {
              "k": "EDIT",
              "v": "Black beat 1.13s"
            },
            {
              "k": "SOUND",
              "v": "Sub drop 68→36 Hz"
            }
          ],
          "thumb": "assets/video/festival-trailer.jpg",
          "url": "https://youtu.be/AJVnep513pE",
          "linkLabel": "YouTube에서 보기"
        },
        {
          "cat": "branding",
          "kicker": "CLUB BRANDING · INSTAGRAM",
          "title": "방송부 @jinyang_jbbs 인스타그램 3분할 배너",
          "artist": "",
          "roles": [
            "Branding",
            "Graphic Edit",
            "Photo Edit"
          ],
          "desc": "방송부 인스타그램 메인용 3분할 배너. 카메라·모니터 등 장비 사진을 흑백 누끼로 합성하고, 최신 글이 왼쪽에 붙는 인스타그램 그리드 특성에 맞춰 오른쪽(S) → 가운데(B) → 왼쪽(J) 순서로 올리면 J·B·S가 한 줄로 이어지게 설계한 1080×1440 3장 세트입니다.",
          "specs": [
            {
              "k": "FORMAT",
              "v": "3 × 1080×1440 (4:5)"
            },
            {
              "k": "UPLOAD",
              "v": "S → B → J (R → L)"
            },
            {
              "k": "STYLE",
              "v": "Monochrome · Editorial"
            },
            {
              "k": "USE",
              "v": "Instagram Main Grid"
            }
          ],
          "thumb": "assets/video/jbbs-branding.jpg",
          "url": "",
          "linkLabel": ""
        }
      ],
      ab: { before: '', after: '' },
      contact: { email: '', instagram: '', name: '' }
    };

    /* ---------- tiny helpers ---------- */
    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function inlineMd(s) {
      return esc(s).replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
    }
    function safeUrl(u, allowMailto) {
      var s = String(u == null ? '' : u).trim();
      if (!s) return '';
      if (/^(https?:)?\/\//i.test(s)) return s;
      if (allowMailto && /^mailto:/i.test(s)) return s;
      if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return ''; // reject javascript:, data:, etc.
      return s; // relative path
    }
    function linkText(u) {
      var s = String(u || '').trim();
      if (!s) return '';
      s = s.replace(/^[a-z]+:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
      if (s.length > 42) s = s.slice(0, 40) + '…';
      return s;
    }
    function ytId(u) {
      var s = String(u || '');
      var m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|i\.ytimg\.com\/vi\/)([A-Za-z0-9_-]{11})/);
      return m ? m[1] : '';
    }
    function ytThumb(u) { var id = ytId(u); return id ? 'https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg' : ''; }
    function ytFallback(u) { var id = ytId(u); return id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : ''; }
    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function splitLines(v) {
      return String(v == null ? '' : v).split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 0; });
    }
    function splitCsv(v) {
      return String(v == null ? '' : v).split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 0; });
    }
    function parseKv(v) {
      var out = [];
      splitLines(v).forEach(function (line) {
        var p = line.indexOf('|');
        if (p < 0) p = line.indexOf(':');
        var k, val;
        if (p < 0) { k = line; val = ''; }
        else { k = line.slice(0, p).trim(); val = line.slice(p + 1).trim(); }
        if (k) out.push({ k: k, v: val });
      });
      return out;
    }
    function kvText(arr) {
      return (arr || []).map(function (kv) { return kv.k + ' | ' + kv.v; }).join('\n');
    }
    function getPath(obj, path) {
      return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
    }
    function setPath(obj, path, value) {
      var parts = path.split('.');
      var cur = obj;
      for (var i = 0; i < parts.length - 1; i++) {
        cur = cur[parts[i]];
        if (cur == null) return;
      }
      cur[parts[parts.length - 1]] = value;
    }

    /* ---------- pure JS SHA-256 (hex, UTF-8) ---------- */
    function sha256Hex(msg) {
      function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
      function utf8Bytes(s) {
        var out = '';
        for (var i = 0; i < s.length; i++) {
          var c = s.charCodeAt(i);
          if (c < 0x80) out += String.fromCharCode(c);
          else if (c < 0x800) out += String.fromCharCode(0xC0 | (c >> 6), 0x80 | (c & 63));
          else if (c < 0xD800 || c >= 0xE000) out += String.fromCharCode(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
          else {
            i++;
            c = 0x10000 + (((c & 0x3FF) << 10) | (s.charCodeAt(i) & 0x3FF));
            out += String.fromCharCode(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
          }
        }
        return out;
      }
      var K = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
      ];
      var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
      var s = utf8Bytes(String(msg));
      var bitLen = s.length * 8;
      s += '\x80';
      while (s.length % 64 !== 56) s += '\x00';
      var hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
      s += String.fromCharCode((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255,
        (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
      for (var chunk = 0; chunk < s.length; chunk += 64) {
        var w = new Array(64);
        var i;
        for (i = 0; i < 16; i++) {
          w[i] = (s.charCodeAt(chunk + i * 4) << 24) | (s.charCodeAt(chunk + i * 4 + 1) << 16) |
            (s.charCodeAt(chunk + i * 4 + 2) << 8) | s.charCodeAt(chunk + i * 4 + 3);
        }
        for (i = 16; i < 64; i++) {
          var s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
          var s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
          w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
        for (i = 0; i < 64; i++) {
          var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
          var ch = (e & f) ^ (~e & g);
          var temp1 = (h + S1 + ch + K[i] + w[i]) | 0;
          var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
          var maj = (a & b) ^ (a & c) ^ (b & c);
          var temp2 = (S0 + maj) | 0;
          h = g; g = f; f = e; e = (d + temp1) | 0;
          d = c; c = b; b = a; a = (temp1 + temp2) | 0;
        }
        H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
        H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
      }
      var hex = '';
      for (var k = 0; k < 8; k++) hex += ('00000000' + (H[k] >>> 0).toString(16)).slice(-8);
      return hex;
    }

    /* ---------- data validation / normalization ---------- */
    function isValidData(o) {
      return !!(o && typeof o === 'object' && o.hero && Array.isArray(o.works) && Array.isArray(o.cases) && o.contact && o.ab);
    }
    function normalize(o) {
      var d = clone(o);
      var h = d.hero || {};
      d.hero = {
        headline: Array.isArray(h.headline) && h.headline.length ? h.headline.map(String) : clone(DEFAULT_DATA.hero.headline),
        lead: typeof h.lead === 'string' ? h.lead : '',
        readout: Array.isArray(h.readout) ? h.readout.map(function (r) { return { k: String((r && r.k) || ''), v: String((r && r.v) || ''), hot: !!(r && r.hot) }; }) : clone(DEFAULT_DATA.hero.readout),
        overview: Array.isArray(h.overview) ? h.overview.map(function (it) { return { index: String((it && it.index) || ''), title: String((it && it.title) || ''), text: String((it && it.text) || '') }; }) : clone(DEFAULT_DATA.hero.overview)
      };
      d.works = d.works.map(function (w) {
        w = w || {};
        return {
          layout: (w.layout === 'split' || w.layout === 'tools') ? w.layout : 'feature',
          kicker: String(w.kicker || ''),
          title: String(w.title || ''),
          body: String(w.body || ''),
          tags: Array.isArray(w.tags) ? w.tags.map(String) : [],
          videos: Array.isArray(w.videos) ? w.videos.map(function (v) { v = v || {}; return { title: String(v.title || ''), artist: String(v.artist || ''), sub: String(v.sub || ''), url: String(v.url || ''), thumb: String(v.thumb || '') }; }) : [],
          tools: Array.isArray(w.tools) ? w.tools.map(function (t) { t = t || {}; return { label: String(t.label || ''), title: String(t.title || ''), desc: String(t.desc || ''), list: Array.isArray(t.list) ? t.list.map(String) : [], url: String(t.url || ''), eqDemo: !!t.eqDemo }; }) : []
        };
      });
      d.videos = Array.isArray(d.videos) ? d.videos.map(function (v) {
        v = v || {};
        return {
          cat: (v.cat === 'band' || v.cat === 'dance' || v.cat === 'trailer' || v.cat === 'branding') ? v.cat : 'band',
          kicker: String(v.kicker || ''),
          title: String(v.title || ''),
          artist: String(v.artist || ''),
          roles: Array.isArray(v.roles) ? v.roles.map(String) : [],
          desc: String(v.desc || ''),
          specs: Array.isArray(v.specs) ? v.specs.map(function (m) { m = m || {}; return { k: String(m.k || ''), v: String(m.v || '') }; }) : [],
          thumb: String(v.thumb || ''),
          url: String(v.url || ''),
          linkLabel: String(v.linkLabel || '')
        };
      }) : clone(DEFAULT_DATA.videos);
      d.cases = d.cases.map(function (c) {
        c = c || {};
        return {
          tag: String(c.tag || ''),
          title: String(c.title || ''),
          meta: Array.isArray(c.meta) ? c.meta.map(function (m) { m = m || {}; return { k: String(m.k || ''), v: String(m.v || '') }; }) : [],
          problem: String(c.problem || ''),
          judgment: String(c.judgment || ''),
          actions: Array.isArray(c.actions) ? c.actions.map(String) : [],
          specs: Array.isArray(c.specs) ? c.specs.map(function (m) { m = m || {}; return { k: String(m.k || ''), v: String(m.v || '') }; }) : [],
          result: String(c.result || '')
        };
      });
      d.ab = { before: String((d.ab && d.ab.before) || ''), after: String((d.ab && d.ab.after) || '') };
      d.contact = {
        email: String((d.contact && d.contact.email) || ''),
        instagram: String((d.contact && d.contact.instagram) || ''),
        name: String((d.contact && d.contact.name) || '')
      };
      return d;
    }

    /* ---------- view rendering ---------- */
    var eqDemoEl = null;

    function captureEqDemo() {
      var el = document.getElementById('eqDemo');
      if (el) eqDemoEl = el;
      if (eqDemoEl && eqDemoEl.parentNode) eqDemoEl.parentNode.removeChild(eqDemoEl);
      return eqDemoEl;
    }
    function attachEqDemo(root) {
      if (!root || !eqDemoEl) return false;
      var slot = root.querySelector('.eq-demo-slot');
      if (slot) { slot.appendChild(eqDemoEl); return true; }
      return false;
    }

    function headlineHtml(lines) {
      return (lines || []).map(function (line) {
        var h = esc(String(line == null ? '' : line).trim());
        h = h.replace(/ &amp; /g, ' <span class="h1-amp">&amp;</span> ');
        h = h.replace(/\.$/, '<span class="h1-dot">.</span>');
        return '<span class="h1-line">' + h + '</span>';
      }).join('');
    }
    function readoutHtml(rows) {
      return (rows || []).map(function (r) {
        return '<div><dt>' + esc(r.k) + '</dt><dd' + (r.hot ? ' class="hot"' : '') + '>' + esc(r.v) + '</dd></div>';
      }).join('');
    }
    function overviewHtml(items) {
      return (items || []).map(function (it) {
        return '<div class="ov"><p class="ov-index">' + esc(it.index) + '</p><h3>' + esc(it.title) + '</h3><p>' + esc(it.text) + '</p></div>';
      }).join('');
    }
    function tagsHtml(tags) {
      if (!tags || !tags.length) return '';
      return '<ul class="tag-list" aria-label="역할">' + tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
    }
    function videoCardHtml(v, inline) {
      var url = safeUrl(v.url);
      var thumb = safeUrl(v.thumb) || ytThumb(v.url);
      var fallback = ytFallback(v.url) || ytFallback(v.thumb);
      if (fallback === thumb) fallback = '';
      var tag = url ? 'a' : 'div';
      var attrs = url ? ' href="' + esc(url) + '" target="_blank" rel="noopener noreferrer"' : '';
      var img = thumb
        ? '<img src="' + esc(thumb) + '" width="1280" height="720" alt="' + esc((v.title || '영상') + ' 썸네일') + '"' + (fallback ? ' onerror="this.onerror=null;this.src=\'' + esc(fallback) + '\'"' : '') + '>'
        : '';
      var title = esc(v.title || '');
      if (v.artist) title += '<span>' + esc(v.artist) + '</span>';
      var link = url ? '<span class="video-link">' + esc(linkText(url)) + ' ↗</span>' : '';
      return '<' + tag + ' class="video-card' + (inline ? ' video-card-inline' : '') + '"' + attrs + '>' +
        '<div class="thumb">' + img +
          '<span class="thumb-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>' +
        '</div>' +
        '<div class="video-meta">' +
          '<p class="video-title">' + title + '</p>' +
          '<p class="video-sub">' + esc(v.sub || '') + '</p>' +
          link +
        '</div>' +
      '</' + tag + '>';
    }

    /* ---------- 02 VIDEO PRODUCTION (video works) ---------- */
    var VIDEO_CATS = [
      { key: 'all', label: '전체' },
      { key: 'band', label: '라이브 밴드' },
      { key: 'dance', label: '댄스부' },
      { key: 'trailer', label: '예고편' },
      { key: 'branding', label: '브랜딩' }
    ];
    var activeVFilter = 'all';

    function videoSectionCardHtml(v) {
      var url = safeUrl(v.url);
      var thumb = safeUrl(v.thumb) || ytThumb(v.url);
      var alt = (v.title || '영상 작업물') + ' 썸네일';
      var img = thumb
        ? '<img src="' + esc(thumb) + '" width="1280" height="720" alt="' + esc(alt) + '" loading="lazy" decoding="async">'
        : '';
      var play = '<span class="vplay" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>';
      var thumbHtml = url
        ? '<a class="vthumb" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc((v.title || '영상') + ' 보기') + '">' + img + play + '</a>'
        : '<div class="vthumb">' + img + '</div>';
      var roles = (v.roles || []).filter(function (r) { return String(r).trim(); }).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('');
      var specs = (v.specs || []).filter(function (s) { return s && (s.k || s.v); }).map(function (s) {
        return '<div><dt>' + esc(s.k) + '</dt><dd>' + esc(s.v) + '</dd></div>';
      }).join('');
      var title = esc(v.title || '') + (v.artist ? '<span>' + esc(v.artist) + '</span>' : '');
      var link = url
        ? '<div class="vfoot"><a class="vlink" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(v.linkLabel || '영상 보기') + ' <span aria-hidden="true">↗</span></a></div>'
        : '';
      return '<article class="vcard" data-cat="' + esc(v.cat || '') + '">' +
        thumbHtml +
        '<div class="vbody">' +
          (v.kicker ? '<p class="vkicker">' + esc(v.kicker) + '</p>' : '') +
          '<h3 class="vtitle">' + title + '</h3>' +
          (roles ? '<ul class="vroles" aria-label="역할">' + roles + '</ul>' : '') +
          (v.desc ? '<p class="vdesc">' + esc(v.desc) + '</p>' : '') +
          (specs ? '<dl class="vspecs">' + specs + '</dl>' : '') +
          link +
        '</div>' +
      '</article>';
    }
    function videoFilterBarHtml(items) {
      return VIDEO_CATS.map(function (c) {
        var n = c.key === 'all' ? items.length : items.filter(function (v) { return v.cat === c.key; }).length;
        var on = activeVFilter === c.key;
        return '<button type="button" class="vfilter' + (on ? ' is-active' : '') + '" data-vfilter="' + c.key + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          esc(c.label) + '<span class="vfilter-n">' + n + '</span></button>';
      }).join('');
    }
    function renderVideoView(d) {
      var items = d.videos || [];
      if (activeVFilter !== 'all' && !items.some(function (v) { return v.cat === activeVFilter; })) activeVFilter = 'all';
      var bar = document.getElementById('videoFilters');
      if (bar) { bar.innerHTML = videoFilterBarHtml(items); bar.hidden = false; }
      var list = document.getElementById('videosList');
      if (!list) return;
      var shown = activeVFilter === 'all' ? items : items.filter(function (v) { return v.cat === activeVFilter; });
      list.innerHTML = shown.map(videoSectionCardHtml).join('') || '<p class="vempty">이 분류에 등록된 영상 작업물이 아직 없습니다.</p>';
    }

    function toolCardHtml(t) {
      var inner = '<p class="tool-label">' + esc(t.label) + '</p>' +
        '<h4>' + esc(t.title) + '</h4>' +
        (t.desc ? '<p class="tool-desc">' + esc(t.desc) + '</p>' : '');
      if (t.list && t.list.length) {
        inner += '<ul class="tool-list">' + t.list.map(function (li) { return '<li>' + esc(li) + '</li>'; }).join('') + '</ul>';
      }
      var url = safeUrl(t.url);
      if (url) {
        inner += '<a class="text-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(linkText(url)) + ' ↗</a>';
      }
      if (t.eqDemo) inner += '<div class="eq-demo-slot"></div>';
      return '<div class="tool-card">' + inner + '</div>';
    }
    function workViewHtml(w) {
      var layout = (w.layout === 'split' || w.layout === 'tools') ? w.layout : 'feature';
      var copy = '<div class="work-copy">' +
        '<p class="work-kicker">' + esc(w.kicker) + '</p>' +
        '<h3>' + esc(w.title) + '</h3>' +
        (w.body ? '<p class="work-body">' + esc(w.body) + '</p>' : '') +
      '</div>';
      if (layout === 'tools') {
        var grid = (w.tools || []).map(toolCardHtml).join('');
        return '<article class="work work-tools">' +
          '<div class="work-head">' + copy + tagsHtml(w.tags) + '</div>' +
          (grid ? '<div class="tool-grid">' + grid + '</div>' : '') +
        '</article>';
      }
      if (layout === 'split') {
        var first = (w.videos || [])[0];
        var rest = (w.videos || []).slice(1);
        return '<article class="work work-split">' +
          '<div class="work-head">' +
            '<div class="work-copy">' +
              '<p class="work-kicker">' + esc(w.kicker) + '</p>' +
              '<h3>' + esc(w.title) + '</h3>' +
              (w.body ? '<p class="work-body">' + esc(w.body) + '</p>' : '') +
              tagsHtml(w.tags) +
            '</div>' +
            (first ? videoCardHtml(first, true) : '') +
          '</div>' +
          (rest.length ? '<div class="video-grid">' + rest.map(function (v) { return videoCardHtml(v, false); }).join('') + '</div>' : '') +
        '</article>';
      }
      var vids = (w.videos || []).map(function (v) { return videoCardHtml(v, false); }).join('');
      return '<article class="work work-feature">' +
        '<div class="work-head">' + copy + tagsHtml(w.tags) + '</div>' +
        (vids ? '<div class="video-grid">' + vids + '</div>' : '') +
      '</article>';
    }
    function caseViewHtml(c, i) {
      var titleId = 'case-' + (i + 1) + '-title';
      var meta = (c.meta || []).filter(function (m) { return m.k || m.v; }).map(function (m) {
        return '<li><span>' + esc(m.k) + '</span>' + esc(m.v) + '</li>';
      }).join('');
      var actions = (c.actions || []).filter(function (a) { return String(a).trim(); }).map(function (a) {
        return '<li>' + inlineMd(a) + '</li>';
      }).join('');
      var specs = (c.specs || []).filter(function (m) { return m.k || m.v; }).map(function (m) {
        return '<div><dt>' + esc(m.k) + '</dt><dd>' + esc(m.v) + '</dd></div>';
      }).join('');
      return '<article class="case" aria-labelledby="' + titleId + '">' +
        '<header class="case-head">' +
          '<div class="case-top"><span class="case-no">CASE ' + pad2(i + 1) + '</span><span class="case-tag">' + esc(c.tag) + '</span></div>' +
          '<h3 id="' + titleId + '">' + esc(c.title) + '</h3>' +
          (meta ? '<ul class="case-meta" aria-label="사용 장비">' + meta + '</ul>' : '') +
        '</header>' +
        '<ol class="case-steps">' +
          '<li class="case-step"><p class="case-step-label"><span>01</span>문제 / 환경</p><p class="case-step-text">' + esc(c.problem) + '</p></li>' +
          '<li class="case-step"><p class="case-step-label"><span>02</span>판단 근거</p><p class="case-step-text">' + esc(c.judgment) + '</p></li>' +
          '<li class="case-step case-step-action">' +
            '<p class="case-step-label"><span>03</span>실제 조치</p>' +
            (actions ? '<ul class="case-actions">' + actions + '</ul>' : '') +
            (specs ? '<dl class="case-specs">' + specs + '</dl>' : '') +
          '</li>' +
          '<li class="case-step"><p class="case-step-label"><span>04</span>결과 / 배운 점</p><p class="case-step-text">' + esc(c.result) + '</p></li>' +
        '</ol>' +
      '</article>';
    }
    function contactViewHtml(c) {
      var email = String(c.email || '').trim();
      var ig = String(c.instagram || '').trim();
      var name = String(c.name || '').trim();
      var out = '';
      if (email) {
        var plainEmail = email.replace(/^mailto:/i, '');
        var mhref = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(plainEmail) ? 'mailto:' + plainEmail : safeUrl(email, true);
        out += '<div class="contact-slot"><span class="contact-key">EMAIL</span>' +
          (mhref ? '<a class="contact-val contact-link" href="' + esc(mhref) + '">' + esc(plainEmail) + '</a>' : '<span class="contact-val">' + esc(plainEmail) + '</span>') +
          '</div>';
      } else {
        out += '<div class="contact-slot"><span class="contact-key">EMAIL</span><span class="contact-val contact-placeholder">연락처 추가 예정</span></div>';
      }
      if (ig) {
        var ihref = '';
        if (/^https?:\/\//i.test(ig)) ihref = ig;
        else if (/^@/.test(ig)) ihref = 'https://instagram.com/' + ig.replace(/^@+/, '');
        else if (/^[a-z0-9._]+$/i.test(ig)) ihref = 'https://instagram.com/' + ig;
        out += '<div class="contact-slot"><span class="contact-key">INSTAGRAM</span>' +
          (ihref ? '<a class="contact-val contact-link" href="' + esc(safeUrl(ihref) || '#') + '" target="_blank" rel="noopener noreferrer">' + esc(ig) + '</a>' : '<span class="contact-val">' + esc(ig) + '</span>') +
          '</div>';
      } else {
        out += '<div class="contact-slot"><span class="contact-key">INSTAGRAM</span><span class="contact-val contact-placeholder">연락처 추가 예정</span></div>';
      }
      if (name) {
        out += '<div class="contact-slot"><span class="contact-key">NAME</span><span class="contact-val">' + esc(name) + '</span></div>';
      }
      return out;
    }

    function renderView(d) {
      var title = document.getElementById('hero-title');
      if (title) title.innerHTML = headlineHtml(d.hero.headline);
      var lead = document.getElementById('heroLead');
      if (lead) lead.textContent = d.hero.lead || '';
      var readout = document.getElementById('readoutRows');
      if (readout) readout.innerHTML = readoutHtml(d.hero.readout);
      var ov = document.getElementById('overviewGrid');
      if (ov) ov.innerHTML = overviewHtml(d.hero.overview);

      var works = document.getElementById('worksList');
      if (works) {
        captureEqDemo();
        works.innerHTML = (d.works || []).map(workViewHtml).join('');
        attachEqDemo(works);
      }
      renderVideoView(d);
      var cases = document.getElementById('casesList');
      if (cases) cases.innerHTML = (d.cases || []).map(caseViewHtml).join('');
      var casesDesc = document.getElementById('casesDesc');
      if (casesDesc) {
        casesDesc.textContent = '실제 현장에서 마주친 문제를 어떤 장비로, 왜 그렇게 판단해 풀었는지 정리한 실전 트러블슈팅 ' + (d.cases || []).length + '건.';
      }
      var cg = document.getElementById('contactGrid');
      if (cg) cg.innerHTML = contactViewHtml(d.contact || {});
    }

    /* ---------- edit rendering ---------- */
    function workEditHtml(w, i, total) {
      var videos = (w.videos || []).map(function (v, j) {
        return '<div class="ed-subcard">' +
          '<div class="ed-subcard-head"><span>VIDEO ' + (j + 1) + '</span>' +
            '<button type="button" class="abtn abtn-xs abtn-danger" data-admin-action="video-del" data-idx="' + i + '" data-jdx="' + j + '">삭제</button></div>' +
          '<div class="ed-grid-2">' +
            '<label class="ed-field"><span>영상 제목</span><input class="ed-input" data-bind="works.' + i + '.videos.' + j + '.title" value="' + esc(v.title) + '"></label>' +
            '<label class="ed-field"><span>아티스트 · 부제 (선택)</span><input class="ed-input" data-bind="works.' + i + '.videos.' + j + '.artist" value="' + esc(v.artist) + '"></label>' +
          '</div>' +
          '<label class="ed-field"><span>설명 문구</span><input class="ed-input" data-bind="works.' + i + '.videos.' + j + '.sub" value="' + esc(v.sub) + '"></label>' +
          '<div class="ed-grid-2">' +
            '<label class="ed-field"><span>링크 URL</span><input class="ed-input ed-mono" data-bind="works.' + i + '.videos.' + j + '.url" data-type="videoUrl" data-idx="' + i + '" data-jdx="' + j + '" value="' + esc(v.url) + '" placeholder="https://youtu.be/..."></label>' +
            '<label class="ed-field"><span>썸네일 URL (비우면 YouTube 자동)</span><input class="ed-input ed-mono" data-bind="works.' + i + '.videos.' + j + '.thumb" value="' + esc(v.thumb) + '" placeholder="https://..."></label>' +
          '</div>' +
        '</div>';
      }).join('');
      var tools = (w.tools || []).map(function (t, j) {
        return '<div class="ed-subcard">' +
          '<div class="ed-subcard-head"><span>TOOL ' + (j + 1) + '</span>' +
            '<button type="button" class="abtn abtn-xs abtn-danger" data-admin-action="tool-del" data-idx="' + i + '" data-jdx="' + j + '">삭제</button></div>' +
          '<div class="ed-grid-2">' +
            '<label class="ed-field"><span>라벨</span><input class="ed-input ed-mono" data-bind="works.' + i + '.tools.' + j + '.label" value="' + esc(t.label) + '"></label>' +
            '<label class="ed-field"><span>제목</span><input class="ed-input" data-bind="works.' + i + '.tools.' + j + '.title" value="' + esc(t.title) + '"></label>' +
          '</div>' +
          '<label class="ed-field"><span>설명</span><textarea class="ed-textarea" data-bind="works.' + i + '.tools.' + j + '.desc" rows="2">' + esc(t.desc) + '</textarea></label>' +
          '<label class="ed-field"><span>목록 (한 줄에 하나)</span><textarea class="ed-textarea" data-bind="works.' + i + '.tools.' + j + '.list" data-type="lines" rows="3">' + esc((t.list || []).join('\n')) + '</textarea></label>' +
          '<div class="ed-grid-2">' +
            '<label class="ed-field"><span>링크 URL (선택)</span><input class="ed-input ed-mono" data-bind="works.' + i + '.tools.' + j + '.url" value="' + esc(t.url) + '" placeholder="https://..."></label>' +
            '<label class="ed-check ed-check-lg"><input type="checkbox" data-bind="works.' + i + '.tools.' + j + '.eqDemo" data-type="eqdemo" data-idx="' + i + '" data-jdx="' + j + '"' + (t.eqDemo ? ' checked' : '') + '><span>EQ 핑크노이즈 데모 위젯 표시</span></label>' +
          '</div>' +
        '</div>';
      }).join('');
      var showTools = w.layout === 'tools' || (w.tools && w.tools.length);
      var hasEq = (w.tools || []).some(function (t) { return t.eqDemo; });
      return '<article class="ed-card" data-idx="' + i + '">' +
        '<div class="ed-card-head">' +
          '<span class="ed-card-no">PROJECT ' + pad2(i + 1) + '</span>' +
          '<div class="ed-card-tools">' +
            '<button type="button" class="abtn abtn-xs" data-admin-action="work-up" data-idx="' + i + '"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
            '<button type="button" class="abtn abtn-xs" data-admin-action="work-down" data-idx="' + i + '"' + (i === total - 1 ? ' disabled' : '') + '>↓</button>' +
            '<button type="button" class="abtn abtn-xs abtn-danger" data-admin-action="work-del" data-idx="' + i + '">삭제</button>' +
          '</div>' +
        '</div>' +
        '<div class="ed-grid-2">' +
          '<label class="ed-field"><span>분류 라벨 (KICKER)</span><input class="ed-input ed-mono" data-bind="works.' + i + '.kicker" value="' + esc(w.kicker) + '"></label>' +
          '<label class="ed-field"><span>레이아웃</span><select class="ed-input" data-bind="works.' + i + '.layout">' +
            '<option value="feature"' + (w.layout === 'feature' ? ' selected' : '') + '>영상 그리드 · 헤드 + 2열 영상</option>' +
            '<option value="split"' + (w.layout === 'split' ? ' selected' : '') + '>텍스트 + 영상 1개 분할</option>' +
            '<option value="tools"' + (w.layout === 'tools' ? ' selected' : '') + '>도구 카드 그리드 · 웹앱/위젯</option>' +
          '</select></label>' +
        '</div>' +
        '<label class="ed-field"><span>제목</span><input class="ed-input" data-bind="works.' + i + '.title" value="' + esc(w.title) + '"></label>' +
        '<label class="ed-field"><span>설명</span><textarea class="ed-textarea" data-bind="works.' + i + '.body" rows="2">' + esc(w.body) + '</textarea></label>' +
        '<label class="ed-field"><span>역할 · 태그 (쉼표로 구분)</span><input class="ed-input" data-bind="works.' + i + '.tags" data-type="csv" value="' + esc((w.tags || []).join(', ')) + '"></label>' +
        '<div class="ed-sub">' +
          '<div class="ed-sub-head"><span>영상 카드 (' + (w.videos || []).length + ')</span>' +
            '<button type="button" class="abtn abtn-xs abtn-add" data-admin-action="video-add" data-idx="' + i + '">＋ 영상 추가</button></div>' +
          (videos || '<p class="ed-empty">등록된 영상 카드가 없습니다. “＋ 영상 추가”로 유튜브·영상 링크를 넣어 보세요.</p>') +
        '</div>' +
        (showTools ?
        '<div class="ed-sub">' +
          '<div class="ed-sub-head"><span>도구 카드 (' + (w.tools || []).length + ')</span>' +
            '<button type="button" class="abtn abtn-xs abtn-add" data-admin-action="tool-add" data-idx="' + i + '">＋ 도구 추가</button></div>' +
          (tools || '<p class="ed-empty">등록된 도구 카드가 없습니다.</p>') +
          (hasEq ? '<div class="ed-eq-preview"><p class="ed-eq-note">EQ 데모는 아래 체험 위젯으로 그대로 유지됩니다.</p><div class="eq-demo-slot"></div></div>' : '') +
        '</div>' : '') +
      '</article>';
    }

    function videoEditHtml(v, i, total) {
      var catOpts = VIDEO_CATS.filter(function (c) { return c.key !== 'all'; }).map(function (c) {
        return '<option value="' + c.key + '"' + (v.cat === c.key ? ' selected' : '') + '>' + esc(c.label) + '</option>';
      }).join('');
      return '<article class="ed-card" data-vidx="' + i + '">' +
        '<div class="ed-card-head">' +
          '<span class="ed-card-no">VIDEO ' + pad2(i + 1) + '</span>' +
          '<div class="ed-card-tools">' +
            '<button type="button" class="abtn abtn-xs" data-admin-action="vid-up" data-idx="' + i + '"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
            '<button type="button" class="abtn abtn-xs" data-admin-action="vid-down" data-idx="' + i + '"' + (i === total - 1 ? ' disabled' : '') + '>↓</button>' +
            '<button type="button" class="abtn abtn-xs abtn-danger" data-admin-action="vid-del" data-idx="' + i + '">삭제</button>' +
          '</div>' +
        '</div>' +
        '<div class="ed-grid-2">' +
          '<label class="ed-field"><span>분류 (필터)</span><select class="ed-input" data-bind="videos.' + i + '.cat">' + catOpts + '</select></label>' +
          '<label class="ed-field"><span>분류 라벨 (KICKER)</span><input class="ed-input ed-mono" data-bind="videos.' + i + '.kicker" value="' + esc(v.kicker) + '"></label>' +
        '</div>' +
        '<div class="ed-grid-2">' +
          '<label class="ed-field"><span>제목</span><input class="ed-input" data-bind="videos.' + i + '.title" value="' + esc(v.title) + '"></label>' +
          '<label class="ed-field"><span>아티스트 · 부제 (선택)</span><input class="ed-input" data-bind="videos.' + i + '.artist" value="' + esc(v.artist) + '"></label>' +
        '</div>' +
        '<label class="ed-field"><span>역할 배지 (쉼표로 구분)</span><input class="ed-input" data-bind="videos.' + i + '.roles" data-type="csv" value="' + esc((v.roles || []).join(', ')) + '"></label>' +
        '<label class="ed-field"><span>설명</span><textarea class="ed-textarea" data-bind="videos.' + i + '.desc" rows="3">' + esc(v.desc) + '</textarea></label>' +
        '<label class="ed-field"><span>실무 스펙 (한 줄에 하나 · 형식: KEY | VALUE)</span><textarea class="ed-textarea ed-mono" data-bind="videos.' + i + '.specs" data-type="kv" rows="4">' + esc(kvText(v.specs)) + '</textarea></label>' +
        '<div class="ed-grid-2">' +
          '<label class="ed-field"><span>썸네일 경로 또는 URL</span><input class="ed-input ed-mono" data-bind="videos.' + i + '.thumb" value="' + esc(v.thumb) + '" placeholder="assets/video/... 또는 https://..."></label>' +
          '<label class="ed-field"><span>영상 링크 URL (비워두면 이미지 카드)</span><input class="ed-input ed-mono" data-bind="videos.' + i + '.url" value="' + esc(v.url) + '" placeholder="https://youtu.be/..."></label>' +
        '</div>' +
        '<label class="ed-field"><span>링크 버튼 문구 (선택)</span><input class="ed-input ed-mono" data-bind="videos.' + i + '.linkLabel" value="' + esc(v.linkLabel) + '" placeholder="YouTube에서 보기"></label>' +
      '</article>';
    }

    function caseEditHtml(c, i, total) {
      return '<article class="ed-card" data-idx="' + i + '">' +
        '<div class="ed-card-head">' +
          '<span class="ed-card-no">CASE ' + pad2(i + 1) + '</span>' +
          '<div class="ed-card-tools">' +
            '<button type="button" class="abtn abtn-xs" data-admin-action="case-up" data-idx="' + i + '"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
            '<button type="button" class="abtn abtn-xs" data-admin-action="case-down" data-idx="' + i + '"' + (i === total - 1 ? ' disabled' : '') + '>↓</button>' +
            '<button type="button" class="abtn abtn-xs abtn-danger" data-admin-action="case-del" data-idx="' + i + '">삭제</button>' +
          '</div>' +
        '</div>' +
        '<label class="ed-field"><span>태그 (제목 위 모노 라벨)</span><input class="ed-input ed-mono" data-bind="cases.' + i + '.tag" value="' + esc(c.tag) + '"></label>' +
        '<label class="ed-field"><span>제목</span><input class="ed-input" data-bind="cases.' + i + '.title" value="' + esc(c.title) + '"></label>' +
        '<label class="ed-field"><span>장비 메타 (한 줄에 하나 · 형식: KEY | VALUE)</span><textarea class="ed-textarea ed-mono" data-bind="cases.' + i + '.meta" data-type="kv" rows="3">' + esc(kvText(c.meta)) + '</textarea></label>' +
        '<label class="ed-field"><span>01 문제 / 환경</span><textarea class="ed-textarea" data-bind="cases.' + i + '.problem" rows="3">' + esc(c.problem) + '</textarea></label>' +
        '<label class="ed-field"><span>02 판단 근거</span><textarea class="ed-textarea" data-bind="cases.' + i + '.judgment" rows="3">' + esc(c.judgment) + '</textarea></label>' +
        '<label class="ed-field"><span>03 실제 조치 (한 줄에 하나 · **굵게** 강조 가능)</span><textarea class="ed-textarea" data-bind="cases.' + i + '.actions" data-type="lines" rows="4">' + esc((c.actions || []).join('\n')) + '</textarea></label>' +
        '<label class="ed-field"><span>03 수치 스펙 (한 줄에 하나 · 형식: KEY | VALUE)</span><textarea class="ed-textarea ed-mono" data-bind="cases.' + i + '.specs" data-type="kv" rows="3">' + esc(kvText(c.specs)) + '</textarea></label>' +
        '<label class="ed-field"><span>04 결과 / 배운 점</span><textarea class="ed-textarea" data-bind="cases.' + i + '.result" rows="2">' + esc(c.result) + '</textarea></label>' +
      '</article>';
    }

    function contactEditHtml(c) {
      return '<div class="contact-slot is-edit"><span class="contact-key">EMAIL</span>' +
        '<input class="ed-input" data-bind="contact.email" type="email" value="' + esc(c.email || '') + '" placeholder="비워두면 ‘연락처 추가 예정’" aria-label="이메일"></div>' +
        '<div class="contact-slot is-edit"><span class="contact-key">INSTAGRAM</span>' +
        '<input class="ed-input" data-bind="contact.instagram" type="text" value="' + esc(c.instagram || '') + '" placeholder="비워두면 ‘연락처 추가 예정’" aria-label="인스타그램"></div>' +
        '<div class="contact-slot is-edit"><span class="contact-key">NAME</span>' +
        '<input class="ed-input" data-bind="contact.name" type="text" value="' + esc(c.name || '') + '" placeholder="선택 · 이름/닉네임 (비워두면 숨김)" aria-label="이름 또는 닉네임"></div>';
    }

    function renderEdit(d) {
      var title = document.getElementById('hero-title');
      if (title) {
        title.innerHTML = (d.hero.headline || []).map(function (line, i) {
          return '<label class="ed-h1-row"><span class="ed-tag">' + (i + 1) + '</span>' +
            '<input class="ed-input ed-h1-input" data-bind="hero.headline.' + i + '" value="' + esc(line) + '" aria-label="헤드라인 ' + (i + 1) + '번째 줄" placeholder="헤드라인 텍스트"></label>';
        }).join('');
      }
      var lead = document.getElementById('heroLead');
      if (lead) {
        lead.innerHTML = '<label class="ed-field"><span>소개 문구</span><textarea class="ed-textarea" data-bind="hero.lead" rows="3">' + esc(d.hero.lead) + '</textarea></label>';
      }
      var readout = document.getElementById('readoutRows');
      if (readout) {
        readout.innerHTML = (d.hero.readout || []).map(function (r, i) {
          return '<div class="ed-readout-row">' +
            '<input class="ed-input ed-mono" data-bind="hero.readout.' + i + '.k" value="' + esc(r.k) + '" aria-label="라벨 ' + (i + 1) + '" placeholder="LABEL">' +
            '<input class="ed-input ed-mono" data-bind="hero.readout.' + i + '.v" value="' + esc(r.v) + '" aria-label="값 ' + (i + 1) + '" placeholder="VALUE">' +
            '<label class="ed-check"><input type="checkbox" data-bind="hero.readout.' + i + '.hot" data-type="bool"' + (r.hot ? ' checked' : '') + '><span>강조</span></label>' +
          '</div>';
        }).join('');
      }
      var ov = document.getElementById('overviewGrid');
      if (ov) {
        ov.innerHTML = (d.hero.overview || []).map(function (it, i) {
          return '<div class="ed-ov">' +
            '<label class="ed-field"><span>OVERVIEW ' + (i + 1) + ' · 인덱스</span><input class="ed-input ed-mono" data-bind="hero.overview.' + i + '.index" value="' + esc(it.index) + '"></label>' +
            '<label class="ed-field"><span>제목</span><input class="ed-input" data-bind="hero.overview.' + i + '.title" value="' + esc(it.title) + '"></label>' +
            '<label class="ed-field"><span>설명</span><textarea class="ed-textarea" data-bind="hero.overview.' + i + '.text" rows="3">' + esc(it.text) + '</textarea></label>' +
          '</div>';
        }).join('');
      }

      var works = document.getElementById('worksList');
      if (works) {
        captureEqDemo();
        var wh = '<div class="ed-section-head"><p>WORKS · 프로젝트 편집</p>' +
          '<button type="button" class="abtn abtn-add" data-admin-action="work-add">＋ 새 프로젝트 추가</button></div>';
        wh += (d.works || []).map(function (w, i) { return workEditHtml(w, i, d.works.length); }).join('');
        works.innerHTML = wh;
        attachEqDemo(works);
      }

      var vlist = document.getElementById('videosList');
      if (vlist) {
        var vbar = document.getElementById('videoFilters');
        if (vbar) { vbar.hidden = true; vbar.innerHTML = ''; }
        var vh = '<div class="ed-section-head"><p>VIDEO PRODUCTION · 영상 작업물 편집</p>' +
          '<button type="button" class="abtn abtn-add" data-admin-action="vid-add">＋ 영상 작업 추가</button></div>';
        vh += (d.videos || []).map(function (v, i) { return videoEditHtml(v, i, d.videos.length); }).join('');
        vlist.innerHTML = vh;
      }

      var cases = document.getElementById('casesList');
      if (cases) {
        var ch = '<div class="ed-section-head"><p>CASE STUDIES · 케이스 편집</p>' +
          '<button type="button" class="abtn abtn-add" data-admin-action="case-add">＋ 케이스 추가</button></div>';
        ch += (d.cases || []).map(function (c, i) { return caseEditHtml(c, i, d.cases.length); }).join('');
        cases.innerHTML = ch;
      }
      var casesDesc = document.getElementById('casesDesc');
      if (casesDesc) {
        casesDesc.textContent = '실제 현장에서 마주친 문제를 어떤 장비로, 왜 그렇게 판단해 풀었는지 정리한 실전 트러블슈팅 ' + (d.cases || []).length + '건.';
      }

      var cg = document.getElementById('contactGrid');
      if (cg) cg.innerHTML = contactEditHtml(d.contact || {});

      syncAbInputs(d);
    }

    function syncAbInputs(d) {
      var a = document.getElementById('abUrlA');
      var b = document.getElementById('abUrlB');
      if (a) a.value = (d.ab && d.ab.before) || '';
      if (b) b.value = (d.ab && d.ab.after) || '';
    }

    /* ---------- admin state ---------- */
    var baseData = null;
    var savedData = null;
    var working = null;
    var editing = false;
    var hasLocalSaved = false;
    var printActive = false;

    function loadLocal() {
      try {
        var raw = localStorage.getItem(STORE_KEY);
        if (!raw) return null;
        var o = JSON.parse(raw);
        return isValidData(o) ? normalize(o) : null;
      } catch (err) { return null; }
    }
    function persist(d) {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); return true; } catch (err) { return false; }
    }
    function clearLocal() {
      try { localStorage.removeItem(STORE_KEY); } catch (err) {}
    }
    function isDirty() { return JSON.stringify(working) !== JSON.stringify(savedData); }

    function updateStateText() {
      var el = document.getElementById('adminState');
      if (!el) return;
      el.classList.remove('is-dirty', 'is-saved');
      if (!editing) return;
      if (isDirty()) { el.textContent = '● 저장되지 않은 변경'; el.classList.add('is-dirty'); }
      else if (hasLocalSaved) { el.textContent = '✓ 이 브라우저에 저장됨'; el.classList.add('is-saved'); }
      else { el.textContent = '✓ 발행본과 동일'; el.classList.add('is-saved'); }
    }

    function applyAB(d) {
      if (!window.PortfolioAB || typeof window.PortfolioAB.setTracks !== 'function') return;
      var before = safeUrl((d.ab && d.ab.before) || '');
      var after = safeUrl((d.ab && d.ab.after) || '');
      if (before || after) { window.PortfolioAB.setTracks(before, after); return; }
      var cfg = (window.AB_TRACKS && typeof window.AB_TRACKS === 'object') ? window.AB_TRACKS : {};
      var cb = safeUrl(cfg.before || ''), ca = safeUrl(cfg.after || '');
      window.PortfolioAB.setTracks(cb, ca);
    }

    /* ---------- toast + dialog ---------- */
    var toastTimer = 0;
    function toast(msg) {
      var t = document.getElementById('adminToast');
      if (!t) return;
      t.textContent = msg;
      t.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
    }

    function askDialog(opts) {
      return new Promise(function (resolve) {
        var modal = document.getElementById('adminDialog');
        var titleEl = document.getElementById('adminDialogTitle');
        var textEl = document.getElementById('adminDialogText');
        var actionsEl = document.getElementById('adminDialogActions');
        if (!modal || !titleEl || !textEl || !actionsEl) { resolve(null); return; }
        titleEl.textContent = opts.title || '';
        textEl.textContent = opts.text || '';
        actionsEl.innerHTML = '';
        var btns = [];
        (opts.actions || []).forEach(function (a) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'abtn' + (a.primary ? ' abtn-primary' : '') + (a.danger ? ' abtn-danger' : '');
          b.textContent = a.label;
          b.dataset.dialogVal = a.value == null ? '' : String(a.value);
          actionsEl.appendChild(b);
          btns.push(b);
        });
        function close(v) {
          modal.hidden = true;
          modal.removeEventListener('click', onBackdrop);
          document.removeEventListener('keydown', onKey);
          actionsEl.onclick = null;
          resolve(v);
        }
        function onBackdrop(e) { if (e.target === modal) close(null); }
        function onKey(e) {
          if (e.key === 'Escape') { e.preventDefault(); close(null); }
        }
        modal.addEventListener('click', onBackdrop);
        document.addEventListener('keydown', onKey);
        actionsEl.onclick = function (e) {
          var b = e.target.closest ? e.target.closest('button[data-dialog-val]') : null;
          if (!b) return;
          var v = b.dataset.dialogVal;
          close(v === '' ? null : v);
        };
        modal.hidden = false;
        var fi = typeof opts.focusIndex === 'number' ? opts.focusIndex : 0;
        if (btns[fi]) btns[fi].focus();
      });
    }

    /* ---------- enter / exit / save / restore ---------- */
    function enterEdit() {
      editing = true;
      working = clone(savedData);
      document.body.classList.add('is-editing');
      var bar = document.getElementById('adminBar');
      if (bar) bar.hidden = false;
      renderEdit(working);
      updateStateText();
      window.scrollTo({ top: 0, behavior: 'instant' });
      toast('편집 모드가 열렸습니다. 화면의 입력 칸을 직접 고치고 “저장”을 누르세요.');
    }

    function exitEdit(discard) {
      editing = false;
      document.body.classList.remove('is-editing');
      var bar = document.getElementById('adminBar');
      if (bar) bar.hidden = true;
      if (discard) working = clone(savedData);
      renderView(working);
      applyAB(working);
      updateStateText();
    }

    function saveNow() {
      working = normalize(working);
      savedData = clone(working);
      hasLocalSaved = persist(savedData);
      applyAB(savedData);
      updateStateText();
      toast(hasLocalSaved
        ? '저장됨 · 이 브라우저에 바로 적용되었습니다. 다른 기기에는 data.json을 내보내 저장소에 덮어쓰면 반영됩니다.'
        : '이 브라우저 저장소에 저장하지 못했습니다(시크릿 모드 등). data.json 내보내기를 사용하세요.');
    }

    function requestExit() {
      if (!isDirty()) { exitEdit(false); return; }
      askDialog({
        title: '저장하지 않은 변경이 있습니다',
        text: '저장하지 않고 편집을 종료하면 방금 수정한 내용이 사라집니다.',
        actions: [
          { label: '취소', value: null },
          { label: '저장 안 하고 종료', value: 'discard', danger: true },
          { label: '저장 후 종료', value: 'save', primary: true }
        ],
        focusIndex: 0
      }).then(function (v) {
        if (v === 'save') { saveNow(); exitEdit(false); }
        else if (v === 'discard') { exitEdit(true); }
      });
    }

    function requestRestore() {
      askDialog({
        title: '기본값으로 복원',
        text: '이 브라우저에 저장된 편집 내용을 지우고 발행본(data.json) 상태로 되돌립니다. 내보낸 data.json 파일은 그대로 남습니다.',
        actions: [
          { label: '취소', value: null },
          { label: '기본값으로 복원', value: 'yes', danger: true }
        ],
        focusIndex: 0
      }).then(function (v) {
        if (v !== 'yes') return;
        clearLocal();
        hasLocalSaved = false;
        savedData = clone(baseData);
        working = clone(baseData);
        if (editing) renderEdit(working); else renderView(working);
        applyAB(working);
        updateStateText();
        toast('기본값으로 복원되었습니다.');
      });
    }

    /* ---------- export / import / copy ---------- */
    function exportJson() {
      var text = JSON.stringify(working, null, 2) + '\n';
      var blob = new Blob([text], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'data.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast('data.json 내보내기 완료 · 저장소 루트의 data.json에 덮어쓰면 다른 기기 방문자에게도 반영됩니다.');
    }

    function legacyCopy(text) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (err) { return false; }
    }

    function copyJson() {
      var text = JSON.stringify(working, null, 2);
      var done = function () { toast('수정 내용 JSON이 복사되었습니다.'); };
      var fail = function () { toast('복사에 실패했습니다. data.json 내보내기를 사용하세요.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text) ? done() : fail(); });
      } else {
        legacyCopy(text) ? done() : fail();
      }
    }

    function confirmDelete(title, name, cb) {
      askDialog({
        title: title,
        text: '“' + String(name || '').slice(0, 60) + '” 항목을 삭제할까요? 저장 전까지는 페이지를 새로고침하면 되돌릴 수 있습니다.',
        actions: [
          { label: '취소', value: null },
          { label: '삭제', value: 'del', danger: true }
        ],
        focusIndex: 0
      }).then(function (v) { if (v === 'del') cb(); });
    }

    /* ---------- field input handling (delegated) ---------- */
    function applyFieldInput(el) {
      var type = el.dataset.type || 'text';
      var val;
      if (type === 'lines') val = splitLines(el.value);
      else if (type === 'csv') val = splitCsv(el.value);
      else if (type === 'kv') val = parseKv(el.value);
      else val = el.value;
      setPath(working, el.dataset.bind, val);
      if (type === 'videoUrl' && el.dataset.idx !== undefined && el.dataset.jdx !== undefined) {
        var card = el.closest ? el.closest('.ed-subcard') : null;
        var w = working.works[Number(el.dataset.idx)];
        var v = w && w.videos && w.videos[Number(el.dataset.jdx)];
        var thumbInput = card ? card.querySelector('input[data-bind$=".thumb"]') : null;
        if (v && thumbInput) {
          var cur = String(v.thumb || '').trim();
          var isAuto = /^https:\/\/i\.ytimg\.com\/vi\//.test(cur);
          if (!cur || isAuto) {
            var auto = ytThumb(el.value);
            if (auto) { v.thumb = auto; thumbInput.value = auto; }
          }
        }
      }
      updateStateText();
    }

    function applyCheckbox(el) {
      var type = el.dataset.type;
      if (type === 'eqdemo') {
        var idx = Number(el.dataset.idx), jdx = Number(el.dataset.jdx);
        var tools = working.works[idx].tools;
        tools.forEach(function (t, k) { t.eqDemo = el.checked ? (k === jdx) : (k === jdx ? false : t.eqDemo); });
        renderEdit(working);
      } else {
        setPath(working, el.dataset.bind, !!el.checked);
      }
      updateStateText();
    }

    document.addEventListener('input', function (e) {
      if (!editing) return;
      var el = e.target;
      if (!el || !el.dataset || !el.dataset.bind) return;
      if (el.type === 'checkbox' || el.tagName === 'SELECT') return;
      applyFieldInput(el);
    });

    document.addEventListener('change', function (e) {
      if (!editing) return;
      var el = e.target;
      if (!el || !el.dataset || !el.dataset.bind) return;
      if (el.type === 'checkbox') {
        applyCheckbox(el);
      } else if (el.tagName === 'SELECT') {
        setPath(working, el.dataset.bind, el.value);
        renderEdit(working);
        updateStateText();
      }
    });

    /* ---------- admin bar actions (delegated) ---------- */
    function swap(arr, i, j) {
      if (j < 0 || j >= arr.length) return;
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    function focusLast(sel, bindSuffix) {
      var cards = document.querySelectorAll(sel);
      var last = cards[cards.length - 1];
      if (!last) return;
      var inp = last.querySelector('input[data-bind$="' + bindSuffix + '"]');
      if (inp) { inp.scrollIntoView({ block: 'center' }); inp.focus(); }
    }

    document.addEventListener('click', function (e) {
      if (!editing) return;
      var btn = e.target.closest ? e.target.closest('[data-admin-action]') : null;
      if (!btn) return;
      var act = btn.dataset.adminAction;
      var idx = Number(btn.dataset.idx);
      var jdx = Number(btn.dataset.jdx);
      if (act === 'save') { saveNow(); }
      else if (act === 'exit') { requestExit(); }
      else if (act === 'restore') { requestRestore(); }
      else if (act === 'export') { exportJson(); }
      else if (act === 'import') { var f = document.getElementById('adminImportFile'); if (f) { f.value = ''; f.click(); } }
      else if (act === 'copy') { copyJson(); }
      else if (act === 'print') { window.print(); }
      else if (act === 'work-add') {
        working.works.push({ layout: 'feature', kicker: 'NEW PROJECT · 2026', title: '새 프로젝트', body: '', tags: [], videos: [], tools: [] });
        renderEdit(working); updateStateText(); focusLast('#worksList .ed-card', '.title');
      }
      else if (act === 'work-del') {
        confirmDelete('프로젝트 삭제', working.works[idx] && working.works[idx].title, function () {
          working.works.splice(idx, 1); renderEdit(working); updateStateText();
        });
      }
      else if (act === 'work-up') { swap(working.works, idx, idx - 1); renderEdit(working); updateStateText(); }
      else if (act === 'work-down') { swap(working.works, idx, idx + 1); renderEdit(working); updateStateText(); }
      else if (act === 'video-add') {
        working.works[idx].videos.push({ title: '새 영상', artist: '', sub: '', url: '', thumb: '' });
        renderEdit(working); updateStateText();
        var cardsV = document.querySelectorAll('#worksList .ed-card')[idx];
        var lastV = cardsV ? cardsV.querySelectorAll('.ed-subcard') : [];
        var lv = lastV[lastV.length - 1];
        if (lv) { var u = lv.querySelector('input[data-type="videoUrl"]'); if (u) { u.scrollIntoView({ block: 'center' }); u.focus(); } }
      }
      else if (act === 'video-del') {
        working.works[idx].videos.splice(jdx, 1); renderEdit(working); updateStateText();
      }
      else if (act === 'tool-add') {
        working.works[idx].tools.push({ label: 'WEB APP · 2026', title: '새 도구', desc: '', list: [], url: '', eqDemo: false });
        renderEdit(working); updateStateText();
      }
      else if (act === 'tool-del') {
        working.works[idx].tools.splice(jdx, 1); renderEdit(working); updateStateText();
      }
      else if (act === 'case-add') {
        working.cases.push({ tag: 'NEW CASE — CATEGORY', title: '새 케이스 스터디', meta: [], problem: '', judgment: '', actions: [], specs: [], result: '' });
        renderEdit(working); updateStateText(); focusLast('#casesList .ed-card', '.title');
      }
      else if (act === 'case-del') {
        confirmDelete('케이스 삭제', working.cases[idx] && working.cases[idx].title, function () {
          working.cases.splice(idx, 1); renderEdit(working); updateStateText();
        });
      }
      else if (act === 'case-up') { swap(working.cases, idx, idx - 1); renderEdit(working); updateStateText(); }
      else if (act === 'case-down') { swap(working.cases, idx, idx + 1); renderEdit(working); updateStateText(); }
      else if (act === 'vid-add') {
        working.videos.push({ cat: 'band', kicker: 'VIDEO WORK · 2026', title: '새 영상 작업물', artist: '', roles: [], desc: '', specs: [], thumb: '', url: '', linkLabel: '' });
        renderEdit(working); updateStateText(); focusLast('#videosList .ed-card', '.title');
      }
      else if (act === 'vid-del') {
        confirmDelete('영상 작업물 삭제', working.videos[idx] && working.videos[idx].title, function () {
          working.videos.splice(idx, 1); renderEdit(working); updateStateText();
        });
      }
      else if (act === 'vid-up') { swap(working.videos, idx, idx - 1); renderEdit(working); updateStateText(); }
      else if (act === 'vid-down') { swap(working.videos, idx, idx + 1); renderEdit(working); updateStateText(); }
    });

    /* ---------- video works filter (view mode) ---------- */
    document.addEventListener('click', function (e) {
      if (editing) return;
      var btn = e.target.closest ? e.target.closest('[data-vfilter]') : null;
      if (!btn) return;
      var key = btn.getAttribute('data-vfilter');
      if (!key || key === activeVFilter) return;
      activeVFilter = key;
      renderVideoView(working || savedData || baseData || DEFAULT_DATA);
    });

    /* ---------- import file ---------- */
    var importInput = document.getElementById('adminImportFile');
    if (importInput) {
      importInput.addEventListener('change', function () {
        var f = importInput.files && importInput.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var o = JSON.parse(String(reader.result));
            if (!isValidData(o)) throw new Error('shape');
            working = normalize(o);
            savedData = clone(working);
            hasLocalSaved = persist(savedData);
            if (editing) renderEdit(working); else renderView(working);
            applyAB(working);
            updateStateText();
            toast('data.json을 가져와 저장했습니다.');
          } catch (err) {
            toast('불러오지 못했습니다. 이 사이트에서 내보낸 data.json 파일인지 확인하세요.');
          }
        };
        reader.readAsText(f);
      });
    }

    /* ---------- PIN gate ---------- */
    var gate = document.getElementById('adminGate');
    var gateForm = document.getElementById('adminGateForm');
    var pinInput = document.getElementById('adminPin');
    var gateErr = document.getElementById('adminGateError');
    var entryBtn = document.getElementById('adminEntry');

    function openGate() {
      if (!gate || editing) return;
      gate.hidden = false;
      if (pinInput) { pinInput.value = ''; setTimeout(function () { pinInput.focus(); }, 20); }
      if (gateErr) gateErr.textContent = '';
    }
    function closeGate() {
      if (gate) gate.hidden = true;
      if (pinInput) pinInput.value = '';
      if (gateErr) gateErr.textContent = '';
    }
    if (entryBtn) entryBtn.addEventListener('click', openGate);
    if (gateForm) {
      gateForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = pinInput ? pinInput.value.trim() : '';
        if (!v) {
          if (gateErr) gateErr.textContent = 'PIN을 입력하세요.';
          if (pinInput) pinInput.focus();
          return;
        }
        if (sha256Hex(PIN_SALT + v) === PIN_HASH) {
          closeGate();
          enterEdit();
        } else {
          if (gateErr) gateErr.textContent = 'PIN이 올바르지 않습니다. 다시 확인해 주세요.';
          if (pinInput) { pinInput.value = ''; pinInput.focus(); }
          var card = gate ? gate.querySelector('.admin-modal-card') : null;
          if (card) { card.classList.remove('is-shake'); void card.offsetWidth; card.classList.add('is-shake'); }
        }
      });
    }
    if (gate) {
      gate.addEventListener('click', function (e) {
        if (e.target === gate) closeGate();
        var c = e.target.closest ? e.target.closest('[data-gate="cancel"]') : null;
        if (c) closeGate();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && gate && !gate.hidden) { e.preventDefault(); closeGate(); }
    });

    /* ---------- print view swap ---------- */
    function enterPrintView() {
      if (printActive) return;
      printActive = true;
      if (editing) renderView(working);
    }
    function leavePrintView() {
      if (!printActive) return;
      printActive = false;
      if (editing) renderEdit(working);
    }
    window.addEventListener('beforeprint', enterPrintView);
    window.addEventListener('afterprint', leavePrintView);
    if (window.matchMedia) {
      var mq = window.matchMedia('print');
      var onMq = function (e) { if (e.matches) enterPrintView(); else leavePrintView(); };
      if (mq.addEventListener) mq.addEventListener('change', onMq);
      else if (mq.addListener) mq.addListener(onMq);
    }

    /* ---------- boot ---------- */
    function start(published) {
      baseData = normalize(published);
      var local = loadLocal();
      hasLocalSaved = !!local;
      savedData = clone(local || baseData);
      working = clone(savedData);
      renderView(savedData);
      applyAB(savedData);
    }

    (function boot() {
      var done = false;
      function fallback() {
        if (done) return;
        done = true;
        start(DEFAULT_DATA);
      }
      if (window.fetch) {
        fetch('data.json', { cache: 'no-store' })
          .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
          .then(function (j) { if (done) return; done = true; start(isValidData(j) ? j : DEFAULT_DATA); })
          .catch(fallback);
        setTimeout(fallback, 4000);
      } else {
        fallback();
      }
    })();
  })();

})();
