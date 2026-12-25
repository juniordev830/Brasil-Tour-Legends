const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const {test} = require('node:test');
const assert = require('node:assert/strict');

test('contexto 3D perdido cancela a animação e mantém a interface tática', () => {
  const handlers = new Map();
  const elements = new Map();
  const frames = new Map();
  let nextId = 0;
  let glCalls = 0;
  const gl = new Proxy({}, {
    get(_, name) {
      if (name === 'getAttribLocation') return () => 0;
      if (['getShaderParameter', 'getProgramParameter', 'createShader', 'createProgram',
           'createBuffer', 'getUniformLocation'].includes(name)) return () => ({});
      return () => { glCalls += 1; };
    },
  });
  const document = {querySelector(selector) {
    if (!elements.has(selector)) elements.set(selector, {
      textContent: '', hidden: false, classList: {remove() {}},
      getContext: () => gl, setAttribute() {},
      getBoundingClientRect: () => ({width: 390, height: 240}),
      addEventListener: (name, listener) => handlers.set(selector + ':' + name, listener),
    });
    return elements.get(selector);
  }};
  const requestAnimationFrame = callback => {
    frames.set(++nextId, callback);
    return nextId;
  };
  const cancelAnimationFrame = id => frames.delete(id);
  const window = {
    matchMedia: () => ({matches: false}),
    addEventListener: (type, handler) => handlers.set('window:' + type, handler),
    requestAnimationFrame, cancelAnimationFrame,
  };
  runInNewContext(readFileSync(join(__dirname, 'scene.js'), 'utf8'),
    {document, window, requestAnimationFrame, cancelAnimationFrame});
  assert.equal(frames.size, 1);

  handlers.get('#race-scene:webglcontextlost')({preventDefault() {}});
  assert.equal(frames.size, 0, 'a cena indisponível não pode continuar agendando frames');
  assert.ok(elements.get('.scene-tools').hidden);
  assert.match(elements.get('#scene-error').textContent, /Recarregue/);
  const callsAfterLoss = glCalls;
  handlers.get('window:resize')();
  window.raceScene.update({terrain:'flat', stage:1, sector:2, effort:'steady', riders:[]});
  assert.equal(glCalls, callsAfterLoss, 'não tentar usar o WebGL interrompido');
  assert.equal(frames.size, 0);
});
