(() => {
  const canvas = document.querySelector("#race-scene");
  const sceneLabel = document.querySelector("#scene-label");
  const sceneError = document.querySelector("#scene-error");
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  let rendererActive = true;
  let frameId = null;

  function showError(message) {
    // The tactical game does not depend on this renderer. Never keep using
    // unavailable GL resources or burning frames while showing the fallback.
    rendererActive = false;
    if (frameId !== null) window.cancelAnimationFrame(frameId);
    frameId = null;
    document.querySelector(".scene-tools").hidden = true;
    sceneError.textContent = message;
    sceneError.classList.remove("hidden");
  }

  if (!gl) {
    showError("WebGL 2 não está disponível neste navegador. A corrida continua jogável.");
    return;
  }

  const vertexSource = `#version 300 es
    in vec3 aPosition;
    in vec3 aColor;
    uniform mat4 uViewProjection;
    out vec3 vColor;
    void main() {
      gl_Position = uViewProjection * vec4(aPosition, 1.0);
      vColor = aColor;
    }`;
  const fragmentSource = `#version 300 es
    precision mediump float;
    in vec3 vColor;
    out vec4 outColor;
    void main() {
      outColor = vec4(vColor, 1.0);
    }`;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    if (!shader) {
      showError("Não foi possível iniciar o renderizador 3D.");
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader) || "Falha ao compilar o cenário 3D.";
      gl.deleteShader(shader);
      showError(message);
      return null;
    }
    return shader;
  }

  const vertexShader = compileShader(gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    return;
  }

  const program = gl.createProgram();
  if (!program) {
    showError("Não foi possível criar o programa do cenário 3D.");
    return;
  }
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) || "Falha ao conectar o renderizador 3D.";
    gl.deleteProgram(program);
    showError(message);
    return;
  }

  const positionAttribute = gl.getAttribLocation(program, "aPosition");
  const colorAttribute = gl.getAttribLocation(program, "aColor");
  const viewProjectionUniform = gl.getUniformLocation(program, "uViewProjection");
  const trianglesBuffer = gl.createBuffer();
  const riderTrianglesBuffer = gl.createBuffer();
  const riderLinesBuffer = gl.createBuffer();
  if (positionAttribute < 0 || colorAttribute < 0 || !viewProjectionUniform ||
      !trianglesBuffer || !riderTrianglesBuffer || !riderLinesBuffer) {
    showError("O navegador não conseguiu preparar os recursos do cenário 3D.");
    return;
  }

  const terrainNames = {
    flat: "PLANO",
    hilly: "ONDULADO",
    mountain: "MONTANHA",
    tt: "CONTRARRELÓGIO"
  };
  const rivalColors = [
    [0.92, 0.30, 0.22],
    [0.19, 0.48, 0.82],
    [0.89, 0.86, 0.76],
    [0.81, 0.38, 0.72],
    [0.18, 0.72, 0.62]
  ];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = {
    terrain: "flat",
    stage: -1,
    sector: 0,
    effort: "steady",
    rearView: false,
    curve: 1.2,
    phase: 0,
    staticBuffer: null,
    staticVertexCount: 0,
    dirty: true
  };
  const rearViewButton = document.querySelector("#rear-view-button");
  const nearbyRiders = document.querySelector("#nearby-riders");
  const sceneViewLabel = document.querySelector("#scene-view-label");

  function color(rgb, factor = 1) {
    return [rgb[0] * factor, rgb[1] * factor, rgb[2] * factor];
  }

  function vertex(target, point, rgb) {
    target.push(point[0], point[1], point[2], rgb[0], rgb[1], rgb[2]);
  }

  function triangle(target, a, b, c, rgb) {
    vertex(target, a, rgb);
    vertex(target, b, rgb);
    vertex(target, c, rgb);
  }

  function quad(target, a, b, c, d, rgb) {
    triangle(target, a, b, c, rgb);
    triangle(target, a, c, d, rgb);
  }

  function box(target, x, y, z, width, height, depth, rgb) {
    const x0 = x - width / 2;
    const x1 = x + width / 2;
    const y0 = y;
    const y1 = y + height;
    const z0 = z - depth / 2;
    const z1 = z + depth / 2;
    const p = [
      [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
      [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]
    ];
    quad(target, p[0], p[1], p[2], p[3], color(rgb, 0.78));
    quad(target, p[5], p[4], p[7], p[6], color(rgb, 1.08));
    quad(target, p[4], p[0], p[3], p[7], color(rgb, 0.9));
    quad(target, p[1], p[5], p[6], p[2], color(rgb, 1.12));
    quad(target, p[3], p[2], p[6], p[7], color(rgb, 1.2));
    quad(target, p[4], p[5], p[1], p[0], color(rgb, 0.65));
  }

  function cone(target, x, y, z, radius, height, rgb, sides = 7) {
    const tip = [x, y + height, z];
    for (let side = 0; side < sides; side += 1) {
      const a = (side / sides) * Math.PI * 2;
      const b = ((side + 1) / sides) * Math.PI * 2;
      const first = [x + Math.cos(a) * radius, y, z + Math.sin(a) * radius];
      const second = [x + Math.cos(b) * radius, y, z + Math.sin(b) * radius];
      triangle(target, first, second, tip, color(rgb, side % 2 ? 0.9 : 1.1));
    }
  }

  function tree(target, x, z, size, foliage) {
    box(target, x, 0, z, size * 0.13, size * 0.58, size * 0.13, [0.33, 0.23, 0.16]);
    cone(target, x, size * 0.28, z, size * 0.35, size * 0.6, foliage);
    cone(target, x, size * 0.55, z, size * 0.28, size * 0.57, color(foliage, 0.92));
    cone(target, x, size * 0.8, z, size * 0.2, size * 0.48, color(foliage, 1.08));
  }

  function mountain(target, x, z, width, height, snow) {
    const left = [x - width / 2, 0, z];
    const right = [x + width / 2, 0, z];
    const rear = [x, 0, z - width * 0.32];
    const peak = [x + width * 0.06, height, z - width * 0.1];
    triangle(target, left, rear, peak, [0.31, 0.43, 0.41]);
    triangle(target, rear, right, peak, [0.39, 0.53, 0.49]);
    triangle(target, right, left, peak, [0.25, 0.36, 0.35]);
    if (snow) {
      const capLeft = [x - width * 0.13, height * 0.69, z - width * 0.06];
      const capRight = [x + width * 0.2, height * 0.68, z - width * 0.06];
      const capPeak = [peak[0], height, peak[2]];
      triangle(target, capLeft, capPeak, capRight, [0.84, 0.89, 0.86]);
    }
  }

  function randomUnit(seed) {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  function roadCenter(z, curve, phase) {
    return Math.sin(z * 0.018 + phase) * curve +
      Math.sin(z * 0.043 + phase * 0.7) * curve * 0.22;
  }

  function playerPosition() {
    return 5 - Math.min(scene.sector, 4) * 11;
  }

  function buildLandscape() {
    const data = [];
    const mountainStage = scene.terrain === "mountain";
    const rolling = scene.terrain === "hilly";
    const foliage = mountainStage ? [0.17, 0.38, 0.27] : [0.23, 0.46, 0.26];
    const ground = mountainStage ? [0.35, 0.44, 0.3] : rolling ? [0.42, 0.52, 0.31] : [0.45, 0.56, 0.34];
    const peakHeight = mountainStage ? 46 : rolling ? 22 : 11;
    const curve = mountainStage ? 4.2 : rolling ? 3.1 : 1.55;
    const progress = Math.min(scene.sector, 4);
    const playerZ = playerPosition();
    const nearZ = playerZ + (scene.rearView ? 76 : 24);
    const farZ = playerZ - (72 + progress * 44);
    scene.curve = curve;
    scene.phase = randomUnit(scene.stage + 1) * Math.PI * 2;

    quad(data, [-140, -0.16, nearZ], [140, -0.16, nearZ], [140, -0.16, farZ], [-140, -0.16, farZ], ground);

    for (let rowZ = Math.floor((nearZ - 30) / 38) * 38; rowZ > farZ + 12; rowZ -= 38) {
      for (let column = -4; column <= 4; column += 1) {
        const seed = rowZ * 10 + column * 17 + scene.stage * 29;
        const x = column * 31 + (randomUnit(seed) - 0.5) * 12;
        if (Math.abs(x - roadCenter(rowZ, curve, scene.phase)) < 17) continue;
        const height = peakHeight * (0.55 + randomUnit(seed + 12) * 0.8);
        mountain(data, x, rowZ, 25 + randomUnit(seed + 21) * 23, height, height > 28);
      }
    }

    for (let z = Math.ceil(nearZ / 4) * 4; z > farZ; z -= 4) {
      const nextZ = Math.max(z - 4, farZ);
      const center = roadCenter(z, curve, scene.phase);
      const nextCenter = roadCenter(nextZ, curve, scene.phase);
      const roadY = 0.015;
      const fieldY = -0.11;
      quad(data,
        [center - 4.2, fieldY, z], [center - 3.55, roadY, z],
        [nextCenter - 3.55, roadY, nextZ], [nextCenter - 4.2, fieldY, nextZ],
        [0.66, 0.62, 0.42]);
      quad(data,
        [center + 3.55, roadY, z], [center + 4.2, fieldY, z],
        [nextCenter + 4.2, fieldY, nextZ], [nextCenter + 3.55, roadY, nextZ],
        [0.66, 0.62, 0.42]);
      quad(data,
        [center - 3.55, roadY, z], [center + 3.55, roadY, z],
        [nextCenter + 3.55, roadY, nextZ], [nextCenter - 3.55, roadY, nextZ],
        [0.17, 0.19, 0.2]);
      if (Math.round(z / 4) % 3 === 0) {
        const stripeLength = Math.min(1.7, z - nextZ);
        quad(data,
          [center - 0.055, roadY + 0.012, z],
          [center + 0.055, roadY + 0.012, z],
          [center + 0.055, roadY + 0.012, z - stripeLength],
          [center - 0.055, roadY + 0.012, z - stripeLength],
          [0.92, 0.82, 0.49]);
      }
    }

    for (let side = -1; side <= 1; side += 2) {
      for (let z = Math.floor((nearZ - 5) / 8.5) * 8.5; z > farZ; z -= 8.5) {
        const seed = Math.round(z * 10) + side * 19 + scene.stage * 31;
        const x = roadCenter(z, curve, scene.phase) +
          side * (6.2 + randomUnit(seed + 7) * 5);
        const size = 1.1 + randomUnit(seed + 11) * (mountainStage ? 2.8 : 2.1);
        tree(data, x, z, size, color(foliage, 0.82 + randomUnit(seed + 31) * 0.34));
      }
    }

    return new Float32Array(data);
  }

  function addLine(target, first, second, rgb) {
    vertex(target, first, rgb);
    vertex(target, second, rgb);
  }

  function cyclistPoint(local, center, scale, angle) {
    const x = local[0] * scale;
    const y = local[1] * scale;
    const z = local[2] * scale;
    return [
      center[0] + Math.cos(angle) * x + Math.sin(angle) * z,
      center[1] + y,
      center[2] - Math.sin(angle) * x + Math.cos(angle) * z
    ];
  }

  function cyclistLine(lines, a, b, center, scale, angle, rgb) {
    addLine(lines, cyclistPoint(a, center, scale, angle), cyclistPoint(b, center, scale, angle), rgb);
  }

  function cyclistTriangle(triangles, a, b, c, center, scale, angle, rgb) {
    triangle(triangles,
      cyclistPoint(a, center, scale, angle),
      cyclistPoint(b, center, scale, angle),
      cyclistPoint(c, center, scale, angle),
      rgb);
  }

  function cyclistWheel(lines, center, radius, phase, riderCenter, scale, angle, rgb) {
    const segments = 14;
    for (let index = 0; index < segments; index += 1) {
      const a = phase + (index / segments) * Math.PI * 2;
      const b = phase + ((index + 1) / segments) * Math.PI * 2;
      cyclistLine(lines,
        [center[0] + Math.cos(a) * radius, center[1] + Math.sin(a) * radius, 0],
        [center[0] + Math.cos(b) * radius, center[1] + Math.sin(b) * radius, 0],
        riderCenter, scale, angle, rgb);
    }
    cyclistLine(lines, [center[0] - radius, center[1], 0], [center[0] + radius, center[1], 0], riderCenter, scale, angle, rgb);
    cyclistLine(lines, [center[0], center[1] - radius, 0], [center[0], center[1] + radius, 0], riderCenter, scale, angle, rgb);
  }

  function addCyclist(triangles, lines, x, z, scale, jersey, phase, angle = 1.15) {
    const center = [x, 0, z];
    const wheel = [0.46, 0.46];
    const rear = [-0.62, wheel[1]];
    const front = [0.62, wheel[1]];
    const seat = [-0.2, 0.92];
    const handle = [0.38, 0.88];
    const crank = [0.02, 0.47];
    const frame = [0.11, 0.14, 0.16];
    const rubber = [0.08, 0.09, 0.1];

    cyclistWheel(lines, rear, wheel[0], phase, center, scale, angle, rubber);
    cyclistWheel(lines, front, wheel[0], phase, center, scale, angle, rubber);
    cyclistLine(lines, [...rear, 0], [...seat, 0], center, scale, angle, frame);
    cyclistLine(lines, [...seat, 0], [...crank, 0], center, scale, angle, frame);
    cyclistLine(lines, [...crank, 0], [...rear, 0], center, scale, angle, frame);
    cyclistLine(lines, [...seat, 0], [...handle, 0], center, scale, angle, frame);
    cyclistLine(lines, [...handle, 0], [...front, 0], center, scale, angle, frame);
    cyclistLine(lines, [...crank, 0], [...front, 0], center, scale, angle, frame);
    cyclistLine(lines, [-0.3, 0.98, 0], [...seat, 0], center, scale, angle, [0.16, 0.15, 0.13]);
    cyclistLine(lines, [...handle, 0], [0.49, 0.98, 0], center, scale, angle, [0.16, 0.15, 0.13]);

    const hip = [-0.08, 1.04, 0];
    const shoulder = [0.06, 1.55, 0];
    const head = [0.2, 1.73, 0];
    const knee = [-0.32 + Math.sin(phase) * 0.12, 0.75, 0];
    const oppositeKnee = [0.12 - Math.sin(phase) * 0.12, 0.74, 0];
    cyclistTriangle(triangles, hip, shoulder, [0.34, 1.34, 0], center, scale, angle, jersey);
    cyclistTriangle(triangles, hip, [0.34, 1.34, 0], [-0.22, 1.25, 0], center, scale, angle, color(jersey, 0.83));
    cyclistLine(lines, hip, knee, center, scale, angle, [0.16, 0.16, 0.17]);
    cyclistLine(lines, knee, [...crank, 0], center, scale, angle, [0.16, 0.16, 0.17]);
    cyclistLine(lines, hip, oppositeKnee, center, scale, angle, [0.28, 0.28, 0.29]);
    cyclistLine(lines, oppositeKnee, [...crank, 0], center, scale, angle, [0.28, 0.28, 0.29]);
    cyclistLine(lines, shoulder, [...handle, 0], center, scale, angle, jersey);
    cyclistLine(lines, shoulder, head, center, scale, angle, [0.78, 0.61, 0.48]);
    cyclistLine(lines, head, [0.29, 1.69, 0], center, scale, angle, [0.78, 0.61, 0.48]);
    cyclistLine(lines, [head[0], head[1] + 0.06, 0], [head[0] + 0.04, head[1] + 0.07, 0], center, scale, angle, [0.08, 0.1, 0.12]);
  }

  function perspective(fieldOfView, aspect, near, far) {
    const f = 1 / Math.tan(fieldOfView / 2);
    const out = new Float32Array(16);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) / (near - far);
    out[11] = -1;
    out[14] = (2 * far * near) / (near - far);
    return out;
  }

  function normalize(vector) {
    const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;
    return [vector[0] / length, vector[1] / length, vector[2] / length];
  }

  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function lookAt(eye, target) {
    const zAxis = normalize([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
    const xAxis = normalize(cross([0, 1, 0], zAxis));
    const yAxis = cross(zAxis, xAxis);
    const out = new Float32Array(16);
    out[0] = xAxis[0]; out[1] = yAxis[0]; out[2] = zAxis[0]; out[3] = 0;
    out[4] = xAxis[1]; out[5] = yAxis[1]; out[6] = zAxis[1]; out[7] = 0;
    out[8] = xAxis[2]; out[9] = yAxis[2]; out[10] = zAxis[2]; out[11] = 0;
    out[12] = -dot(xAxis, eye); out[13] = -dot(yAxis, eye); out[14] = -dot(zAxis, eye); out[15] = 1;
    return out;
  }

  function multiply(a, b) {
    const out = new Float32Array(16);
    for (let column = 0; column < 4; column += 1) {
      for (let row = 0; row < 4; row += 1) {
        out[column * 4 + row] =
          a[row] * b[column * 4] +
          a[4 + row] * b[column * 4 + 1] +
          a[8 + row] * b[column * 4 + 2] +
          a[12 + row] * b[column * 4 + 3];
      }
    }
    return out;
  }

  function uploadStaticScene() {
    if (scene.staticBuffer) gl.deleteBuffer(scene.staticBuffer);
    const data = buildLandscape();
    scene.staticBuffer = gl.createBuffer();
    if (!scene.staticBuffer) {
      showError("Não foi possível carregar o cenário da etapa.");
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, scene.staticBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    scene.staticVertexCount = data.length / 6;
  }

  function resizeCanvas() {
    if (!rendererActive) return false;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * pixelRatio);
    const height = Math.round(rect.height * pixelRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    return true;
  }

  function drawBuffer(buffer, mode, count) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(positionAttribute);
    gl.vertexAttribPointer(positionAttribute, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(colorAttribute);
    gl.vertexAttribPointer(colorAttribute, 3, gl.FLOAT, false, 24, 12);
    gl.drawArrays(mode, 0, count);
  }

  function render(time) {
    frameId = null;
    if (!rendererActive) return;
    const visible = resizeCanvas();
    if (visible && scene.dirty) {
      uploadStaticScene();
      scene.dirty = false;
    }
    if (!rendererActive) return;
    if (visible && canvas.width && canvas.height && scene.staticBuffer) {
      const progress = Math.min(scene.sector, 4);
      const playerZ = playerPosition();
      const playerX = roadCenter(playerZ, scene.curve, scene.phase);
      const sway = reducedMotion ? 0 : Math.sin(time * 0.0016) * (scene.effort === "attack" ? 0.075 : 0.025);
      const direction = scene.rearView ? 1 : -1;
      const eye = scene.rearView
        ? [playerX + sway, 5, playerZ - 2]
        : [playerX + sway, 5, playerZ + 14];
      const target = [
        roadCenter(playerZ + direction * 30, scene.curve, scene.phase),
        1.25,
        playerZ + direction * 30
      ];
      const viewProjection = multiply(
        perspective(0.9, canvas.width / canvas.height, 0.1, 300),
        lookAt(eye, target)
      );
      gl.clearColor(0.48, 0.72, 0.81, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(program);
      gl.uniformMatrix4fv(viewProjectionUniform, false, viewProjection);
      drawBuffer(scene.staticBuffer, gl.TRIANGLES, scene.staticVertexCount);

      const riderTriangles = [];
      const riderLines = [];
      const pedalPhase = reducedMotion ? 0 : time * (scene.effort === "attack" ? 0.012 : 0.007);
      const opponentOffsets = [-1.8, 1.7, -0.8, 1.9, 0.3];
      const opponentDistances = [-11, -6, 5, 10, 15];
      addCyclist(riderTriangles, riderLines, playerX, playerZ, 1.55, [0.96, 0.78, 0.17], pedalPhase);
      opponentOffsets.forEach((offset, index) => {
        const z = playerZ + opponentDistances[index];
        const x = roadCenter(z, scene.curve, scene.phase) + offset;
        addCyclist(riderTriangles, riderLines, x, z, 1, rivalColors[index], pedalPhase + index * 0.7);
      });

      const triangleData = new Float32Array(riderTriangles);
      gl.bindBuffer(gl.ARRAY_BUFFER, riderTrianglesBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, triangleData, gl.DYNAMIC_DRAW);
      drawBuffer(riderTrianglesBuffer, gl.TRIANGLES, triangleData.length / 6);
      const lineData = new Float32Array(riderLines);
      gl.bindBuffer(gl.ARRAY_BUFFER, riderLinesBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, lineData, gl.DYNAMIC_DRAW);
      gl.lineWidth(2);
      drawBuffer(riderLinesBuffer, gl.LINES, lineData.length / 6);
    }
    frameId = window.requestAnimationFrame(render);
  }

  canvas.addEventListener("webglcontextlost", () => {
    showError("O contexto 3D foi interrompido. Recarregue a página para restaurar a cena.");
  });
  rearViewButton.addEventListener("click", () => {
    if (!rendererActive) return;
    scene.rearView = !scene.rearView;
    scene.dirty = true;
    rearViewButton.setAttribute("aria-pressed", String(scene.rearView));
    rearViewButton.innerHTML = scene.rearView
      ? '<span aria-hidden="true">↷</span> Voltar à visão frontal'
      : '<span aria-hidden="true">↶</span> Olhar para trás';
    canvas.setAttribute("aria-label", scene.rearView
      ? "Visão para trás do ciclista, mostrando os atletas que o seguem"
      : "Cena tridimensional da corrida vista pelo pelotão");
    sceneViewLabel.textContent = scene.rearView ? "OLHANDO PARA TRÁS" : "VISÃO DO PELOTÃO";
    updateNearbyRiders();
  });

  function updateNearbyRiders() {
    if (!scene.rearView) {
      nearbyRiders.textContent = "Confira quem vem atrás do pelotão.";
      return;
    }
    const playerZ = playerPosition();
    const playerX = roadCenter(playerZ, scene.curve, scene.phase);
    const closeRiders = scene.riders
      .map((rider, index) => ({
        name: rider.name,
        behind: scene.opponentDistances[index] > 0,
        distance: Math.hypot(
          roadCenter(playerZ + scene.opponentDistances[index], scene.curve, scene.phase) +
            scene.opponentOffsets[index] - playerX,
          scene.opponentDistances[index]
        )
      }))
      .filter((rider) => rider.behind && rider.distance <= 13)
      .sort((a, b) => a.distance - b.distance);
    nearbyRiders.textContent = closeRiders.length
      ? `${closeRiders.length} ${closeRiders.length === 1 ? "ciclista próximo" : "ciclistas próximos"}: ${closeRiders.map((rider) => rider.name).join(", ")}`
      : "Nenhum atleta próximo atrás de você.";
  }

  window.addEventListener("resize", resizeCanvas);
  if (window.ResizeObserver) new ResizeObserver(resizeCanvas).observe(canvas);

  window.raceScene = {
    update({ terrain, stage, sector, effort, riders }) {
      if (!rendererActive) return;
      if (!terrainNames[terrain]) {
        showError("Tipo de etapa não reconhecido pelo cenário 3D.");
        return;
      }
      if (scene.terrain !== terrain || scene.stage !== stage) {
        scene.terrain = terrain;
        scene.stage = stage;
        scene.dirty = true;
      }
      const nextSector = Math.max(0, Math.min(4, sector));
      if (scene.sector !== nextSector) {
        scene.sector = nextSector;
        scene.dirty = true;
      }
      scene.effort = effort;
      scene.riders = Array.isArray(riders) ? riders : [];
      scene.opponentOffsets = [-1.8, 1.7, -0.8, 1.9, 0.3];
      scene.opponentDistances = [-11, -6, 5, 10, 15];
      const roadNearZ = playerPosition() + (scene.rearView ? 76 : 24);
      if (scene.lastRoadNearZ !== roadNearZ) {
        scene.lastRoadNearZ = roadNearZ;
        scene.dirty = true;
      }
      sceneLabel.textContent = `CENÁRIO 3D · ${terrainNames[terrain]} · SETOR ${Math.min(scene.sector + 1, 4)}/4`;
      canvas.setAttribute("aria-label", scene.rearView
        ? `Visão para trás do ciclista no cenário ${terrainNames[terrain].toLowerCase()}, setor ${Math.min(scene.sector + 1, 4)} de 4`
        : `Pelotão em cenário tridimensional de ${terrainNames[terrain].toLowerCase()}, setor ${Math.min(scene.sector + 1, 4)} de 4`);
      updateNearbyRiders();
    }
  };

  frameId = window.requestAnimationFrame(render);
})();
