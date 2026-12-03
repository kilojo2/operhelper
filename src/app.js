/**
 * Оркестратор приложения: вкладки, настройки, музыка, тип-меню, буфер обмена.
 */
(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  window.AppState = { config: {}, data: { invitesRaw: '', tipMenu: [] } };

  /* ---------- Тост и копирование в буфер ---------- */
  let toastTimer = null;
  function showToast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 1600);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied ✓');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Copied ✓');
    }
  }
  window.copyText = copyText;

  function escHtml(s) {
    const d = document.createElement('div');
    d.textContent = String(s == null ? '' : s);
    return d.innerHTML;
  }

  /* ---------- Вкладки ---------- */
  window.switchTab = function switchTab(name) {
    $$('.tab').forEach((b) => {
      const active = b.dataset.tab === name;
      b.classList.toggle('active', active);
      if (active) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    $$('.tab-page').forEach(p => p.classList.toggle('hidden', p.id !== 'tab-' + name));
    if (name === 'experience' && window.ExperienceTab) ExperienceTab.load();
    if (name === 'manuals' && window.Manuals) window.Manuals.onShow();
    if (name === 'help' && window.Troubleshoot) window.Troubleshoot.onShow();
  };

  function initTabs() {
    $$('.tab').forEach(btn =>
      btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
  }

  function initExperience() {
    const btn = $('#clearExperienceBtn');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      if (!confirm('Delete the entire experience base and statistics? This cannot be undone.')) return;
      btn.disabled = true;
      const status = $('#clearExperienceStatus');
      try {
        const res = await window.api.expClear();
        if (!res || !res.ok) throw new Error((res && res.error) || 'Clearing error');
        status.textContent = `Dialogs deleted: ${res.deleted || 0}. Local working chats were kept.`;
        await ExperienceTab.load();
      } catch (e) {
        status.textContent = '❌ ' + e.message;
      } finally {
        btn.disabled = false;
      }
    });
  }

  /* ---------- Поверх всех окон (только десктоп) ---------- */
  function initOnTop() {
    const el = $('#onTop');
    if (!el) return; // в веб-версии элемент скрыт/отсутствует
    el.addEventListener('change', (e) => {
      window.api.setOnTop(e.target.checked);
      showToast(e.target.checked ? '📌 Always on top' : 'Normal window mode');
    });
  }

  /* ---------- Вкладка «Опыт» (аналитика) ---------- */
  const ExperienceTab = {
    async load() {
      const box = $('#expKpis');
      try {
        const res = await window.api.expStats();
        if (!res.ok) throw new Error(res.error || 'Loading error');
        ExperienceTab.render(res.stats || {});
      } catch (e) {
        box.innerHTML = '<div class="pane-note">❌ ' + escHtml(e.message) + '</div>';
      }
    },

    render(s) {
      const won = (s.byStatus && ((s.byStatus.won_private || 0) + (s.byStatus.won_tip || 0))) || 0;
      const kpis = [
        ['Total dialogs', s.total || 0],
        ['Conversion', (s.conversion || 0) + '%'],
        ['Wins', won],
        ['Avg. dialog length', s.avgMsgs || 0],
        ['Income (estimate)', s.revenue || 0]
      ];
      $('#expKpis').innerHTML = kpis.map(([l, v]) =>
        `<div class="kpi"><div class="kpi-v">${escHtml(v)}</div><div class="kpi-l">${escHtml(l)}</div></div>`).join('');

      const rows = s.byStrategy || [];
      const st = $('#expStrategyTable');
      if (!s.total) {
        st.innerHTML = '<div class="pane-note">No data yet — save chats to experience and mark their outcomes</div>';
      } else {
        st.innerHTML =
          '<div class="str-row str-head"><span>Strategy</span><span>Dialogs</span><span>Wins</span><span>Conversion</span></div>' +
          rows.map((r) => {
            const conv = r.total ? Math.round(r.won / r.total * 100) : 0;
            return `<div class="str-row"><span>${escHtml(r.strategy)}</span><span>${r.total}</span><span>${r.won}</span><span class="${conv >= 50 ? 'good' : 'mid'}">${conv}%</span></div>`;
          }).join('');
      }

      const topics = s.topTopics || [];
      $('#expTopics').innerHTML = (s.total && topics.length)
        ? topics.map((t) => `<span class="topic-chip">${escHtml(t.topic)} <b>×${t.count}</b></span>`).join('')
        : '<span class="hint">Will appear after you save successful chats</span>';

      const weeks = s.weeks || [];
      const maxT = Math.max(1, ...weeks.map((w) => w.total));
      $('#expWeeks').innerHTML = s.total
        ? weeks.map((w) => {
            const hT = Math.round(w.total / maxT * 100);
            const hW = w.total ? Math.round(w.won / maxT * 100) : 0;
            return `<div class="week-col"><div class="week-bars">` +
              `<div class="bar-total" style="height:${hT}%"></div>` +
              `<div class="bar-won" style="height:${hW}%"></div></div>` +
              `<div class="week-l">${w.total} / ${w.won}</div>` +
              `<div class="week-d">${escHtml(String(w.label || '').slice(5))}</div></div>`;
          }).join('')
        : '';
    }
  };
  window.ExperienceTab = ExperienceTab;

  /* ---------- Настройки ---------- */
  function fillSettings(cfg) {
    // F-01: сервер никогда не возвращает сам ключ — поле всегда пустое,
    // плейсхолдер подсказывает, сохранён ли ключ ранее
    const keyInput = $('#apiKeyInput');
    keyInput.value = '';
    keyInput.placeholder = cfg.hasKey ? '•••• (key saved)' : 'sk-...';
    $('#modelSel').value = cfg.model || 'deepseek-chat';
    const t = typeof cfg.temperature === 'number' ? cfg.temperature : 1.3;
    $('#tempRange').value = t;
    $('#tempVal').textContent = t;
    const p = cfg.profile || {};
    $('#pfName').value = p.name || '';
    $('#pfAge').value = p.age || '';
    $('#pfLanguage').value = p.language || 'English';
    $('#pfLook').value = p.look || '';
    $('#pfPersona').value = p.persona || '';
    $('#pfVoice').value = p.voice || '';
    $('#pfExamples').value = p.examples || '';
    $('#pfOffers').value = p.offers || '';
    $('#pfAllowed').value = p.allowed || '';
    $('#pfForbidden').value = p.forbidden || '';
  }

  function collectSettings() {
    const ageText = $('#pfAge').value.trim();
    const age = Number(ageText);
    if (ageText && (!Number.isInteger(age) || age < 18 || age > 99)) {
      throw new Error('Model age must be a whole number from 18 to 99');
    }
    return {
      apiKey: $('#apiKeyInput').value.trim(),
      model: $('#modelSel').value,
      temperature: parseFloat($('#tempRange').value),
      profile: {
        name: $('#pfName').value.trim(),
        age: ageText,
        language: $('#pfLanguage').value.trim() || 'English',
        look: $('#pfLook').value.trim(),
        persona: $('#pfPersona').value.trim(),
        voice: $('#pfVoice').value.trim(),
        examples: $('#pfExamples').value.trim(),
        offers: $('#pfOffers').value.trim(),
        allowed: $('#pfAllowed').value.trim(),
        forbidden: $('#pfForbidden').value.trim()
      }
    };
  }

  function initSettings() {
    fillSettings(AppState.config);

    $('#tempRange').addEventListener('input',
      (e) => { $('#tempVal').textContent = e.target.value; });

    $('#toggleKeyBtn').addEventListener('click', () => {
      const inp = $('#apiKeyInput');
      inp.type = inp.type === 'password' ? 'text' : 'password';
      $('#toggleKeyBtn').textContent = inp.type === 'password' ? '👁 Show' : '🙈 Hide';
    });

    $('#testKeyBtn').addEventListener('click', async () => {
      const st = $('#testKeyStatus');
      const typedKey = $('#apiKeyInput').value.trim();
      st.className = ''; st.textContent = typedKey ? '⏳ Checking...' : '⏳ Checking the saved key...';
      try {
        const res = await window.api.testKey({
          apiKey: typedKey, // пусто = проверить ключ, хранящийся на сервере / в main-процессе (F-01)
          model: $('#modelSel').value
        });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Check failed');
        AppState.config.hasKey = true;
        $('#apiKeyInput').placeholder = '•••• (key saved)';
        st.className = 'ok'; st.textContent = '✅ Key works (' + res.ms + ' ms)';
      } catch (e) {
        st.className = 'err'; st.textContent = '❌ ' + e.message;
      }
    });

    $('#saveSettingsBtn').addEventListener('click', async () => {
      const typedKey = $('#apiKeyInput').value.trim();
      const s = $('#saveStatus');
      try {
        const next = Object.assign({}, AppState.config, collectSettings());
        const res = await window.api.saveConfig(next);
        if (res && res.ok === false) throw new Error(res.error || 'Saving error');
        delete next.apiKey;
        if (typedKey) next.hasKey = true;
        AppState.config = next;
        $('#apiKeyInput').value = '';
        if (next.hasKey) $('#apiKeyInput').placeholder = '•••• (key saved)';
        s.className = 'ok';
        s.textContent = '✅ Settings saved';
      } catch (e) {
        s.className = 'err';
        s.textContent = '❌ ' + e.message;
      }
      setTimeout(() => { s.textContent = ''; }, 2500);
    });
  }

  /* ---------- Музыка ---------- */
  function loadMusic() {
    return window.MusicPresets.load(localStorage);
  }
  function saveMusic(arr) { window.MusicPresets.save(localStorage, arr); }
  function loadMusicVolumes() { return window.MusicPresets.loadVolumes(localStorage); }
  function saveMusicVolumes(arr) { window.MusicPresets.saveVolumes(localStorage, arr); }

  let youtubeApiPromise = null;
  let musicPlayerSequence = 0;
  function loadYouTubePlayerApi() {
    if (window.YT && typeof window.YT.Player === 'function') return Promise.resolve(window.YT);
    if (youtubeApiPromise) return youtubeApiPromise;

    youtubeApiPromise = new Promise((resolve, reject) => {
      const previousReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof previousReady === 'function') previousReady();
        if (window.YT && typeof window.YT.Player === 'function') resolve(window.YT);
        else reject(new Error('YouTube IFrame API is not initialized'));
      };

      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.addEventListener('error', () => {
        youtubeApiPromise = null;
        reject(new Error('Could not load YouTube player controls'));
      }, { once: true });
      document.head.appendChild(script);
    });
    return youtubeApiPromise;
  }

  function ytId(url) {
    try {
      const raw = String(url || '').trim();
      const parsed = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
      const host = parsed.hostname.toLowerCase();
      let id = '';
      if (host === 'youtu.be') id = parsed.pathname.split('/').filter(Boolean)[0] || '';
      else if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
        if (parsed.pathname === '/watch') id = parsed.searchParams.get('v') || '';
        else id = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})(?:\/|$)/)?.[1] || '';
      }
      return /^[\w-]{11}$/.test(id) ? id : '';
    } catch { return ''; }
  }

  function initMusic() {
    const grid = $('#musicGrid');
    grid.innerHTML = '';
    const list = loadMusic();
    const volumes = loadMusicVolumes();

    list.forEach((url, i) => {
      const card = document.createElement('div');
      card.className = 'music-card';
      card.innerHTML =
        '<div class="music-top">' +
        '<div class="music-num">' + (i + 1) + '</div>' +
        '<input class="m-url" placeholder="https://www.youtube.com/watch?v=..." spellcheck="false"></div>' +
        '<div class="music-btns">' +
        '<button class="btn small ghost m-open">🌐 Open in browser</button>' +
        '<button class="btn small ghost m-play">▶ Mini player</button></div>';

      const input = card.querySelector('.m-url');
      input.value = url || '';
      input.addEventListener('input', () => { list[i] = input.value.trim(); saveMusic(list); });

      card.querySelector('.m-open').addEventListener('click', () => {
        const u = input.value.trim();
        if (!ytId(u)) { showToast('⚠️ Paste a valid YouTube link'); return; }
        window.api.openExternal(u.startsWith('http') ? u : 'https://' + u);
      });

      const playBtn = card.querySelector('.m-play');
      playBtn.addEventListener('click', () => {
        const exist = card.querySelector('.music-player-shell');
        if (exist) {
          if (exist.youtubePlayer && typeof exist.youtubePlayer.destroy === 'function') {
            exist.youtubePlayer.destroy();
          }
          exist.remove();
          playBtn.textContent = '▶ Mini player';
          return;
        }
        const id = ytId(input.value.trim());
        if (!id) { showToast('⚠️ Invalid YouTube link'); return; }

        const shell = document.createElement('div');
        shell.className = 'music-player-shell';
        const fr = document.createElement('iframe');
        fr.className = 'music-frame';
        fr.id = `music-player-${i + 1}-${++musicPlayerSequence}`;
        fr.title = 'YouTube mini player ' + (i + 1);
        const embedUrl = new URL('https://www.youtube-nocookie.com/embed/' + id);
        embedUrl.searchParams.set('autoplay', '1');
        embedUrl.searchParams.set('loop', '1');
        embedUrl.searchParams.set('playlist', id);
        embedUrl.searchParams.set('enablejsapi', '1');
        embedUrl.searchParams.set('playsinline', '1');
        if (/^https?:$/.test(window.location.protocol)) {
          embedUrl.searchParams.set('origin', window.location.origin);
        }
        fr.src = embedUrl.toString();
        fr.allow = 'autoplay; encrypted-media; picture-in-picture';
        fr.allowFullscreen = true;

        const volume = document.createElement('label');
        volume.className = 'music-volume';
        volume.innerHTML =
          '<span class="music-volume-label"><svg aria-hidden="true"><use href="#ui-volume"></use></svg>Volume</span>' +
          '<input class="m-volume" type="range" min="0" max="100" step="1">' +
          '<output class="m-volume-value"></output>';
        const volumeInput = volume.querySelector('.m-volume');
        const volumeValue = volume.querySelector('.m-volume-value');
        volumeInput.value = String(volumes[i]);
        volumeInput.setAttribute('aria-label', `Mini player volume ${i + 1}`);
        volumeValue.value = volumes[i] + '%';
        volumeValue.textContent = volumes[i] + '%';

        function applyVolume(rawValue, persist) {
          const nextVolume = window.MusicPresets.normalizeVolume(rawValue);
          volumeValue.value = nextVolume + '%';
          volumeValue.textContent = nextVolume + '%';
          volumeInput.setAttribute('aria-valuetext', nextVolume + '%');
          if (persist) {
            volumes[i] = nextVolume;
            saveMusicVolumes(volumes);
          }
          if (shell.youtubePlayer && typeof shell.youtubePlayer.setVolume === 'function') {
            shell.youtubePlayer.setVolume(nextVolume);
          }
        }

        volumeInput.addEventListener('input', () => applyVolume(volumeInput.value, false));
        volumeInput.addEventListener('change', () => applyVolume(volumeInput.value, true));
        applyVolume(volumes[i], false);
        shell.append(fr, volume);
        card.appendChild(shell);
        playBtn.textContent = '⏹ Stop';

        loadYouTubePlayerApi().then((YT) => {
          if (!shell.isConnected) return;
          shell.youtubePlayer = new YT.Player(fr.id, {
            events: {
              onReady(event) {
                shell.youtubePlayer = event.target;
                applyVolume(volumeInput.value, false);
              }
            }
          });
        }).catch((error) => {
          if (!shell.isConnected) return;
          volumeInput.disabled = true;
          volume.title = error.message;
          showToast('⚠️ The video is playing, but volume control is unavailable');
        });
      });

      grid.appendChild(card);
    });
  }

  /* ---------- Тип-меню ---------- */
  let tmActive = 'classic';
  let tmQuery = '';

  function initTipMenu() {
    const cats = (AppState.data.tipMenu || []).filter((category) => category.id !== 'goals');
    const pills = $('#tmCats');
    pills.innerHTML = '';

    const progression = $('#tmProgression');
    if (progression && window.TipMenuOrder) {
      progression.innerHTML = window.TipMenuOrder.STAGES.map((stage, index) =>
        `<span><b>${stage.number}</b>${escHtml(stage.name)}</span>` +
        (index < window.TipMenuOrder.STAGES.length - 1 ? '<i aria-hidden="true">→</i>' : '')
      ).join('');
    }

    if (!cats.some((category) => category.id === tmActive)) {
      tmActive = cats[0] ? cats[0].id : 'all';
    }

    const mkPill = (id, label) => {
      const b = document.createElement('button');
      b.className = 'pill' + (tmActive === id ? ' active' : '');
      b.textContent = label;
      b.addEventListener('click', () => {
        tmActive = id;
        $$('#tmCats .pill').forEach(p => p.classList.toggle('active', p === b));
        renderTipMenu();
      });
      return b;
    };

    pills.appendChild(mkPill('all', 'All styles'));
    cats.forEach(c => pills.appendChild(mkPill(c.id, (c.icon || '') + ' ' + c.name)));

    $('#tmSearch').addEventListener('input', (e) => {
      tmQuery = e.target.value.toLowerCase().trim();
      renderTipMenu();
    });
    renderTipMenu();
  }

  function renderTipMenu() {
    const grid = $('#tmGrid');
    grid.innerHTML = '';
    const cats = (AppState.data.tipMenu || []).filter((category) => category.id !== 'goals');
    const order = window.TipMenuOrder;
    let count = 0;

    if (!order) {
      grid.innerHTML = '<div class="pane-note">The tip menu order module did not load</div>';
      return;
    }

    const visibleCats = cats.filter((category) => tmActive === 'all' || tmActive === category.id);
    for (const stage of order.STAGES) {
      const categoryGroups = visibleCats.map((category) => ({
        category,
        items: (category.items || []).filter((item) => {
          const matchesSearch = !tmQuery || order.textOf(item).toLocaleLowerCase().includes(tmQuery);
          return matchesSearch && order.stageIdFor(item) === stage.id;
        })
      })).filter((entry) => entry.items.length);
      if (!categoryGroups.length) continue;

      const stageHeading = document.createElement('div');
      stageHeading.className = 'tm-stage-heading';
      stageHeading.innerHTML = `<span>${stage.number}</span><div><h3>${escHtml(stage.name)}</h3><p>${escHtml(stage.description)}</p></div>`;
      grid.appendChild(stageHeading);

      for (const group of categoryGroups) {
        if (tmActive === 'all') {
          const categoryHeading = document.createElement('h4');
          categoryHeading.className = 'tm-category-heading';
          categoryHeading.textContent = (group.category.icon || '') + ' ' + group.category.name;
          grid.appendChild(categoryHeading);
        }

        for (const t of group.items) {
          const div = document.createElement('div');
          div.className = 'tm-item';
          const span = document.createElement('span');
          let copyText;
          if (typeof t === 'string') {
            span.textContent = t;
            copyText = t;
          } else {
            const en = document.createElement('div');
            en.className = 'tm-en';
            en.textContent = t.en || t.ru || '';
            const ru = document.createElement('div');
            ru.className = 'tm-ru';
            ru.textContent = t.ru || '';
            span.append(en, ru);
            copyText = t.en || t.ru || '';
          }
          const btn = document.createElement('button');
          btn.className = 'tm-copy';
          btn.textContent = 'copy';
          btn.addEventListener('click', () => window.copyText(copyText));
          div.append(span, btn);
          grid.appendChild(div);
          count++;
        }
      }
    }
    if (!count) grid.innerHTML = '<div class="pane-note">Nothing found</div>';
  }

  /* ---------- Генератор целей (хештеги) ---------- */
  const GG_TAGS = window.GoalGenerator ? window.GoalGenerator.TAGS : [];
  const MY_GOALS_KEY = 'oh_my_goals_v1';
  let ggTag = null;
  let ggItems = [];

  function loadMyGoals() {
    try { return JSON.parse(localStorage.getItem(MY_GOALS_KEY)) || []; }
    catch { return []; }
  }
  function saveMyGoals(list) {
    localStorage.setItem(MY_GOALS_KEY, JSON.stringify(list));
  }

  function initGoalsGen() {
    const pills = $('#ggTags');
    pills.innerHTML = GG_TAGS.map((t) =>
      `<button class="pill" data-tag="${t.tag}">${t.label}</button>`).join('');
    pills.querySelectorAll('.pill').forEach((b) =>
      b.addEventListener('click', () => {
        ggTag = b.dataset.tag;
        pills.querySelectorAll('.pill').forEach((p) => p.classList.toggle('active', p === b));
        $('#ggStatus').textContent = '';
        renderGoalsGen();
      }));
    $('#ggGenerateBtn').addEventListener('click', generateAiGoals);
    $('#ggCopyAllBtn').addEventListener('click', copyAllMyGoals);
    renderMyGoals();
  }

  function renderGoalsGen() {
    const bank = (window.AppState.data && AppState.data.goalBank) || {};
    const cat = bank[ggTag] || { items: [] };
    ggItems = (cat.items || []).map((i) => ({ en: i.en, ru: i.ru, ai: false }));
    $('#ggTitle').textContent = (cat.label || '#' + ggTag) +
      ' — ' + ggItems.length + ' ready-made goals';
    renderGgGrid();
  }

  function renderGgGrid() {
    const grid = $('#ggGrid');
    grid.innerHTML = ggItems.map((it, idx) =>
      `<div class="gg-item${it.ai ? ' gg-ai' : ''}">` +
      `<div class="gg-en">${escHtml(it.en)}${it.ai ? ' <span class="chip fast">✨ AI</span>' : ''}</div>` +
      `<div class="gg-ru">${escHtml(it.ru)}</div>` +
      `<div class="gg-btns">` +
      `<button class="tm-copy" data-act="copy" data-idx="${idx}">📋 copy</button>` +
      `<button class="tm-copy" data-act="save" data-idx="${idx}">⭐ to mine</button>` +
      `</div></div>`).join('');
    grid.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => {
        const it = ggItems[Number(b.dataset.idx)];
        if (!it) return;
        if (b.dataset.act === 'copy') window.copyText(it.en);
        else addToMyGoals(it);
      }));
  }

  async function requestAiGoalBatch(cfg, retry) {
    const avoid = ggItems.slice(-30).map((item) => item.en).filter(Boolean);
    const response = await window.api.chat({
      model: cfg.model || 'deepseek-chat',
      temperature: retry ? 0.2 : 0.75,
      maxTokens: 1800,
      responseFormat: 'json_object',
      messages: window.GoalGenerator.buildMessages(ggTag, avoid, retry)
    });
    if (!response || !response.ok) {
      throw new Error(response && response.error ? response.error : 'Generation error');
    }
    return window.GoalGenerator.parseResponse(response.content, window.AiJson, 10);
  }

  async function generateAiGoals() {
    if (!ggTag) { $('#ggStatus').textContent = '⚠️ Pick a hashtag first'; return; }
    const btn = $('#ggGenerateBtn');
    btn.disabled = true;
    $('#ggStatus').textContent = '⏳ DeepSeek is coming up with fresh goals...';
    try {
      if (!window.AiJson) throw new Error('The JSON check module did not load');
      const cfg = (window.AppState && AppState.config) || {};
      let generated = [];
      let firstError = null;
      try { generated = await requestAiGoalBatch(cfg, false); }
      catch (error) { firstError = error; }
      if (generated.length < 8) {
        $('#ggStatus').textContent = '⏳ Fixing the response format...';
        try {
          const retried = await requestAiGoalBatch(cfg, true);
          generated = generated.concat(retried);
        } catch (retryError) {
          if (!generated.length) throw (retryError || firstError);
        }
      }

      const existing = new Set(ggItems.map((item) => String(item.en || '').toLocaleLowerCase('en-US')));
      const fresh = [];
      for (const item of generated) {
        const key = item.en.toLocaleLowerCase('en-US');
        if (existing.has(key)) continue;
        existing.add(key);
        fresh.push({ en: item.en, ru: item.ru, ai: true });
        if (fresh.length === 10) break;
      }
      if (!fresh.length) {
        throw new Error('The AI could not return new goals in the right format. Press again.');
      }
      ggItems = ggItems.concat(fresh);
      renderGgGrid();
      $('#ggStatus').textContent = `✨ AI added goals: ${fresh.length}`;
    } catch (e) {
      $('#ggStatus').textContent = '❌ ' + (e && e.message ? e.message : 'Could not generate goals');
    } finally {
      btn.disabled = false;
    }
  }

  function addToMyGoals(it) {
    const list = loadMyGoals();
    if (list.some((g) => g.en === it.en)) {
      $('#ggStatus').textContent = '⭐ This goal is already in yours';
      return;
    }
    list.push({ tag: ggTag || '', en: it.en, ru: it.ru });
    saveMyGoals(list);
    renderMyGoals();
    $('#ggStatus').textContent = '⭐ Added to my goals (' + list.length + ')';
  }

  function renderMyGoals() {
    const list = loadMyGoals();
    const box = $('#myGoalsList');
    box.innerHTML = list.length
      ? list.map((g, i) =>
          `<div class="lib-row"><div class="lib-en">${escHtml(g.en)}</div>` +
          `<div class="lib-ru">${escHtml(g.ru)}</div>` +
          `<button class="btn small ghost" data-i="${i}" data-act="copy">📋</button>` +
          `<button class="btn small ghost" data-i="${i}" data-act="del">✖</button></div>`).join('')
      : '<div class="pane-note">Mark goals with ⭐ — they will be collected here for the stream</div>';
    box.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => {
        const list2 = loadMyGoals();
        const g = list2[Number(b.dataset.i)];
        if (!g) return;
        if (b.dataset.act === 'copy') window.copyText(g.en);
        else { list2.splice(Number(b.dataset.i), 1); saveMyGoals(list2); renderMyGoals(); }
      }));
    const cnt = $('#myGoalsCount');
    if (cnt) cnt.textContent = list.length ? list.length + ' pcs.' : '';
  }

  function copyAllMyGoals() {
    const list = loadMyGoals();
    if (!list.length) { $('#ggStatus').textContent = '⚠️ The list is empty'; return; }
    window.copyText(list.map((g, i) => (i + 1) + '. ' + g.en).join('\n'));
  }

  /* ---------- Генератор разового донат-предложения ---------- */
  const DONATION_BAIT_STORAGE_KEY = 'oh_donation_bait_v1';
  const DONATION_BAIT_DEFAULTS = Object.freeze({
    target: 'breast',
    customTarget: '',
    action: '',
    tokens: '',
    context: '',
    boundary: '',
    tone: 'playful'
  });
  let donationBaitState = { ...DONATION_BAIT_DEFAULTS };
  let donationBaitLastResult = null;

  function loadDonationBaitState() {
    try {
      const stored = JSON.parse(localStorage.getItem(DONATION_BAIT_STORAGE_KEY) || '{}');
      const target = ['breast', 'butt', 'other'].includes(stored.target)
        ? stored.target : DONATION_BAIT_DEFAULTS.target;
      const tone = ['soft', 'playful', 'bold'].includes(stored.tone)
        ? stored.tone : DONATION_BAIT_DEFAULTS.tone;
      return {
        target,
        customTarget: String(stored.customTarget || '').slice(0, 50),
        action: String(stored.action || '').slice(0, 120),
        tokens: String(stored.tokens || '').slice(0, 6),
        context: String(stored.context || '').slice(0, 6000),
        boundary: String(stored.boundary || '').slice(0, 500),
        tone
      };
    } catch {
      return { ...DONATION_BAIT_DEFAULTS };
    }
  }

  function saveDonationBaitState() {
    try {
      localStorage.setItem(DONATION_BAIT_STORAGE_KEY, JSON.stringify(donationBaitState));
    } catch (error) {
      console.warn('Could not save the tip offer settings:', error);
    }
  }

  function setGeneratorMode(mode) {
    const selected = mode === 'bait' ? 'bait' : 'goals';
    const goalsButton = $('#generatorModeGoals');
    const baitButton = $('#generatorModeBait');
    const goalsPanel = $('#goalsGeneratorPanel');
    const baitPanel = $('#donationBaitPanel');
    if (!goalsButton || !baitButton || !goalsPanel || !baitPanel) return;
    goalsButton.classList.toggle('active', selected === 'goals');
    baitButton.classList.toggle('active', selected === 'bait');
    goalsButton.setAttribute('aria-selected', String(selected === 'goals'));
    baitButton.setAttribute('aria-selected', String(selected === 'bait'));
    goalsPanel.classList.toggle('hidden', selected !== 'goals');
    baitPanel.classList.toggle('hidden', selected !== 'bait');
  }

  function setDonationBaitChoice(containerSelector, dataName, value) {
    $$(containerSelector + ' [data-' + dataName + ']').forEach((button) => {
      const active = button.dataset[dataName] === value;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
      if (button.getAttribute('role') === 'radio') {
        button.setAttribute('aria-checked', String(active));
      }
    });
  }

  function syncDonationBaitForm() {
    const fields = {
      dbCustomTarget: donationBaitState.customTarget,
      dbAction: donationBaitState.action,
      dbTokens: donationBaitState.tokens,
      dbContext: donationBaitState.context,
      dbBoundary: donationBaitState.boundary
    };
    Object.entries(fields).forEach(([id, value]) => {
      const element = $('#' + id);
      if (element) element.value = value;
    });
    setDonationBaitChoice('#dbTargetPills', 'target', donationBaitState.target);
    setDonationBaitChoice('#dbToneOptions', 'tone', donationBaitState.tone);
    const customRow = $('#dbCustomTargetRow');
    if (customRow) customRow.classList.toggle('hidden', donationBaitState.target !== 'other');
  }

  function collectDonationBaitInput() {
    return {
      target: donationBaitState.target,
      customTarget: ($('#dbCustomTarget') && $('#dbCustomTarget').value) || '',
      action: ($('#dbAction') && $('#dbAction').value) || '',
      tokens: ($('#dbTokens') && $('#dbTokens').value) || '',
      context: ($('#dbContext') && $('#dbContext').value) || '',
      boundary: ($('#dbBoundary') && $('#dbBoundary').value) || '',
      tone: donationBaitState.tone
    };
  }

  function setDonationBaitStatus(message, kind) {
    const status = $('#dbStatus');
    if (!status) return;
    status.textContent = message || '';
    status.dataset.state = kind || '';
    status.classList.toggle('error', kind === 'error');
    status.classList.toggle('success', kind === 'success');
  }

  function isRussianDonationBaitProfile(profile) {
    const language = String(profile && profile.language || '').trim().toLocaleLowerCase('ru-RU');
    return /^(ru|rus|russian|рус|русский|русская)(?:\b|[-_])/i.test(language);
  }

  function setDonationBaitPhrase(textId, translationId, phrase, hideTranslation) {
    const text = $('#' + textId);
    const translation = $('#' + translationId);
    const original = String(phrase && phrase.text || '').trim();
    const russian = String(phrase && phrase.ru || '').trim();
    if (text) text.textContent = original;
    if (translation) {
      translation.textContent = russian;
      translation.classList.toggle(
        'hidden',
        hideTranslation || !russian || original.toLocaleLowerCase() === russian.toLocaleLowerCase()
      );
    }
  }

  function renderDonationBaitResult(result, profile) {
    donationBaitLastResult = result;
    const hideTranslation = isRussianDonationBaitProfile(profile);
    result.variants.forEach((phrase, index) => {
      setDonationBaitPhrase('dbVariant' + index + 'Text', 'dbVariant' + index + 'Ru', phrase, hideTranslation);
    });
    setDonationBaitPhrase(
      'dbFollowAsksPriceText', 'dbFollowAsksPriceRu', result.followUps.asksPrice, hideTranslation
    );
    setDonationBaitPhrase(
      'dbFollowAgreesText', 'dbFollowAgreesRu', result.followUps.agrees, hideTranslation
    );
    setDonationBaitPhrase(
      'dbFollowHesitatesText', 'dbFollowHesitatesRu', result.followUps.hesitates, hideTranslation
    );
    const priceMode = $('#dbPriceMode');
    if (priceMode) {
      priceMode.textContent = result.pricePlacement === 'now'
        ? 'Price in the next message'
        : 'Interest first, price on request';
    }
    const resultBox = $('#dbResult');
    if (resultBox) resultBox.classList.remove('hidden');
  }

  function getDonationBaitCopyText(key) {
    if (!donationBaitLastResult) return '';
    const variants = donationBaitLastResult.variants || [];
    if (key.indexOf('variant-') === 0) {
      const index = Number(key.slice('variant-'.length));
      return variants[index] && variants[index].text || '';
    }
    const followUps = donationBaitLastResult.followUps || {};
    return followUps[key] && followUps[key].text || '';
  }

  async function requestDonationBait(cfg, prepared, attempt, previousError) {
    const messages = prepared.messages.slice();
    if (attempt > 0) {
      messages.push({
        role: 'user',
        content: [
          'The previous response failed the local check: ' + previousError,
          'Create a completely new response. Strictly follow the original JSON schema, the single price and all boundaries.'
        ].join('\n')
      });
    }
    const response = await window.api.chat({
      model: cfg.model || 'deepseek-chat',
      temperature: attempt > 0 ? 0.2 : 0.72,
      maxTokens: 1600,
      responseFormat: 'json_object',
      messages
    });
    if (!response || !response.ok) {
      throw new Error(response && response.error ? response.error : 'The server returned no result');
    }
    return window.DonationBait.parseResponse(response.content, prepared);
  }

  async function generateDonationBait() {
    const button = $('#dbGenerateBtn');
    if (!button || button.disabled) return;
    const cfg = (window.AppState && AppState.config) || {};
    const profile = cfg.profile || {};
    const input = collectDonationBaitInput();
    if (!window.DonationBait) {
      setDonationBaitStatus('The generator module did not load. Refresh the page.', 'error');
      return;
    }

    const validation = window.DonationBait.validateInput(input, profile);
    if (!validation.valid) {
      setDonationBaitStatus(validation.issues.join(' '), 'error');
      return;
    }

    donationBaitState = {
      target: validation.value.target,
      customTarget: validation.value.customTarget,
      action: validation.value.action,
      tokens: String(validation.value.tokens),
      context: validation.value.context,
      boundary: validation.value.boundary,
      tone: validation.value.tone
    };
    syncDonationBaitForm();
    saveDonationBaitState();

    let prepared;
    try {
      prepared = window.DonationBait.buildMessages(validation.value, profile);
    } catch (error) {
      setDonationBaitStatus(error.message || 'Could not prepare a safe request.', 'error');
      return;
    }

    button.disabled = true;
    setDonationBaitStatus('Preparing the next message…', 'loading');
    let previousError = '';
    try {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const result = await requestDonationBait(cfg, prepared, attempt, previousError);
          renderDonationBaitResult(result, profile);
          setDonationBaitStatus('Done. Check the phrase before sending.', 'success');
          return;
        } catch (error) {
          previousError = error && error.message ? error.message : 'unknown format error';
          if (attempt === 0) {
            setDonationBaitStatus('Fixing the format and response rules…', 'loading');
            continue;
          }
          throw error;
        }
      }
    } catch (error) {
      setDonationBaitStatus(
        (error && error.message ? error.message : 'Could not generate a phrase.') +
          (donationBaitLastResult ? ' The last successful result is saved below.' : ''),
        'error'
      );
    } finally {
      button.disabled = false;
    }
  }

  function initDonationBait() {
    if (!$('#donationBaitPanel')) return;
    donationBaitState = loadDonationBaitState();
    syncDonationBaitForm();
    setGeneratorMode('goals');

    $('#generatorModeGoals').addEventListener('click', () => setGeneratorMode('goals'));
    $('#generatorModeBait').addEventListener('click', () => setGeneratorMode('bait'));

    $$('#dbTargetPills [data-target]').forEach((button) => {
      button.addEventListener('click', () => {
        donationBaitState.target = button.dataset.target;
        setDonationBaitChoice('#dbTargetPills', 'target', donationBaitState.target);
        const customRow = $('#dbCustomTargetRow');
        if (customRow) customRow.classList.toggle('hidden', donationBaitState.target !== 'other');
        saveDonationBaitState();
        setDonationBaitStatus('', '');
      });
    });

    $$('#dbToneOptions [data-tone]').forEach((button) => {
      button.addEventListener('click', () => {
        donationBaitState.tone = button.dataset.tone;
        setDonationBaitChoice('#dbToneOptions', 'tone', donationBaitState.tone);
        saveDonationBaitState();
      });
    });

    ['dbCustomTarget', 'dbAction', 'dbTokens', 'dbContext', 'dbBoundary'].forEach((id) => {
      const element = $('#' + id);
      if (!element) return;
      element.addEventListener('input', () => {
        const key = {
          dbCustomTarget: 'customTarget',
          dbAction: 'action',
          dbTokens: 'tokens',
          dbContext: 'context',
          dbBoundary: 'boundary'
        }[id];
        donationBaitState[key] = element.value;
        saveDonationBaitState();
        setDonationBaitStatus('', '');
      });
    });

    $('#dbGenerateBtn').addEventListener('click', generateDonationBait);
    $$('#dbResult [data-copy]').forEach((button) => {
      button.addEventListener('click', () => {
        const text = getDonationBaitCopyText(button.dataset.copy || '');
        if (text) window.copyText(text);
      });
    });
  }

  /* ---------- Запуск ---------- */
  window.addEventListener('DOMContentLoaded', async () => {
    // 1) Сначала привязываем интерфейс — кнопки работают даже если сервер недоступен
    try {
      initTabs();
      initExperience();
      initOnTop();
      Assistant.init();
    } catch (e) { console.error('Interface initialization error:', e); }

    // 2) Затем подтягиваем конфиг и данные — сбой здесь больше не ломает кнопки
    try { AppState.config = await window.api.loadConfig() || {}; }
    catch (e) { console.warn('Config unavailable:', e); AppState.config = {}; }

    try { AppState.data = await window.api.getData(); }
    catch (e) {
      console.warn('Presets unavailable:', e);
      AppState.data = { invitesRaw: '', tipMenu: [] };
    }

    // 3) Отрисовка данных
    try {
      initSettings();
      initMusic();
      initTipMenu();
      if (window.Manuals) window.Manuals.init();
      initGoalsGen();
      initDonationBait();
      Assistant.initLibrary(AppState.data.invitesRaw || '');
    } catch (e) { console.error('Data rendering error:', e); }
  });
})();
