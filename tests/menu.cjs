const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html', 'utf8');
const elements = {};
const listeners = {};
const document = {getElementById: id => elements[id]};
for (const [,tag,id] of html.matchAll(/<([^<>]*?)id="([^"]+)"[^>]*>/g)) {
  assert(!elements[id], id);
  elements[id] = {
    focus() { document.activeElement = this; },
    addEventListener(name, fn) { this[name] = fn; }
  };
}
const window = {
  addEventListener(name, fn) { listeners[name] = fn; },
  scrollTo() {}
};
const {choices,play,configure,controls,settings,bindings,game,menu,hour,density} = elements;
choices.querySelectorAll = () => [play,configure,controls];
settings.querySelector = () => density;
bindings.querySelector = () => elements.bindingsBack;
game.hidden = true;
hour.value = '8.5';
const context = {document, window};
vm.runInNewContext(fs.readFileSync('src/menu.js','utf8'), context);
let cleared = 0;
const state = context.setupMenu(() => cleared++);
const press = key => listeners.keydown({key,preventDefault(){}});
assert(state.paused && game.hidden);
assert.equal(document.activeElement, play);
press('ArrowUp');
assert.equal(document.activeElement, controls);
controls.onclick();
assert(!bindings.hidden && settings.hidden);
press('Escape');
press('ArrowUp');
assert.equal(document.activeElement, configure);
configure.onclick();
assert(!settings.hidden && bindings.hidden);
assert.equal(elements.startTime.value, '08:30');
hour.value = '13.25';
hour.input({target:hour});
assert.equal(elements.startTime.value, '13:15');
density.value = '50';
density.oninput({target:density});
assert.equal(elements.amount.value, '50');
elements.settingsBack.onclick();
play.onclick();
assert(!state.paused && menu.hidden && !game.hidden);
press('Escape');
assert(state.paused && game.hidden);
assert.equal(cleared, 1);
assert.equal(play.textContent, 'Continuar');
configure.onclick();
assert.equal(elements.startTime.value, '13:15');
press('Escape');
assert(state.paused);
press('Escape');
assert(!state.paused);
console.log('Menu OK');
const {panel, tools, closePanel} = elements;
panel.showModal = () => panel.open = true;
panel.close = () => panel.open = false;
const toggle = () => listeners.keydown({key:'p',target:{matches:()=>false}});
toggle();
assert(panel.open && state.paused);
assert.equal(cleared, 2);
toggle();
assert(!panel.open && !state.paused);
tools.onclick();
panel.oncancel({preventDefault(){}});
assert(!state.paused);
tools.onclick();
closePanel.onclick();
assert(!state.paused);
press('Escape');
toggle();
assert(!panel.open && state.paused);
