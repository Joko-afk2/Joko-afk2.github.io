(function () {
  var canvas = document.getElementById("oeil");
  var erreur = document.getElementById("oeil-erreur");
  if (!canvas) {
    return;
  }

  var PUPIL_SIZE = 0.6;
  var NOISE_SCALE = 1;
  var PUPIL_FOLLOW = 1;
  var FLAME_SPEED = 1;

  var gl = canvas.getContext("webgl", { antialias: true, alpha: false, premultipliedAlpha: false });
  if (!gl) {
    canvas.hidden = true;
    erreur.hidden = false;
    return;
  }

  function hexToVec3(hex) {
    var h = hex.replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255
    ];
  }

  function generateNoiseTexture(size) {
    var data = new Uint8Array(size * size * 4);

    function hash(x, y, s) {
      var n = x * 374761393 + y * 668265263 + s * 1274126177;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    }

    function noise(px, py, freq, seed) {
      var fx = (px / size) * freq;
      var fy = (py / size) * freq;
      var ix = Math.floor(fx);
      var iy = Math.floor(fy);
      var tx = fx - ix;
      var ty = fy - iy;
      var w = freq | 0;
      var v00 = hash(((ix % w) + w) % w, ((iy % w) + w) % w, seed);
      var v10 = hash((((ix + 1) % w) + w) % w, ((iy % w) + w) % w, seed);
      var v01 = hash(((ix % w) + w) % w, (((iy + 1) % w) + w) % w, seed);
      var v11 = hash((((ix + 1) % w) + w) % w, (((iy + 1) % w) + w) % w, seed);
      return v00 * (1 - tx) * (1 - ty) + v10 * tx * (1 - ty) + v01 * (1 - tx) * ty + v11 * tx * ty;
    }

    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var v = 0;
        var amp = 0.4;
        var totalAmp = 0;
        for (var o = 0; o < 8; o++) {
          var f = 32 * (1 << o);
          v += amp * noise(x, y, f, o * 31);
          totalAmp += amp;
          amp *= 0.65;
        }
        v /= totalAmp;
        v = (v - 0.5) * 2.2 + 0.5;
        v = Math.max(0, Math.min(1, v));
        var val = Math.round(v * 255);
        var i = (y * size + x) * 4;
        data[i] = val;
        data[i + 1] = val;
        data[i + 2] = val;
        data[i + 3] = 255;
      }
    }
    return data;
  }

  var vertex = [
    "attribute vec2 aPos;",
    "void main() {",
    "  gl_Position = vec4(aPos, 0.0, 1.0);",
    "}"
  ].join("\n");

  var fragment = [
    "precision highp float;",
    "uniform float uTime;",
    "uniform vec3 uResolution;",
    "uniform sampler2D uNoiseTexture;",
    "uniform float uPupilSize;",
    "uniform float uIrisWidth;",
    "uniform float uGlowIntensity;",
    "uniform float uIntensity;",
    "uniform float uScale;",
    "uniform float uNoiseScale;",
    "uniform vec2 uMouse;",
    "uniform float uPupilFollow;",
    "uniform float uFlameSpeed;",
    "uniform vec3 uEyeColor;",
    "uniform vec3 uBgColor;",
    "void main() {",
    "  vec2 uv = (gl_FragCoord.xy * 2.0 - uResolution.xy) / uResolution.y;",
    "  uv /= uScale;",
    "  float ft = uTime * uFlameSpeed;",
    "  float polarRadius = length(uv) * 2.0;",
    "  float polarAngle = (2.0 * atan(uv.x, uv.y)) / 6.28 * 0.3;",
    "  vec2 polarUv = vec2(polarRadius, polarAngle);",
    "  vec4 noiseA = texture2D(uNoiseTexture, polarUv * vec2(0.2, 7.0) * uNoiseScale + vec2(-ft * 0.1, 0.0));",
    "  vec4 noiseB = texture2D(uNoiseTexture, polarUv * vec2(0.3, 4.0) * uNoiseScale + vec2(-ft * 0.2, 0.0));",
    "  vec4 noiseC = texture2D(uNoiseTexture, polarUv * vec2(0.1, 5.0) * uNoiseScale + vec2(-ft * 0.1, 0.0));",
    "  float distanceMask = 1.0 - length(uv);",
    "  float innerRing = clamp(-1.0 * ((distanceMask - 0.7) / uIrisWidth), 0.0, 1.0);",
    "  innerRing = (innerRing * distanceMask - 0.2) / 0.28;",
    "  innerRing += noiseA.r - 0.5;",
    "  innerRing *= 1.3;",
    "  innerRing = clamp(innerRing, 0.0, 1.0);",
    "  float outerRing = clamp(-1.0 * ((distanceMask - 0.5) / 0.2), 0.0, 1.0);",
    "  outerRing = (outerRing * distanceMask - 0.1) / 0.38;",
    "  outerRing += noiseC.r - 0.5;",
    "  outerRing *= 1.3;",
    "  outerRing = clamp(outerRing, 0.0, 1.0);",
    "  innerRing += outerRing;",
    "  float innerEye = distanceMask - 0.1 * 2.0;",
    "  innerEye *= noiseB.r * 2.0;",
    "  vec2 pupilOffset = uMouse * uPupilFollow * 0.12;",
    "  vec2 pupilUv = uv - pupilOffset;",
    "  float pupil = 1.0 - length(pupilUv * vec2(9.0, 2.3));",
    "  pupil *= uPupilSize;",
    "  pupil = clamp(pupil, 0.0, 1.0);",
    "  pupil /= 0.35;",
    "  float outerEyeGlow = 1.0 - length(uv * vec2(0.5, 1.5));",
    "  outerEyeGlow = clamp(outerEyeGlow + 0.5, 0.0, 1.0);",
    "  outerEyeGlow += noiseC.r - 0.5;",
    "  float outerBgGlow = outerEyeGlow;",
    "  outerEyeGlow = pow(outerEyeGlow, 2.0);",
    "  outerEyeGlow += distanceMask;",
    "  outerEyeGlow *= uGlowIntensity;",
    "  outerEyeGlow = clamp(outerEyeGlow, 0.0, 1.0);",
    "  outerEyeGlow *= pow(1.0 - distanceMask, 2.0) * 2.5;",
    "  outerBgGlow += distanceMask;",
    "  outerBgGlow = pow(outerBgGlow, 0.5);",
    "  outerBgGlow *= 0.15;",
    "  vec3 eyeEnergy = uEyeColor * uIntensity * clamp(max(innerRing + innerEye, outerEyeGlow + outerBgGlow) - pupil, 0.0, 3.0);",
    "  vec3 oeil = clamp(eyeEnergy, 0.0, 1.0);",
    "  float pupille = smoothstep(0.02, 0.2, pupil);",
    "  float energie = max(oeil.r, max(oeil.g, oeil.b));",
    "  vec3 teinte = oeil / max(energie, 0.001);",
    "  vec3 color = mix(uBgColor, teinte, energie);",
    "  color = mix(color, vec3(0.0), pupille);",
    "  gl_FragColor = vec4(color, 1.0);",
    "}"
  ].join("\n");

  function compiler(type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || "shader");
    }
    return shader;
  }

  var programme;
  try {
    programme = gl.createProgram();
    gl.attachShader(programme, compiler(gl.VERTEX_SHADER, vertex));
    gl.attachShader(programme, compiler(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(programme);
    if (!gl.getProgramParameter(programme, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(programme) || "link");
    }
  } catch (err) {
    canvas.hidden = true;
    erreur.hidden = false;
    return;
  }

  gl.useProgram(programme);
  var tampon = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(programme, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  var noiseData = generateNoiseTexture(256);
  var texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseData);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);

  var u = {
    time: gl.getUniformLocation(programme, "uTime"),
    resolution: gl.getUniformLocation(programme, "uResolution"),
    noise: gl.getUniformLocation(programme, "uNoiseTexture"),
    pupil: gl.getUniformLocation(programme, "uPupilSize"),
    iris: gl.getUniformLocation(programme, "uIrisWidth"),
    glow: gl.getUniformLocation(programme, "uGlowIntensity"),
    intensity: gl.getUniformLocation(programme, "uIntensity"),
    scale: gl.getUniformLocation(programme, "uScale"),
    noiseScale: gl.getUniformLocation(programme, "uNoiseScale"),
    mouse: gl.getUniformLocation(programme, "uMouse"),
    follow: gl.getUniformLocation(programme, "uPupilFollow"),
    flame: gl.getUniformLocation(programme, "uFlameSpeed"),
    color: gl.getUniformLocation(programme, "uEyeColor"),
    bg: gl.getUniformLocation(programme, "uBgColor")
  };
  gl.uniform1i(u.noise, 0);

  var champs = {
    couleur: document.getElementById("couleur"),
    fond: document.getElementById("fond"),
    intensite: document.getElementById("intensite"),
    iris: document.getElementById("iris"),
    lueur: document.getElementById("lueur"),
    echelle: document.getElementById("echelle")
  };

  function majSortie(champ) {
    var sortie = champ.parentElement.querySelector("output");
    if (sortie) {
      sortie.textContent = champ.type === "color" ? champ.value : String(parseFloat(champ.value));
    }
  }

  Object.keys(champs).forEach(function (nom) {
    majSortie(champs[nom]);
    champs[nom].addEventListener("input", function () {
      majSortie(champs[nom]);
      if (nom === "fond") {
        document.body.style.background = champs.fond.value;
        cadre.style.background = champs.fond.value;
      }
    });
  });

  var souris = { x: 0, y: 0, tx: 0, ty: 0 };
  var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var visible = true;
  var cadre = canvas.parentElement;
  var plein = document.getElementById("plein-ecran");
  var fr = document.documentElement.lang === "fr";

  function viser(event) {
    var rect = canvas.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    souris.tx = (event.clientX - cx) / (rect.width / 2);
    souris.ty = -((event.clientY - cy) / (rect.height / 2));
    var len = Math.hypot(souris.tx, souris.ty);
    if (len > 1) {
      souris.tx /= len;
      souris.ty /= len;
    }
  }

  window.addEventListener("pointermove", function (event) {
    viser(event);
    montrerCommandes();
    if (reduit) {
      dessiner(0);
    }
  });
  document.addEventListener("pointerleave", function () {
    souris.tx = 0;
    souris.ty = 0;
  });

  function pleinActif() {
    return document.fullscreenElement === cadre || cadre.classList.contains("est-plein");
  }

  var idleMinuteur = 0;

  function montrerCommandes() {
    document.body.classList.remove("oeil-idle");
    clearTimeout(idleMinuteur);
    if (!pleinActif()) {
      return;
    }
    idleMinuteur = setTimeout(function () {
      if (pleinActif()) {
        document.body.classList.add("oeil-idle");
      }
    }, 3000);
  }

  function majPlein() {
    var actif = pleinActif();
    document.body.classList.toggle("oeil-en-plein", actif);
    if (plein) {
      plein.setAttribute("aria-pressed", actif ? "true" : "false");
      plein.textContent = actif ? (fr ? "Quitter" : "Exit") : (fr ? "Plein écran" : "Fullscreen");
    }
    if (actif) {
      montrerCommandes();
    } else {
      clearTimeout(idleMinuteur);
      document.body.classList.remove("oeil-idle");
    }
    taille();
    if (reduit) {
      dessiner(0);
    }
  }

  function quitterPlein() {
    cadre.classList.remove("est-plein");
    if (document.fullscreenElement) {
      document.exitFullscreen();
    }
    majPlein();
  }

  if (plein) {
    plein.addEventListener("click", function () {
      if (pleinActif()) {
        quitterPlein();
        return;
      }
      if (cadre.requestFullscreen) {
        var demande = cadre.requestFullscreen();
        if (demande && demande.catch) {
          demande.catch(function () {
            cadre.classList.add("est-plein");
            majPlein();
          });
        }
      } else {
        cadre.classList.add("est-plein");
        majPlein();
      }
    });
    document.addEventListener("fullscreenchange", majPlein);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && cadre.classList.contains("est-plein")) {
        quitterPlein();
      }
    });
  }

  function taille() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    var h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function dessiner(temps) {
    taille();
    var couleur = hexToVec3(champs.couleur.value);
    var fond = hexToVec3(champs.fond.value);
    souris.x += (souris.tx - souris.x) * 0.05;
    souris.y += (souris.ty - souris.y) * 0.05;

    gl.uniform1f(u.time, reduit ? 0 : temps * 0.001);
    gl.uniform3f(u.resolution, canvas.width, canvas.height, canvas.width / canvas.height);
    gl.uniform1f(u.pupil, PUPIL_SIZE);
    gl.uniform1f(u.iris, parseFloat(champs.iris.value));
    gl.uniform1f(u.glow, parseFloat(champs.lueur.value));
    gl.uniform1f(u.intensity, parseFloat(champs.intensite.value));
    gl.uniform1f(u.scale, parseFloat(champs.echelle.value));
    gl.uniform1f(u.noiseScale, NOISE_SCALE);
    gl.uniform2f(u.mouse, souris.x, souris.y);
    gl.uniform1f(u.follow, PUPIL_FOLLOW);
    gl.uniform1f(u.flame, FLAME_SPEED);
    gl.uniform3f(u.color, couleur[0], couleur[1], couleur[2]);
    gl.uniform3f(u.bg, fond[0], fond[1], fond[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  var frame = 0;
  function boucle(temps) {
    frame = 0;
    if (!visible) {
      return;
    }
    dessiner(temps);
    if (!reduit) {
      frame = requestAnimationFrame(boucle);
    }
  }

  function relancer() {
    if (!frame && visible) {
      frame = requestAnimationFrame(boucle);
    }
  }

  Object.keys(champs).forEach(function (nom) {
    champs[nom].addEventListener("input", function () {
      if (reduit) {
        dessiner(0);
      }
    });
  });

  if ("IntersectionObserver" in window) {
    var observateur = new IntersectionObserver(function (entrees) {
      visible = entrees[0].isIntersecting;
      if (visible) {
        relancer();
      }
    });
    observateur.observe(canvas);
  }

  relancer();
  if (reduit) {
    dessiner(0);
  }
})();
