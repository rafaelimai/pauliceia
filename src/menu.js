function setupMenu(clearKeys) {
  const get = id => document.getElementById(id);
  const menu = get('menu'), game = get('game'), choices = get('choices');
  const buttons = [...choices.querySelectorAll('button')];
  let origin = get('play'), started = false;
  const hint = get('hint').innerHTML;

  function show(panel) {
    for (const page of [choices, get('settings'), get('bindings')]) {
      page.hidden = page !== panel;
    }
    get('hint').innerHTML = panel === choices ? hint : '<kbd>Esc</kbd> Voltar';
    (panel === choices ? origin : panel.querySelector('input,button')).focus();
  }

  function play() {
    started = true;
    menu.hidden = true;
    game.hidden = false;
    get('screen').focus({preventScroll:true});
    window.scrollTo(0, 0);
  }

  function pause() {
    clearKeys();
    game.hidden = true;
    menu.hidden = false;
    origin = get('play');
    origin.textContent = 'Continuar';
    show(choices);
  }

  const panel = get('panel');
  function togglePanel() {
    if (panel.open) {
      panel.close();
      get('screen').focus();
    } else {
      clearKeys();
      panel.showModal();
    }
  }
  get('tools').onclick = get('closePanel').onclick = togglePanel;
  panel.oncancel = e => { e.preventDefault(); togglePanel(); };
  get('play').onclick = play;
  get('pause').onclick = pause;
  get('configure').onclick = () => {
    origin = get('configure');
    get('amount').value = get('density').value;
    get('startTime').value = formatHour(+get('hour').value);
    show(get('settings'));
  };
  get('density').oninput = e => get('amount').value = e.target.value;
  get('hour').addEventListener('input', e => get('startTime').value = formatHour(+e.target.value));
  get('controls').onclick = () => {
    origin = get('controls');
    show(get('bindings'));
  };
  get('settingsBack').onclick = get('bindingsBack').onclick = () => show(choices);
  for (const button of buttons) {
    button.onpointerenter = () => button.focus({preventScroll:true});
  }
  window.addEventListener('keydown', e => {
    if (menu.hidden && e.key === 'p' && !e.repeat && !e.target.matches('input,select')) togglePanel();
    if (panel.open) return;
    if (e.key === 'Escape') {
      if (e.repeat) return;
      if (menu.hidden) pause();
      else if (choices.hidden) show(choices);
      else if (started) play();
    } else if (!menu.hidden && !choices.hidden) {
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (step) {
        e.preventDefault();
        const index = buttons.indexOf(document.activeElement);
        buttons[(index + step + buttons.length) % buttons.length].focus();
      } else if (e.key === 'Enter' && !buttons.includes(document.activeElement)) {
        play();
      }
    }
  });
  show(choices);
  return {get paused() { return !menu.hidden || panel.open; }};
}

function formatHour(hour) {
  return [Math.floor(hour), Math.floor(hour % 1 * 60)].map(n => String(n).padStart(2,'0')).join(':');
}
