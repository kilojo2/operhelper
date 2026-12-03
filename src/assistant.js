/**
 * Логика вкладки «Ассистент»: чаты-сессии, анализ истории через DeepSeek,
 * отображение результата, библиотека заготовок.
 */
(function () {
  'use strict';

  const CHATS_KEY = 'oh_chats_v2';
  const CHATS_RETENTION_DAYS = 30; // F-09: автоочистка историй старше N дней
  const $ = (s) => document.querySelector(s);

  let chats = [];
  let activeId = null;
  let invitesLib = [];
  let invitesRawText = '';
  let saveTimer = null;
  const REPLY_TONES = new Set(['softer', 'bolder', 'shorter']);
  const MAX_CHAT_TITLE_LENGTH = 80;

  /* ---------- Хранилище чатов (localStorage) ---------- */
  function loadChats() {
    try { chats = JSON.parse(localStorage.getItem(CHATS_KEY)) || []; }
    catch { chats = []; }
    // F-09: приватность — автоочистка историй старше CHATS_RETENTION_DAYS
    const cutoff = Date.now() - CHATS_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const kept = chats.filter((c) => (typeof c.updatedAt === 'number' ? c.updatedAt : Date.now()) >= cutoff);
    if (kept.length !== chats.length) {
      chats = kept;
      try { localStorage.setItem(CHATS_KEY, JSON.stringify(chats)); } catch { /* ignore */ }
    }
  }
  function saveChats() {
    try {
      localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
      return true;
    } catch (e) {
      console.warn('Could not save chats:', e);
      return false;
    }
  }
  function scheduleSaveChats() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (!saveChats()) setStatus('Could not save history: browser storage is full', true);
    }, 300);
  }
  function touch(c) { if (c) c.updatedAt = Date.now(); }
  // F-09: ручная очистка всех переписок (PII третьих лиц)
  function clearAllChats() {
    chats = [];
    activeId = null;
    saveChats();
    renderChatList();
    $('#resultArea').classList.add('hidden');
    $('#chatSession').classList.add('hidden');
    $('#noChatPlaceholder').classList.remove('hidden');
  }
  function getActive() { return chats.find(c => c.id === activeId) || null; }

  function normalizeChatTitle(value, fallback) {
    const title = String(value || '').replace(/\s+/g, ' ').trim();
    return (title || fallback || 'Untitled').slice(0, MAX_CHAT_TITLE_LENGTH);
  }

  function commitChatTitle(c, value, syncHeader) {
    if (!c) return;
    c.title = normalizeChatTitle(value);
    touch(c);
    saveChats();
    if (syncHeader !== false && c.id === activeId) $('#chatTitle').value = c.title;
  }

  function newChatObj() {
    return {
      id: 'c' + Date.now() + Math.floor(Math.random() * 10000),
      title: 'Chat ' + (chats.length + 1),
      history: '', strategy: 'auto', chatMode: 'auto', lastResult: '', replyTone: 'softer',
      sentReplyDraft: '', newMessageDraft: '',
      expId: null, expResult: '',
      createdAt: Date.now(), updatedAt: Date.now()
    };
  }

  /* ---------- Рендер ---------- */
  function renderChatList() {
    const box = $('#chatList');
    box.innerHTML = '';
    for (const c of chats) {
      const div = document.createElement('div');
      div.className = 'chat-item' + (c.id === activeId ? ' active' : '');
      const dot = document.createElement('span'); dot.className = 'dot';
      const name = document.createElement('span'); name.className = 'name';
      name.textContent = c.title;
      const renameBtn = document.createElement('button');
      renameBtn.type = 'button';
      renameBtn.className = 'chat-rename-btn';
      renameBtn.title = 'Rename chat';
      renameBtn.setAttribute('aria-label', `Rename chat “${c.title}»`);
      renameBtn.innerHTML = '<svg aria-hidden="true"><use href="#ui-edit"></use></svg>';
      div.append(dot, name, renameBtn);
      div.addEventListener('click', () => openChat(c.id));
      renameBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        startChatRename(c, div, name, renameBtn);
      });
      box.appendChild(div);
    }
  }

  function startChatRename(c, item, name, button) {
    const input = document.createElement('input');
    input.className = 'chat-rename-input';
    input.value = c.title;
    input.maxLength = MAX_CHAT_TITLE_LENGTH;
    input.setAttribute('aria-label', `New name for chat “${c.title}»`);
    name.replaceWith(input);
    button.classList.add('editing');

    let finished = false;
    function finish(save) {
      if (finished) return;
      finished = true;
      if (save) commitChatTitle(c, input.value);
      renderChatList();
    }

    input.addEventListener('click', (event) => event.stopPropagation());
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        finish(true);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        finish(false);
      }
    });
    input.addEventListener('blur', () => finish(true), { once: true });
    item.classList.add('renaming');
    input.focus();
    input.select();
  }

  function openChat(id) {
    activeId = id;
    renderChatList();
    const c = getActive();
    if (!c) return;
    $('#noChatPlaceholder').classList.add('hidden');
    $('#chatSession').classList.remove('hidden');
    $('#chatTitle').value = c.title;
    $('#historyInput').value = c.history || '';
    $('#strategySel').value = c.strategy || 'auto';
    $('#chatModeSel').value = c.chatMode || 'auto';
    syncReplyTone(c.replyTone || 'softer');
    $('#analysisDetails').open = false;
    if (c.lastResult) renderResult(c.lastResult);
    else $('#resultArea').classList.add('hidden');
    $('#statusLine').textContent = '';
    renderExpState(c);
    $('#historyInput').focus();
  }

  /* ---------- Модалка «Добавить чат» ---------- */
  function askAddChat() {
    $('#modalOverlay').classList.remove('hidden');
    $('#modalOkBtn').focus();
  }
  function closeModal() {
    $('#modalOverlay').classList.add('hidden');
    $('#addChatBtn').focus();
  }

  /* ---------- Результат анализа ---------- */
  function chipClass(line) {
    const u = (line || '').toUpperCase();
    if (u.startsWith('FAST')) return 'chip fast';
    if (u.startsWith('DONATE')) return 'chip donate';
    return 'chip slow';
  }

  function syncReplyTone(tone) {
    const selected = REPLY_TONES.has(tone) ? tone : 'softer';
    document.querySelectorAll('.tone-option').forEach((btn) => {
      const active = btn.dataset.tone === selected;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    return selected;
  }

  function setReplyControlsBusy(busy) {
    $('#regenerateReplyBtn').disabled = busy;
    $('#continueChatBtn').disabled = busy;
    $('#sentReplyInput').disabled = busy;
    $('#newUserMessageInput').disabled = busy;
    document.querySelectorAll('.tone-option').forEach((btn) => { btn.disabled = busy; });
  }

  function setAnalysisInputsBusy(busy) {
    $('#historyInput').readOnly = busy;
    $('#strategySel').disabled = busy;
    $('#chatModeSel').disabled = busy;
    $('#generateFirstMessageBtn').disabled = busy;
  }

  function renderResult(content) {
    const result = AssistantResult.toViewModel(content);
    $('#resultArea').classList.remove('hidden');

    if (result.analysis) {
      $('#analysisCard').classList.remove('hidden');
      $('#analysisText').textContent = result.analysis;
    } else $('#analysisCard').classList.add('hidden');

    const chip = $('#strategyChip');
    chip.textContent = result.strategy ? result.strategy.split('\n')[0] : '—';
    chip.className = chipClass(result.strategy);
    $('#strategyCard').classList.toggle('hidden', !result.strategy);

    $('#mainAnswer').textContent = result.reply || '(the assistant did not return a [RESPONSE] block)';
    $('#altAnswer1').textContent = result.alternatives[0] || '—';
    $('#altAnswer2').textContent = result.alternatives[1] || '—';

    const c = getActive();
    if (c) {
      const sentDraft = typeof c.sentReplyDraft === 'string' && c.sentReplyDraft.trim()
        ? c.sentReplyDraft : result.reply;
      $('#sentReplyInput').value = sentDraft || '';
      $('#newUserMessageInput').value = typeof c.newMessageDraft === 'string'
        ? c.newMessageDraft : '';

      const isOpening = !String(c.history || '').trim();
      $('#continuationTitle').textContent = isOpening
        ? 'Continue after the first message'
        : 'Continue this dialog';
      $('#continuationDescription').textContent = isOpening
        ? 'The first message is ready. When the user replies, paste only their new message.'
        : 'The previous history is already saved. Add only the new exchange of messages.';
      $('#continuationContextChip').textContent = isOpening
        ? 'Start of the dialog'
        : 'Context saved';
    }

    document.querySelectorAll('.copy-answer-btn').forEach((btn) => {
      const target = document.getElementById(btn.dataset.copyTarget || '');
      btn.disabled = !target || !target.textContent.trim() || target.textContent.trim() === '—';
    });

    if (result.forecast) {
      $('#forecastCard').classList.remove('hidden');
      $('#forecastText').textContent = result.forecast;
    } else $('#forecastCard').classList.add('hidden');

    if (result.why) {
      $('#whyCard').classList.remove('hidden');
      $('#whyText').textContent = result.why;
    } else $('#whyCard').classList.add('hidden');

    const hasAnalysis = Boolean(result.analysis || result.strategy || result.forecast || result.why);
    $('#analysisDetails').classList.toggle('hidden', !hasAnalysis);
  }

  /* ---------- Анализ через DeepSeek ---------- */
  function setStatus(msg, isErr) {
    const el = $('#statusLine');
    el.textContent = msg || '';
    el.className = isErr ? 'err' : '';
  }

  async function analyze(options) {
    const opts = options && typeof options.historyOverride === 'string' ? options : {};
    const c = getActive();
    if (!c) return false;
    const chatId = c.id;
    const hist = (opts.historyOverride !== undefined
      ? opts.historyOverride : $('#historyInput').value).trim();
    if (!hist && !opts.opening) {
      setStatus('⚠️ First paste the chat history or press “First message”', true);
      return false;
    }

    if (!opts.commitHistoryOnSuccess) c.history = hist;
    c.strategy = $('#strategySel').value;
    c.chatMode = $('#chatModeSel').value;
    touch(c); // F-09: время последней активности для автоочистки
    saveChats();

    const cfg = (window.AppState && AppState.config) || {};
    const adultProfile = Prompts.getAdultProfileState(cfg.profile || {});
    if (!adultProfile.confirmed) {
      setStatus('❌ Set the model’s verified age (18 to 99) in Settings', true);
      if (window.switchTab) window.switchTab('settings');
      return false;
    }
    // F-01: признак наличия ключа — cfg.hasKey (сам ключ интерфейсу недоступен).
    // В веб-версии ключ может задаваться переменной окружения DEEPSEEK_API_KEY на
    // сервере (cfg.hasKey об этом не знает) — не блокируем, сервер вернёт ошибку сам.
    const isWeb = document.documentElement.classList.contains('web');
    if (!isWeb && !cfg.hasKey && !(cfg.apiKey && String(cfg.apiKey).trim())) {
      setStatus('❌ No DeepSeek API key — open the “Settings” tab', true);
      if (window.switchTab) window.switchTab('settings');
      return false;
    }

    const btn = $('#analyzeBtn');
    btn.disabled = true;
    setAnalysisInputsBusy(true);
    setReplyControlsBusy(true);
    setStatus(opts.opening
      ? 'Writing a natural first message in the model’s style...'
      : opts.continuation
        ? 'Taking into account the saved history and the user’s new message...'
        : '⏳ The assistant is studying the user, thinking through their possible replies and choosing the best line...');

    // Фаза 2: подтягиваем похожие успешные диалоги и статистику из базы опыта
    let expBlock = '';
    let expCount = 0;
    try {
      if (opts.opening) {
        expBlock = '';
      } else {
        const stage = Prompts.analyzeConversation(hist, c.chatMode).stage;
        const ctx = await window.api.expExamples({
          history: hist,
          strategy: c.strategy,
          stage,
          chatMode: c.chatMode,
          profileName: String(cfg.profile && cfg.profile.name || '')
        });
        if (ctx && ctx.ok) {
          expCount = ctx.count || 0;
          expBlock = [ctx.examplesBlock, ctx.statsBlock, ctx.antiBlock]
            .filter(Boolean).join('\n\n');
        }
      }
    } catch { /* база опыта недоступна — анализ всё равно выполняется */ }

    try {
      const systemPrompt = Prompts.buildSystemPrompt(cfg.profile, invitesRawText);
      const userPrompt = opts.opening
        ? Prompts.buildOpeningUserPrompt()
        : Prompts.buildUserPrompt(hist, c.strategy, expBlock, c.chatMode);
      const baseMessages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ];
      const temperature = typeof cfg.temperature === 'number' ? cfg.temperature : 1.3;
      let res = await window.api.chat({
        model: cfg.model || 'deepseek-chat',
        temperature,
        messages: baseMessages
      });
      if (!res.ok) {
        if (activeId === chatId) setStatus('❌ ' + res.error, true);
        return false;
      }

      const conversationState = Prompts.analyzeConversation(
        hist, opts.opening ? 'public' : c.chatMode);
      function inspectDraft(content) {
        const format = Parser.validateAssistantResponse(content);
        const policy = Prompts.validateReplyPolicy(
          format.blocks['RESPONSE'] || '', conversationState, cfg.profile || {});
        return {
          valid: format.valid && policy.valid,
          issues: format.issues.concat(policy.issues),
          blocks: format.blocks
        };
      }

      let content = res.content;
      let inspection = inspectDraft(content);
      if (!inspection.valid) {
        if (activeId === chatId) {
          setStatus('⏳ Checking the structure and softness of the response, fixing issues...');
        }
        const correction = `Fix the previous draft. Validator notes: ${inspection.issues.join('; ')}. ` +
          (opts.opening
            ? 'This is the first message without history: keep CONNECT and PUBLIC_WARMUP, do not mention private, payment or unknown facts. '
            : 'Keep the stage and the model’s voice, remove pressure and any disallowed CTA. ') +
          'Return all required blocks. Do not write anything outside the blocks.';
        res = await window.api.chat({
          model: cfg.model || 'deepseek-chat',
          temperature: Math.min(0.8, temperature),
          messages: baseMessages.concat([
            { role: 'assistant', content },
            { role: 'user', content: correction }
          ])
        });
        if (!res.ok) {
          if (activeId === chatId) setStatus('❌ ' + res.error, true);
          return false;
        }
        content = res.content;
        inspection = inspectDraft(content);
      }

      const targetChat = chats.find((chat) => chat.id === chatId);
      if (!targetChat) return false;
      if (opts.commitHistoryOnSuccess) {
        if (targetChat.history !== opts.expectedHistory ||
            targetChat.lastResult !== opts.expectedResult) {
          throw new Error('The dialog changed during generation. Check the history and try again.');
        }
        targetChat.history = hist;
      }
      targetChat.lastResult = content;
      const nextResult = AssistantResult.toViewModel(content);
      targetChat.sentReplyDraft = nextResult.reply || '';
      targetChat.newMessageDraft = '';
      touch(targetChat);
      saveChats();
      if (activeId === chatId) {
        if (opts.commitHistoryOnSuccess) {
          $('#historyInput').value = hist;
          $('#historyInput').scrollTop = $('#historyInput').scrollHeight;
        }
        $('#analysisDetails').open = false;
        renderResult(content);
        if (inspection.valid) {
          const message = opts.opening
            ? 'Done. The first message is prepared in the model’s style — pick and copy a variant.'
            : opts.continuation
              ? 'Done. The new message was added to the saved history, the next reply is prepared.'
              : '✅ Done! The response was checked against the dialog stage and the model profile.' +
                (expCount ? ` (experience: examples mixed in — ${expCount})` : '');
          setStatus(message);
        } else {
          setStatus('⚠️ The response was created, but the automatic check found: ' +
            inspection.issues.join('; ') + '. Check the text before sending.', true);
        }
      }
      return true;
    } catch (e) {
      if (activeId === chatId) setStatus('❌ ' + e.message, true);
      return false;
    } finally {
      btn.disabled = false;
      setAnalysisInputsBusy(false);
      setReplyControlsBusy(false);
    }
  }

  async function generateOpeningMessage() {
    const c = getActive();
    if (!c) return false;

    if ($('#historyInput').value.trim()) {
      setStatus('The first message is only available for a new dialog without history.', true);
      $('#historyInput').focus();
      return false;
    }

    const button = $('#generateFirstMessageBtn');
    button.classList.add('is-loading');
    try {
      return await analyze({ historyOverride: '', opening: true });
    } finally {
      button.classList.remove('is-loading');
    }
  }

  async function continueConversation() {
    const c = getActive();
    if (!c || !c.lastResult) {
      setStatus('Run a full dialog analysis first.', true);
      return false;
    }

    const sentReply = $('#sentReplyInput').value.trim();
    const userMessage = $('#newUserMessageInput').value.trim();
    if (!sentReply) {
      setStatus('Enter the phrase you sent to the user.', true);
      $('#sentReplyInput').focus();
      return false;
    }
    if (!userMessage) {
      setStatus('Paste the user’s new message.', true);
      $('#newUserMessageInput').focus();
      return false;
    }
    if (sentReply.length > AssistantResult.MAX_TURN_MESSAGE_LENGTH ||
        userMessage.length > AssistantResult.MAX_TURN_MESSAGE_LENGTH) {
      setStatus('Each new message must be shorter than 4000 characters.', true);
      return false;
    }

    const historySnapshot = String(c.history || $('#historyInput').value || '');
    const baseHistory = historySnapshot.trim();
    const baseResult = c.lastResult;
    let nextHistory;
    try {
      nextHistory = AssistantResult.appendConversationTurn(baseHistory, sentReply, userMessage);
    } catch (error) {
      setStatus('Could not add a new dialog turn: ' + error.message, true);
      return false;
    }

    c.sentReplyDraft = sentReply;
    c.newMessageDraft = userMessage;
    touch(c);
    saveChats();

    const button = $('#continueChatBtn');
    button.classList.add('is-loading');
    try {
      return await analyze({
        historyOverride: nextHistory,
        commitHistoryOnSuccess: true,
        continuation: true,
        expectedHistory: historySnapshot,
        expectedResult: baseResult
      });
    } finally {
      button.classList.remove('is-loading');
    }
  }

  function inspectReplyVariants(variants, state, profile) {
    const issues = [];
    [variants.reply, ...variants.alternatives].forEach((reply, index) => {
      const check = Prompts.validateReplyPolicy(reply, state, profile);
      check.issues.forEach((issue) => {
        const label = index === 0 ? 'main variant' : `alternative ${index}`;
        issues.push(`${label}: ${issue}`);
      });
    });
    return { valid: issues.length === 0, issues };
  }

  async function regenerateReply() {
    const c = getActive();
    if (!c || !c.lastResult) {
      setStatus('Run a full dialog analysis first.', true);
      return;
    }

    const sourceResult = c.lastResult;
    const current = AssistantResult.toViewModel(sourceResult);
    if (!current.complete) {
      setStatus('Could not change only the reply: the original result is missing ready-made variants.', true);
      return;
    }

    const cfg = (window.AppState && AppState.config) || {};
    const adultProfile = Prompts.getAdultProfileState(cfg.profile || {});
    if (!adultProfile.confirmed) {
      setStatus('Set the model’s verified age (18 to 99) in Settings.', true);
      return;
    }

    const chatId = c.id;
    const tone = syncReplyTone(c.replyTone || 'softer');
    const history = ($('#historyInput').value || c.history || '').trim();
    const prompt = Prompts.buildReplyRegenerationMessages({
      profile: cfg.profile || {},
      history,
      chatMode: c.chatMode || 'auto',
      tone,
      analysis: current.analysis,
      strategy: current.strategy,
      current: {
        reply: current.reply,
        alternatives: current.alternatives
      }
    });

    const button = $('#regenerateReplyBtn');
    const analyzeButton = $('#analyzeBtn');
    button.classList.add('is-loading');
    analyzeButton.disabled = true;
    setAnalysisInputsBusy(true);
    setReplyControlsBusy(true);
    setStatus('Creating a new wording without changing the dialog analysis...');

    try {
      const baseMessages = prompt.messages;
      const baseTemperature = typeof cfg.temperature === 'number' ? cfg.temperature : 1.3;
      let variants = null;
      let lastIssues = [];
      let previousContent = '';

      for (let attempt = 0; attempt < 2; attempt++) {
        const messages = attempt === 0 ? baseMessages : baseMessages.concat([
          { role: 'assistant', content: previousContent || '{}' },
          {
            role: 'user',
            content: 'Fix only the JSON. Validator notes: ' + lastIssues.join('; ') +
              '. Return a non-repeating reply and exactly two alternatives, keeping the same stage and all restrictions.'
          }
        ]);
        const res = await window.api.chat({
          model: cfg.model || 'deepseek-chat',
          temperature: attempt === 0 ? Math.min(1, baseTemperature) : 0.45,
          maxTokens: 800,
          responseFormat: 'json_object',
          messages
        });
        if (!res.ok) throw new Error(res.error || 'The generation service returned an error.');
        previousContent = res.content;

        try {
          const candidate = AssistantResult.parseRegeneratedReply(res.content);
          const policy = inspectReplyVariants(candidate, prompt.state, cfg.profile || {});
          if (policy.valid) {
            variants = candidate;
            break;
          }
          lastIssues = policy.issues;
        } catch (error) {
          lastIssues = [error.message];
        }
      }

      if (!variants) {
        throw new Error('The new version failed the check: ' + lastIssues.join('; '));
      }

      const targetChat = chats.find((chat) => chat.id === chatId);
      if (!targetChat || targetChat.lastResult !== sourceResult) {
        throw new Error('The original response has already changed. Run the regeneration again.');
      }
      targetChat.lastResult = AssistantResult.replaceReplyBlocks(sourceResult, variants);
      targetChat.replyTone = tone;
      targetChat.sentReplyDraft = variants.reply;
      touch(targetChat);
      saveChats();

      if (activeId === chatId) {
        renderResult(targetChat.lastResult);
        setStatus('Done. Only the three ready-made phrases were changed; the internal analysis was kept.');
      }
    } catch (error) {
      if (activeId === chatId) setStatus(error.message || 'Could not update the response.', true);
    } finally {
      button.classList.remove('is-loading');
      analyzeButton.disabled = false;
      setAnalysisInputsBusy(false);
      setReplyControlsBusy(false);
    }
  }

  /* ---------- Библиотека зазывов ---------- */
  function initLibrary(raw) {
    invitesRawText = raw || '';
    invitesLib = Parser.parseInvites(invitesRawText)
      .filter((item) => Prompts.isSafeInvitePhrase(item.en));
    $('#libCount').textContent = invitesLib.length + ' phrases';
    renderLib('');
  }

  function renderLib(q) {
    q = (q || '').toLowerCase();
    const box = $('#libList');
    box.innerHTML = '';
    const list = invitesLib.filter(i =>
      !q || (i.en + ' ' + (i.ru || '')).toLowerCase().includes(q));
    for (const item of list) {
      const row = document.createElement('div');
      row.className = 'lib-row';
      const en = document.createElement('div'); en.className = 'lib-en'; en.textContent = item.en;
      const ru = document.createElement('div'); ru.className = 'lib-ru'; ru.textContent = item.ru || '';
      const btn = document.createElement('button');
      btn.className = 'btn small ghost'; btn.textContent = '📋';
      btn.title = 'Copy';
      btn.addEventListener('click', () => window.copyText(item.en));
      row.append(en, ru, btn);
      box.appendChild(row);
    }
    if (!list.length) box.innerHTML = '<div class="pane-note">Nothing found</div>';
  }

  /* ---------- База опыта: сохранение чата и отметка исхода ---------- */
  function renderExpState(c) {
    const saveBtn = $('#expSaveBtn');
    const outBtns = $('#expOutcomeBtns');
    const st = $('#expStatus');
    if (!c.expId) {
      saveBtn.classList.remove('hidden');
      outBtns.classList.add('hidden');
      st.textContent = '';
      return;
    }
    saveBtn.classList.add('hidden');
    outBtns.classList.remove('hidden');
    st.textContent = '💾 In the experience base, #' + c.expId;
    document.querySelectorAll('#expOutcomeBtns .outcome').forEach((b) =>
      b.classList.toggle('active', b.dataset.outcome === c.expResult));
  }

  async function expSaveCurrent() {
    const c = getActive();
    if (!c) return;
    const hist = ($('#historyInput').value || '').trim();
    if (hist.length < 5) {
      $('#expStatus').textContent = '⚠️ First paste the chat history';
      return;
    }
    c.history = hist;
    saveChats();
    const btn = $('#expSaveBtn');
    btn.disabled = true;
    try {
      const cfg = (window.AppState && AppState.config) || {};
      const res = await window.api.expSave({
        history: hist,
        strategy: c.strategy,
        chatMode: c.chatMode || 'auto',
        stage: Prompts.analyzeConversation(hist, c.chatMode).stage,
        profileName: String(cfg.profile && cfg.profile.name || ''),
        platform: ''
      });
      if (!res.ok) throw new Error(res.error || 'Saving error');
      c.expId = res.chatId;
      saveChats();
      renderExpState(c);
      $('#expStatus').textContent =
        '💾 Saved (#' + res.chatId + ', messages: ' + res.msgCount + ') — mark the outcome:';
    } catch (e) {
      $('#expStatus').textContent = '❌ ' + e.message;
    } finally {
      btn.disabled = false;
    }
  }

  async function expSetOutcome(result) {
    const c = getActive();
    if (!c || !c.expId) return;
    try {
      const res = await window.api.expOutcome({ chatId: c.expId, result });
      if (!res.ok) throw new Error(res.error || 'Error');
      c.expResult = result;
      saveChats();
      renderExpState(c);
      $('#expStatus').textContent = '✅ Outcome saved — this label helps the assistant learn';
    } catch (e) {
      $('#expStatus').textContent = '❌ ' + e.message;
    }
  }

  /* ---------- Инициализация вкладки ---------- */
  function init() {
    loadChats();
    renderChatList();

    $('#addChatBtn').addEventListener('click', askAddChat);
    document.querySelector('.empty-add').addEventListener('click', askAddChat);
    $('#modalBackBtn').addEventListener('click', closeModal);
    $('#modalOkBtn').addEventListener('click', () => {
      closeModal();
      const c = newChatObj();
      chats.unshift(c);
      saveChats();
      openChat(c.id);
    });
    $('#modalOverlay').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#modalOverlay').classList.contains('hidden')) closeModal();
    });

    $('#deleteChatBtn').addEventListener('click', () => {
      const c = getActive();
      if (!c) return;
      if (confirm('Delete chat “' + c.title + '” together with its history?')) {
        chats = chats.filter(x => x.id !== c.id);
        activeId = null;
        saveChats();
        renderChatList();
        $('#chatSession').classList.add('hidden');
        $('#noChatPlaceholder').classList.remove('hidden');
      }
    });

    $('#chatTitle').addEventListener('input', () => {
      const c = getActive();
      if (c) {
        commitChatTitle(c, $('#chatTitle').value, false);
        renderChatList();
      }
    });

    // F-09: кнопка «Очистить все чаты»
    $('#clearAllChatsBtn').addEventListener('click', () => {
      if (!chats.length) { alert('No saved chats.'); return; }
      if (confirm('Delete ALL chats with their histories permanently?')) clearAllChats();
    });

    $('#analyzeBtn').addEventListener('click', analyze);
    $('#generateFirstMessageBtn').addEventListener('click', generateOpeningMessage);
    $('#historyInput').addEventListener('input', () => {
      const c = getActive();
      if (!c) return;
      c.history = $('#historyInput').value;
      touch(c);
      scheduleSaveChats();
    });
    $('#historyInput').addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === 'Enter') analyze();
    });
    $('#strategySel').addEventListener('change', () => {
      const c = getActive();
      if (c) { c.strategy = $('#strategySel').value; touch(c); saveChats(); }
    });
    $('#chatModeSel').addEventListener('change', () => {
      const c = getActive();
      if (c) { c.chatMode = $('#chatModeSel').value; touch(c); saveChats(); }
    });
    $('#libSearch').addEventListener('input', (e) => renderLib(e.target.value));

    document.querySelectorAll('.tone-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = getActive();
        if (!c) return;
        c.replyTone = syncReplyTone(btn.dataset.tone);
        touch(c);
        saveChats();
      });
    });
    $('#regenerateReplyBtn').addEventListener('click', regenerateReply);
    $('#continueChatBtn').addEventListener('click', continueConversation);
    $('#sentReplyInput').addEventListener('input', () => {
      const c = getActive();
      if (!c) return;
      c.sentReplyDraft = $('#sentReplyInput').value;
      touch(c);
      scheduleSaveChats();
    });
    $('#newUserMessageInput').addEventListener('input', () => {
      const c = getActive();
      if (!c) return;
      c.newMessageDraft = $('#newUserMessageInput').value;
      touch(c);
      scheduleSaveChats();
    });
    $('#newUserMessageInput').addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        continueConversation();
      }
    });
    document.querySelectorAll('.copy-answer-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.copyTarget || '');
        if (target && target.textContent.trim() && target.textContent.trim() !== '—') {
          const value = target.textContent.trim();
          window.copyText(value);
          const c = getActive();
          if (c) {
            c.sentReplyDraft = value;
            $('#sentReplyInput').value = value;
            touch(c);
            saveChats();
          }
        }
      });
    });

    // База опыта: сохранить чат и отметить исход
    $('#expSaveBtn').addEventListener('click', expSaveCurrent);
    document.querySelectorAll('#expOutcomeBtns .outcome').forEach((btn) =>
      btn.addEventListener('click', () => expSetOutcome(btn.dataset.outcome)));

    if (chats.length) openChat(chats[0].id);
  }

  window.Assistant = { init, initLibrary };
})();
