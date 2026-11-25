(function (scope) {
  'use strict';

  // The web lesson is a short local practice, never a course-unlock record.
  class FirstLesson {
    constructor(random = Math.random) {
      this.random = random;
      this._state = { phase: 'intro', total: 6, correct: 0, index: 0 };
    }
    get state() { return Object.assign({}, this._state); }
    get prompt() { return this.questions && this.questions[this._state.index]; }
    start() {
      this.examples = new Set();
      this.questions = ['K', 'M', 'K', 'M', 'K', 'M'];
      for (let i = this.questions.length - 1; i > 0; i--) {
        const j = Math.min(i, Math.max(0, Math.floor(this.random() * (i + 1))));
        [this.questions[i], this.questions[j]] = [this.questions[j], this.questions[i]];
      }
      this._state = {
        phase: 'examples', total: 6, correct: 0, index: 0,
        heard: false, answered: false, listens: 0, replayed: 0, feedback: null
      };
    }
    heardExample(symbol) {
      if (this._state.phase === 'examples' && (symbol === 'K' || symbol === 'M')) this.examples.add(symbol);
    }
    get examplesReady() { return this.examples && this.examples.size === 2; }
    beginQuiz() {
      if (this._state.phase === 'examples' && this.examplesReady) this._state.phase = 'quiz';
    }
    heardPrompt() {
      const s = this._state;
      if (s.phase !== 'quiz' || s.answered) return;
      s.heard = true;
      s.listens++;
      if (s.listens === 2) s.replayed++;
    }
    answer(symbol) {
      const s = this._state;
      if (s.phase !== 'quiz' || !s.heard || s.answered || (symbol !== 'K' && symbol !== 'M')) return false;
      s.answered = true;
      s.feedback = { expected: this.prompt, correct: symbol === this.prompt };
      if (s.feedback.correct) s.correct++;
      return true;
    }
    next() {
      const s = this._state;
      if (s.phase !== 'quiz' || !s.answered) return;
      if (s.index + 1 === s.total) { s.phase = 'result'; return; }
      s.index++;
      s.heard = false;
      s.answered = false;
      s.listens = 0;
      s.feedback = null;
    }
  }

  class LessonAudio {
    constructor() { this.context = null; this.generation = 0; }
    stop() {
      this.generation++;
      if (this.oscillator) {
        this.oscillator.onended = null;
        try { this.oscillator.stop(); } catch (e) {}
        this.oscillator.disconnect();
        this.oscillator = null;
      }
      if (this.gain) { this.gain.disconnect(); this.gain = null; }
      if (this.cancel) { this.cancel(); this.cancel = null; }
    }
    async play(symbol) {
      this.stop();
      const generation = this.generation;
      const AC = scope.AudioContext || scope.webkitAudioContext;
      if (!AC) throw new Error('audio-unavailable');
      if (!this.context) {
        this.context = new AC();
        this.context.addEventListener('statechange', () => {
          if (this.context.state !== 'running' && this.oscillator) this.stop();
        });
      }
      const context = this.context;
      if (context.state !== 'running') await context.resume();
      if (generation !== this.generation) return false;
      if (context.state !== 'running') throw new Error('audio-unavailable');
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      this.oscillator = oscillator;
      this.gain = gain;
      oscillator.type = 'sine';
      oscillator.frequency.value = 600;
      gain.gain.value = 0;
      oscillator.connect(gain).connect(context.destination);
      const unit = 1.2 / 20;
      const start = context.currentTime + 0.06;
      let at = start;
      for (const mark of (symbol === 'K' ? '-.-' : '--')) {
        const length = (mark === '-' ? 3 : 1) * unit;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(0.2, at + 0.005);
        gain.gain.setValueAtTime(0.2, at + length - 0.005);
        gain.gain.linearRampToValueAtTime(0, at + length);
        at += length + unit;
      }
      oscillator.start(start);
      return new Promise((resolve) => {
        this.cancel = () => resolve(false);
        oscillator.onended = () => {
          if (generation !== this.generation) return;
          // The audio clock, not a wall-clock delay, proves the sound finished.
          const completed = context.state === 'running';
          this.cancel = null;
          this.stop();
          resolve(completed);
        };
        oscillator.stop(at);
      });
    }
  }

  if (typeof module === 'object' && module.exports) module.exports = { FirstLesson };
  if (!scope.document) return;
  const document = scope.document;
  const card = document.getElementById('firstLesson');
  if (!card) return;
  const $ = (id) => document.getElementById(id);
  const text = (en, zh) => /^zh/i.test(document.documentElement.lang) ? zh : en;
  const model = new FirstLesson();
  const audio = new LessonAudio();
  let playing = false, operation = 0;
  const audioStatus = $('lessonAudioStatus');
  const start = $('lessonStart');
  start.hidden = false;

  function render(focus) {
    const state = model.state;
    for (const phase of ['intro', 'examples', 'quiz', 'result']) {
      $('lesson' + phase[0].toUpperCase() + phase.slice(1)).hidden = state.phase !== phase;
    }
    $('lessonBeginQuiz').disabled = !model.examplesReady || playing;
    $('lessonK').disabled = playing;
    $('lessonM').disabled = playing;
    $('lessonPrompt').disabled = playing;
    $('lessonAnswerK').disabled = playing || !state.heard || state.answered;
    $('lessonAnswerM').disabled = playing || !state.heard || state.answered;
    $('lessonNext').disabled = playing || !state.answered;
    $('lessonProgress').textContent = text('Sound ', '第 ') + (state.index + 1) + text(' of ', ' 题，共 ') + state.total + text('', ' 题');
    $('lessonNext').textContent = state.index + 1 === state.total ? text('See my result', '查看结果') : text('Next sound', '下一个声音');
    const feedback = state.feedback;
    $('lessonFeedback').textContent = feedback
      ? (feedback.correct ? text('Yes — that was ', '答对了，这是 ') : text('That was ', '这是 ')) + feedback.expected + text('. Listen again if you like.', '。你可以再听一次。')
      : text('Listen to the whole sound, then choose K or M.', '听完声音，再选择 K 或 M。');
    $('lessonScore').textContent = text('You identified ', '你答对了 ') + state.correct + text(' of ', ' / ') + state.total + text(' sounds.', ' 题。');
    $('lessonReplays').textContent = state.replayed
      ? text('You replayed ', '其中 ') + state.replayed + text(' sounds before answering. Replays are welcome practice.', ' 题在回答前重听过。重听也是练习的一部分。')
      : text('You answered after one listen to each sound.', '每道题你都在听一遍后作答。');
    if (focus) $(focus).focus({ preventScroll: true });
  }

  function stop(message) {
    operation++;
    const wasPlaying = playing;
    playing = false;
    audio.stop();
    if (wasPlaying && message) audioStatus.textContent = message;
    render();
  }

  async function play(symbol, example) {
    stop();
    document.dispatchEvent(new CustomEvent('morsecq-audio-start', { detail: 'lesson' }));
    const token = ++operation;
    playing = true;
    // Quiz status must never reveal the expected letter before an answer.
    audioStatus.textContent = text('Playing. Listen to the rhythm…', '正在播放，请听节奏……');
    render();
    try {
      const completed = await audio.play(symbol);
      if (token !== operation) return;
      playing = false;
      if (!completed) {
        audioStatus.textContent = text('Playback stopped. Press Play to hear the whole sound.', '播放已停止。请再次播放，听完声音。');
      } else if (example) {
        model.heardExample(symbol);
        audioStatus.textContent = text('You heard ', '你刚听到的是 ') + symbol + (model.examplesReady ? text('. Ready for six short questions.', '。可以开始六道小题了。') : text('. Now listen to the other letter.', '。再听另一个字母。'));
      } else {
        model.heardPrompt();
        audioStatus.textContent = text('Sound finished. Choose K or M.', '播放完毕。请选择 K 或 M。');
      }
    } catch (e) {
      if (token !== operation) return;
      playing = false;
      audio.stop();
      audioStatus.textContent = text('Audio could not start. Check browser sound settings and try again, or use the app.', '无法播放声音。请检查浏览器声音设置后重试，或使用应用。');
    }
    render();
    if (example && model.examples && model.examples.has(symbol)) {
      $(model.examplesReady ? 'lessonBeginQuiz' : symbol === 'K' ? 'lessonM' : 'lessonK').focus({ preventScroll: true });
    } else if (!playing && !example && model.state.heard && !model.state.answered) {
      $('lessonAnswerK').focus({ preventScroll: true });
    }
  }

  function restart() { stop(); model.start(); audioStatus.textContent = ''; render('lessonExamplesTitle'); }
  start.addEventListener('click', restart);
  $('lessonRestart').addEventListener('click', restart);
  $('lessonK').addEventListener('click', () => play('K', true));
  $('lessonM').addEventListener('click', () => play('M', true));
  $('lessonBeginQuiz').addEventListener('click', () => { stop(); model.beginQuiz(); audioStatus.textContent = ''; render('lessonQuizTitle'); });
  $('lessonPrompt').addEventListener('click', () => play(model.prompt, false));
  for (const symbol of ['K', 'M']) {
    $('lessonAnswer' + symbol).addEventListener('click', () => {
      if (model.answer(symbol)) { render(); $('lessonNext').focus({ preventScroll: true }); }
    });
  }
  $('lessonNext').addEventListener('click', () => {
    stop(); model.next(); audioStatus.textContent = '';
    render(model.state.phase === 'result' ? 'lessonResultTitle' : 'lessonPrompt');
  });
  document.addEventListener('morsecq-audio-start', (event) => {
    if (event.detail !== 'lesson') stop(text('Playback stopped while the other player is in use.', '使用另一个播放器时，本课播放已停止。'));
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(text('Playback paused when you left the page. Play again when ready.', '离开页面后已停止播放。准备好后可重新播放。'));
  });
  scope.addEventListener('pagehide', () => stop());
  render();
})(typeof window === 'undefined' ? globalThis : window);
