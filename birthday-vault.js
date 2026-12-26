(() => {
  "use strict";

  const runKey = "pixel-planet.birthday-vault.run.v1";
  const settingsKey = "pixel-planet.birthday-vault.settings.v1";
  const defaultNote = "I love the way you take a little idea and build a whole world around it. Keep making things, asking big questions and laughing so hard you have to stop for a breath.\n\nI’m so proud of you. Love you heaps.\nMum xx";
  const stamps = {
    cake: { name: "Cake", icon: "🎂", digit: "7" },
    star: { name: "Star", icon: "⭐", digit: "2" },
    rocket: { name: "Rocket", icon: "🚀", digit: "6" },
    balloon: { name: "Balloon", icon: "🎈", digit: "4" }
  };
  const vaultOrder = [stamps.balloon, stamps.star, stamps.cake, stamps.rocket];
  const symbolIcons = {
    Cake: "🎂", Balloon: "🎈", Gift: "🎁", Planet: "🪐", Star: "⭐", Rocket: "🚀", Comet: "☄️"
  };
  const patterns = [
    { sequence: ["Cake", "Balloon", "Gift", "Cake", "Balloon"], choices: ["Balloon", "Gift", "Cake"], answer: "Gift" },
    { sequence: ["Planet", "Planet", "Star", "Planet", "Planet"], choices: ["Planet", "Rocket", "Star"], answer: "Star" },
    { sequence: ["Rocket", "Comet", "Comet", "Rocket", "Comet"], choices: ["Comet", "Rocket", "Planet"], answer: "Comet" }
  ];
  const riddles = [
    { text: "I carry astronauts up from Earth. At launch I roar and leave a cloud of smoke. What am I?", clue: "Think of what counts down from ten before lifting off.", answers: ["rocket", "a rocket", "spaceship", "a spaceship", "space shuttle"] },
    { text: "I can be full without eating. I light up the night and seem to change shape through the month. What am I?", clue: "Astronauts have left footprints on me.", answers: ["moon", "the moon"] },
    { text: "There’s a tiny flame on my head. Make a wish before you blow me out. What am I?", clue: "You might have a few of me on top of your birthday cake.", answers: ["candle", "a candle", "candles", "birthday candle", "birthday candles"] }
  ];
  const locks = [
    { title: "The Number Lock", prompt: "Each number stands for a letter. Put the letters together to read two words.", stamp: stamps.cake,
      hints: ["A is the first letter of the alphabet, so A = 1. B = 2 and C = 3.", "Use this alphabet key to look up each number."], reward: "Birthday fact. If your birthday is today, this is the oldest you’ve ever been and the youngest you’ll ever be again." },
    { title: "The Mirror Lock", prompt: "The vault wrote this message backwards. Can you read it the right way round?", stamp: stamps.star,
      hints: ["Start on the right and read one letter at a time, moving left.", "The first two words are CAKE IS."], reward: "The vault’s official opinion on cake has been entered into the record." },
    { title: "The Pattern Lock", prompt: "Choose the next symbol in each row. You can change your picks before checking.", stamp: stamps.rocket,
      hints: ["Find the first group of three symbols in each row. That whole group repeats.", "In the first row, the gift always comes after the balloon."], reward: "Three patterns cracked. The last two locks are listening." },
    { title: "The Riddle Lock", prompt: "Solve all three riddles. Each one has a little extra clue if you get stuck.", stamp: stamps.balloon,
      hints: ["Look for one word per clue. The first two answers are things you’d find in a space adventure.", "The last answer belongs on a birthday cake."], reward: "You’ve got all four clue pieces. Time to open the vault." },
    { title: "The Vault", prompt: "Match each symbol below to its clue piece. Enter the four numbers in this order.",
      hints: ["Look at your clue pieces. The symbol tells you which number to use.", "Start with the balloon. Its number is 4."] }
  ];

  const view = document.getElementById("view");
  const clock = document.getElementById("clock");
  const soundButton = document.getElementById("sound");
  const timerButton = document.getElementById("timer");
  const restartButton = document.getElementById("reset");
  const noteInput = document.getElementById("birthday-note");

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  }

  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { return false; }
  }

  function newRun() {
    return { phase: "intro", solved: 0, elapsed: 0, riddleOpenedAt: 0 };
  }

  const savedRun = read(runKey);
  const savedSettings = read(settingsKey);
  const settings = {
    sound: savedSettings?.sound === true,
    timer: savedSettings?.timer === true,
    best: Number.isFinite(savedSettings?.best) && savedSettings.best > 0 ? savedSettings.best : null,
    note: typeof savedSettings?.note === "string" ? savedSettings.note.slice(0, 700) : ""
  };
  const validSolved = Number.isInteger(savedRun?.solved) && savedRun.solved >= 0 && savedRun.solved <= locks.length;
  let run = validSolved ? {
    phase: savedRun.solved === locks.length ? "finish" :
      (savedRun.phase === "reward" && savedRun.solved > 0 ? "reward" : (savedRun.phase === "intro" ? "intro" : "play")),
    solved: savedRun.solved,
    elapsed: Number.isFinite(savedRun.elapsed) ? Math.max(0, savedRun.elapsed) : 0,
    riddleOpenedAt: Number.isFinite(savedRun.riddleOpenedAt) ? savedRun.riddleOpenedAt : 0
  } : newRun();
  let tickFrom = null;
  let hintTimer;
  let audioContext;

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function template(id) {
    return document.getElementById(id).content.cloneNode(true);
  }

  function action(text, handler) {
    const button = node("button", "button", text);
    button.type = "button";
    button.addEventListener("click", handler);
    return button;
  }

  function currentTime() {
    return run.elapsed + (tickFrom === null ? 0 : performance.now() - tickFrom);
  }

  function stopClock() {
    run.elapsed = currentTime();
    tickFrom = null;
  }

  function syncClock() {
    if (run.phase === "play" && !document.hidden) {
      if (tickFrom === null) tickFrom = performance.now();
    } else {
      stopClock();
    }
  }

  function timeLabel(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }

  function saveRun() {
    write(runKey, { ...run, elapsed: currentTime() });
  }

  function updateClock() {
    clock.hidden = !settings.timer || run.phase === "intro";
    clock.textContent = timeLabel(currentTime());
  }

  function setControls() {
    soundButton.textContent = settings.sound ? "Sound on" : "Sound off";
    soundButton.setAttribute("aria-pressed", String(settings.sound));
    timerButton.textContent = settings.timer ? "Timer on" : "Timer off";
    timerButton.setAttribute("aria-pressed", String(settings.timer));
    restartButton.hidden = run.phase === "intro" || run.phase === "finish";
    updateClock();
  }

  function sound(kind) {
    if (!settings.sound) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audioContext ||= new Audio();
      if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
      const start = audioContext.currentTime;
      const length = kind === "vault" ? .45 : .17;
      const tone = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      tone.type = kind === "miss" ? "triangle" : "sine";
      tone.frequency.setValueAtTime(kind === "miss" ? 220 : 430, start);
      tone.frequency.exponentialRampToValueAtTime(kind === "miss" ? 95 : (kind === "vault" ? 750 : 620), start + length * .68);
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.linearRampToValueAtTime(.14, start + .02);
      envelope.gain.exponentialRampToValueAtTime(.001, start + length);
      tone.connect(envelope).connect(audioContext.destination);
      tone.start(start);
      tone.stop(start + length);
    } catch { /* The vault is fully playable in silence. */ }
  }

  function begin() {
    stopClock();
    run = { ...newRun(), phase: "play" };
    syncClock();
    saveRun();
    sound("lock");
    render(true);
  }

  function unlock() {
    stopClock();
    run.solved += 1;
    if (run.solved === locks.length) {
      run.phase = "finish";
      if (run.elapsed > 0 && (settings.best === null || run.elapsed < settings.best)) {
        settings.best = run.elapsed;
        write(settingsKey, settings);
      }
    } else {
      run.phase = "reward";
    }
    saveRun();
    sound(run.phase === "finish" ? "vault" : "lock");
    render(true);
    if (run.phase === "finish") confetti();
  }

  function nextLock() {
    run.phase = "play";
    if (run.solved === 3 && !run.riddleOpenedAt) run.riddleOpenedAt = Date.now();
    syncClock();
    saveRun();
    render(true);
  }

  function fragment(stamp) {
    if (!stamp) {
      const empty = node("li", "fragment empty", "?");
      empty.setAttribute("aria-label", "Clue not collected yet");
      return empty;
    }
    const item = node("li", "fragment", `${stamp.icon} ${stamp.digit}`);
    item.setAttribute("aria-label", `${stamp.name}, number ${stamp.digit}`);
    return item;
  }

  function renderProgress(board) {
    const trail = board.querySelector(".lock-list");
    const clues = board.querySelector(".progress-panel .clue-list");
    const assembling = run.phase === "play" && run.solved === locks.length - 1;
    board.querySelector("#clues-title").hidden = assembling;
    clues.hidden = assembling;
    locks.forEach((lock, index) => {
      const solved = index < run.solved;
      const active = run.phase === "play" && index === run.solved;
      const item = node("li", solved ? "done" : (active ? "active" : ""));
      const number = node("span", "lock-number", solved ? "✓" : String(index + 1));
      number.setAttribute("aria-hidden", "true");
      if (active) item.setAttribute("aria-current", "step");
      if (solved) item.setAttribute("aria-label", `${lock.title}, open`);
      item.append(number, node("span", "", lock.title));
      trail.append(item);
      if (!assembling && lock.stamp) clues.append(fragment(solved ? lock.stamp : null));
    });
  }

  function field(labelText, name, options = {}) {
    const label = node("label", "answer-field");
    const input = node("input");
    input.name = name;
    input.type = "text";
    input.maxLength = options.maxLength || 80;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.placeholder = options.placeholder || "";
    if (options.inputMode) input.inputMode = options.inputMode;
    label.append(node("span", "", labelText), input);
    input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
    return { label, input };
  }

  function clean(text) {
    return text.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function checkField(input, answers) {
    if (!input.value.trim()) {
      input.setAttribute("aria-invalid", "true");
      return "Type an answer to try the lock.";
    }
    if (!answers.some((answer) => clean(answer) === clean(input.value))) {
      input.setAttribute("aria-invalid", "true");
      return "That didn’t quite fit. Try another answer or grab a hint.";
    }
    return "";
  }

  function numberPuzzle(form) {
    const board = node("div", "number-code");
    board.setAttribute("role", "group");
    board.setAttribute("aria-label", "Two words written in numbers");
    [[8, 1, 16, 16, 25], [2, 9, 18, 20, 8, 4, 1, 25]].forEach((numbers) => {
      const word = node("div", "number-word");
      numbers.forEach((number) => word.append(node("span", "", number)));
      board.append(word);
    });
    const answer = field("What does it say?", "number-answer", { placeholder: "Type the two words" });
    form.append(board, answer.label);
    return () => checkField(answer.input, ["Happy Birthday"]);
  }

  function mirrorPuzzle(form) {
    const message = "CAKE IS A FOOD GROUP";
    form.append(node("p", "mirror-code", Array.from(message).reverse().join("")));
    const answer = field("Read the message forwards", "mirror-answer", { placeholder: "Type the sentence" });
    form.append(answer.label);
    return () => checkField(answer.input, [message]);
  }

  function symbol(name) {
    const item = node("span", "", symbolIcons[name]);
    item.setAttribute("role", "img");
    item.setAttribute("aria-label", name);
    return item;
  }

  function patternPuzzle(form) {
    const rows = patterns.map((pattern, index) => {
      const row = node("fieldset", "pattern-row");
      const line = node("div", "pattern-line");
      const gap = node("span", "empty-symbol", "?");
      gap.setAttribute("aria-label", "Missing symbol");
      const options = node("div", "pattern-options");
      options.setAttribute("role", "group");
      options.setAttribute("aria-label", `Choose the last symbol in row ${index + 1}`);
      let choice = "";
      const buttons = pattern.choices.map((name) => {
        const button = node("button", "", symbolIcons[name]);
        button.type = "button";
        button.setAttribute("aria-label", name);
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => {
          choice = name;
          gap.textContent = symbolIcons[name];
          gap.setAttribute("aria-label", name);
          row.removeAttribute("aria-invalid");
          buttons.forEach((option) => option.setAttribute("aria-pressed", String(option === button)));
        });
        options.append(button);
        return button;
      });
      line.append(...pattern.sequence.map(symbol), gap);
      row.append(node("legend", "", `Row ${index + 1}`), line, options);
      form.append(row);
      return { row, isCorrect: () => choice === pattern.answer, isAnswered: () => choice !== "" };
    });
    return () => {
      const incorrect = rows.findIndex((item) => !item.isCorrect());
      if (incorrect < 0) return "";
      rows[incorrect].row.setAttribute("aria-invalid", "true");
      return rows[incorrect].isAnswered() ? `Have another look at row ${incorrect + 1}.` : `Choose a symbol for row ${incorrect + 1}.`;
    };
  }

  function riddlePuzzle(form) {
    if (!run.riddleOpenedAt) {
      run.riddleOpenedAt = Date.now();
      saveRun();
    }
    const extraHints = [];
    const inputs = riddles.map((riddle, index) => {
      const group = node("fieldset", "riddle");
      const answer = field("Your answer", `riddle-${index + 1}`);
      const details = node("details");
      details.hidden = true;
      details.append(node("summary", "", "Show extra clue"), node("p", "", riddle.clue));
      extraHints.push(details);
      group.append(node("legend", "", `Riddle ${index + 1}`), node("p", "", riddle.text), answer.label, details);
      form.append(group);
      return answer.input;
    });
    const revealClues = () => extraHints.forEach((details) => { details.hidden = false; });
    const wait = 30000 - (Date.now() - run.riddleOpenedAt);
    if (wait <= 0) revealClues();
    else hintTimer = window.setTimeout(revealClues, wait);
    return () => {
      const incorrect = inputs.findIndex((input, index) => !riddles[index].answers.some((answer) => clean(input.value) === clean(answer)));
      if (incorrect < 0) return "";
      inputs[incorrect].setAttribute("aria-invalid", "true");
      return inputs[incorrect].value.trim() ? `Take another look at riddle ${incorrect + 1}.` : `Add an answer for riddle ${incorrect + 1}.`;
    };
  }

  function vaultPuzzle(form) {
    const clues = node("ul", "clue-list vault-clues");
    clues.setAttribute("aria-label", "Your collected clue pieces");
    locks.slice(0, -1).forEach((lock) => clues.append(fragment(lock.stamp)));
    const order = node("ol", "vault-order");
    order.setAttribute("aria-label", "Order of the clue pieces");
    vaultOrder.forEach((stamp) => {
      const item = node("li", "", `${stamp.icon} ${stamp.name}`);
      order.append(item);
    });
    const answer = field("Vault code", "vault-code", { maxLength: 4, inputMode: "none", placeholder: "••••" });
    answer.label.classList.add("code-entry");
    answer.input.addEventListener("input", () => { answer.input.value = answer.input.value.replace(/[^0-9]/g, ""); });
    const keypad = node("div", "keypad");
    keypad.setAttribute("role", "group");
    keypad.setAttribute("aria-label", "Vault keypad");
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "erase"].forEach((key) => {
      const button = node("button", "", key === "erase" ? "⌫" : key);
      button.type = "button";
      button.dataset.key = key;
      if (key === "erase") button.setAttribute("aria-label", "Erase last digit");
      button.addEventListener("click", () => {
        answer.input.value = key === "erase" ? answer.input.value.slice(0, -1) : (answer.input.value + key).slice(0, 4);
        answer.input.removeAttribute("aria-invalid");
      });
      keypad.append(button);
    });
    form.append(clues, order, answer.label, keypad);
    return () => checkField(answer.input, [vaultOrder.map((stamp) => stamp.digit).join("")]);
  }

  const puzzles = [numberPuzzle, mirrorPuzzle, patternPuzzle, riddlePuzzle, vaultPuzzle];

  function connectHints(form, lockIndex) {
    let hintIndex = 0;
    const button = form.querySelector(".hint-button");
    const hint = form.querySelector(".hint");
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      const hints = locks[lockIndex].hints;
      if (hintIndex === hints.length) {
        hint.hidden = true;
        hintIndex = 0;
        button.textContent = "Get a hint";
        button.setAttribute("aria-expanded", "false");
        return;
      }
      hint.textContent = hints[hintIndex++];
      if (lockIndex === 0 && hintIndex === hints.length) {
        const key = node("ul", "alphabet");
        for (const [index, letter] of Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ").entries()) key.append(node("li", "", `${letter}=${index + 1}`));
        hint.append(key);
      }
      hint.hidden = false;
      button.textContent = hintIndex === hints.length ? "Hide hint" : "Another hint";
      button.setAttribute("aria-expanded", "true");
    });
  }

  function renderBoard() {
    const board = template("board");
    const reward = run.phase === "reward";
    const index = reward ? run.solved - 1 : run.solved;
    const lock = locks[index];
    board.querySelector(".step-label").textContent = `Lock ${index + 1} of ${locks.length}`;
    board.querySelector("#puzzle-title").textContent = reward ? "Lock open!" : lock.title;
    board.querySelector(".instruction").textContent = reward ? `You found the ${lock.stamp.name.toLowerCase()} clue.` : lock.prompt;
    const body = board.querySelector(".puzzle-body");
    if (reward) {
      const prize = node("div", "reward");
      const piece = node("span", "fragment", `${lock.stamp.icon} ${lock.stamp.digit}`);
      piece.setAttribute("aria-label", `${lock.stamp.name}, number ${lock.stamp.digit}`);
      prize.append(piece, node("p", "", lock.reward), action(run.solved === 4 ? "Go to the vault →" : "Open the next lock →", nextLock));
      body.append(prize);
    } else {
      const form = node("form");
      const validate = puzzles[index](form);
      form.append(template("answer-actions"));
      if (index === 4) form.querySelector(".check").textContent = "Unlock the vault";
      connectHints(form, index);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const problem = validate();
        if (!problem) { unlock(); return; }
        form.querySelector(".feedback").textContent = problem;
        sound("miss");
      });
      body.append(form);
    }
    renderProgress(board);
    view.replaceChildren(board);
  }

  function render(focus = false) {
    clearTimeout(hintTimer);
    if (run.phase === "intro") {
      view.replaceChildren(template("intro"));
      view.querySelector(".start").addEventListener("click", begin);
    } else if (run.phase === "finish") {
      view.replaceChildren(template("finish"));
      view.querySelector(".letter-body").textContent = settings.note || defaultNote;
      view.querySelector(".replay").addEventListener("click", begin);
      const time = view.querySelector(".finish-time");
      time.hidden = !settings.timer;
      time.textContent = `Your time ${timeLabel(run.elapsed)} · Best ${timeLabel(settings.best ?? run.elapsed)}`;
    } else {
      renderBoard();
    }
    setControls();
    if (focus) {
      window.scrollTo(0, 0);
      view.querySelector("h1[tabindex], .start")?.focus({ preventScroll: true });
    }
  }

  function confetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = node("div", "confetti");
    layer.setAttribute("aria-hidden", "true");
    const colors = ["#ffb547", "#ff827a", "#8c69e1", "#42a77a", "#ed5b9b"];
    for (let index = 0; index < 36; index += 1) {
      const piece = node("i");
      piece.style.setProperty("--x", `${Math.random() * 100}%`);
      piece.style.setProperty("--delay", `${Math.random() * .55}s`);
      piece.style.setProperty("--drift", `${Math.round(Math.random() * 150 - 75)}px`);
      piece.style.setProperty("--color", colors[index % colors.length]);
      layer.append(piece);
    }
    document.body.append(layer);
    window.setTimeout(() => layer.remove(), 3300);
  }

  soundButton.addEventListener("click", () => {
    settings.sound = !settings.sound;
    write(settingsKey, settings);
    setControls();
    sound("lock");
  });
  timerButton.addEventListener("click", () => {
    settings.timer = !settings.timer;
    write(settingsKey, settings);
    if (run.phase === "finish") render();
    else setControls();
  });
  restartButton.addEventListener("click", () => {
    if (!window.confirm("Start a new run from the first lock?")) return;
    begin();
  });

  noteInput.value = settings.note || defaultNote;
  document.getElementById("note-form").addEventListener("submit", (event) => {
    event.preventDefault();
    settings.note = noteInput.value.trim();
    const saved = write(settingsKey, settings);
    document.getElementById("note-status").textContent = saved ? "Birthday message saved." : "This browser couldn’t keep the message after closing the page.";
    if (run.phase === "finish") view.querySelector(".letter-body").textContent = settings.note || defaultNote;
  });

  document.addEventListener("visibilitychange", () => { syncClock(); saveRun(); updateClock(); });
  window.addEventListener("pagehide", () => { stopClock(); saveRun(); });
  window.addEventListener("pageshow", syncClock);
  window.setInterval(updateClock, 500);
  window.setInterval(() => { if (tickFrom !== null) saveRun(); }, 5000);
  syncClock();
  render();
})();
