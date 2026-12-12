// The photograph supplies static starlight and the lensing geometry. Gas on the
// near side travels along the disk while the lensed crown follows curved paths.
const vertex = `
  attribute vec2 position;
  varying vec2 uv;
  void main() {
    gl_Position = vec4(position, 0., 1.);
    uv = vec2(position.x, -position.y) * .5 + .5;
  }
`;

const fragment = `
  precision highp float;
  varying vec2 uv;
  uniform sampler2D photo;
  uniform float time;
  uniform vec2 pointer;

  float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)), f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+1.), f.x), f.y);
  }

  void main() {
    vec2 p = (uv-vec2(.494,.4935))*vec2(1.5,1.);
    float r = length(p);
    vec2 normal = p/max(r,.001);
    // Height relative to the inclined foreground plane in image-height units.
    float h = p.y + .207*p.x - .127 + .055*p.x*p.x;
    float front = 1.-smoothstep(.026,.125,abs(h));
    float inner = smoothstep(.240,.255,r);
    float corona = inner*(1.-smoothstep(.325,.53,r))*(1.-front);
    float speed = time*.59 + .31*sin(time*.76 - 17.*r);
    float a = atan(p.y,p.x);
    float phase = 4.*a - 2.9*speed + 21.*r;
    float w = sin(phase) + .52*sin(2.*phase + 45.*r + time*.35);
    float light = exp(-abs(r-.245)*170.);
    // Two scales of advected turbulence break the glow into long filaments.
    float along = p.x - time*.21 + .055*sin(h*49. + time*1.8);
    float gas = noise(vec2(along*6.,h*65.))-.5;
    float wisps = noise(vec2(along*16., h*224.+gas*1.6))-.5;
    vec2 bent = p + vec2(-normal.y,normal.x) * (w*.0042*corona);
    bent += normal * (.0018*w*corona + light*.0018*dot(pointer,normal));
    // Keep the thin photon ring circular where the foreground disk crosses it.
    bent += vec2(1.,-.207-.11*p.x)*(.013*gas + .0025*wisps)*front*smoothstep(.002,.025,abs(r-.245));
    vec2 pos = bent/vec2(1.5,1.) + vec2(.494,.4935);
    vec3 rgb = texture2D(photo,pos).rgb;

    float arc = .18*w + .105*cos(9.*a - 6.*speed - r*98.);
    float flow = .48*gas+.29*wisps;
    float beam = pow(max(0.,dot(normal,normalize(vec2(cos(time*.69),sin(time*.69))))),14.);
    float cursor = max(dot(normal,pointer),0.);
    vec3 hot = vec3(1.,.74,.42);
    // Hold the hot core steady as the outer gold filaments pass through.
    rgb *= 1. + (corona*arc + front*flow)*(1.-.72*smoothstep(.65,1.,rgb.r));
    rgb += hot*(beam*.27 + cursor*.22)*light;
    rgb += hot*(.042+.028*w)*corona*smoothstep(.17,.65,rgb.r);
    rgb += vec3(1.,.87,.65)*(.5+gas)*(.5+wisps)*.18*exp(-abs(h)*27.)*smoothstep(.12,.7,rgb.r);
    gl_FragColor = vec4(rgb,1.);
  }
`;

// A single full-screen triangle has no seam. Avoid software WebGL and keep
// the drawing buffer bounded on high-DPI tablets and large monitors.
function createDisk(canvas, image) {
  const gl = canvas.getContext('webgl', {
    alpha: false, antialias: false, depth: false, stencil: false,
    powerPreference: 'low-power', failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  function destroy() {
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  }
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    destroy();
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

  const time = gl.getUniformLocation(program, 'time');
  const pointer = gl.getUniformLocation(program, 'pointer');
  function resize(width) {
    if (width === canvas.width || !width) return;
    canvas.width = width;
    canvas.height = Math.round(width / 1.5);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function draw(t, x, y) {
    gl.uniform1f(time, t);
    gl.uniform2f(pointer, x, y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { draw, resize, destroy };
}

// Compile the shader and drive the entire render loop away from page input.
let disk, frame, width, interval, ready = false;
let x = 0, y = 0, targetX = 0, targetY = 0;
let last = 0, next = 0, elapsed = 0, slow = 0, quality = 1;

function stop() {
  self.cancelAnimationFrame(frame);
  frame = null;
  last = next = 0;
}
function fallback() {
  stop();
  disk?.destroy();
  self.postMessage('fallback');
}
function tick(now) {
  frame = self.requestAnimationFrame(tick);
  if (now < next) return;
  const dt = last ? now - last : 0;
  next = Math.max(now + interval * .5, (next || now) + interval);
  last = now;
  elapsed += Math.min(dt, 80) * .001;
  slow = dt > interval * 1.65 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 10) {
    if (quality < 1) return fallback();
    quality = .72;
    interval = 1000 / 18;
    slow = 0;
    disk.resize(Math.round(width * quality));
  }
  x += (targetX - x) * .14;
  y += (targetY - y) * .14;
  disk.draw(elapsed, x, y);
  if (!ready) {
    ready = true;
    self.postMessage('ready');
  }
}

self.onmessage = ({ data }) => {
  if (data.canvas) {
    disk = createDisk(data.canvas, data.image);
    data.image.close();
    if (!disk) return fallback();
    data.canvas.addEventListener('webglcontextlost', fallback, { once: true });
    interval = 1000 / data.fps;
  }
  if (!disk) return;
  if (data.width) {
    width = data.width;
    disk.resize(Math.round(width * quality));
  }
  if (data.pointer) [targetX, targetY] = data.pointer;
  if (data.running === false) stop();
  if (data.running && frame == null) frame = self.requestAnimationFrame(tick);
};
