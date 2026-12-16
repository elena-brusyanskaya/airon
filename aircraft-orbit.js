// Project adjacent baked studio-lighting views onto the PC-24 mesh. The camera
// used to draw the geometry moves independently of both texture projectors.
const vertexSource = `#version 300 es
layout(location=0) in vec3 position;
uniform mat4 projectorA, projectorB, camera;
uniform vec3 pivot;
uniform vec2 orbit, fit;
uniform bool backdropPass, floorPass;
uniform vec2 offset;
out vec4 sourceA, sourceB;
out vec2 ground;
flat out float keyX;
vec3 rotateAxis(vec3 v, vec3 axis, float angle) {
  return v*cos(angle) + cross(axis,v)*sin(angle) + axis*dot(axis,v)*(1.0-cos(angle));
}
void main() {
  keyX = .5 - .66*camera[2].w;
  ground = position.xz;
  if (backdropPass) {
    gl_Position = vec4(position.xy, .999999, 1.);
    sourceA = vec4((position.xy - offset) / fit, 0., 1.);
    sourceB = sourceA;
    return;
  }
  sourceA = projectorA * vec4(position, 1.);
  sourceB = projectorB * vec4(position, 1.);
  vec3 forward = vec3(camera[0].w,camera[1].w,camera[2].w);
  vec3 right = normalize(cross(forward, vec3(0,1,0)));
  vec3 relative = rotateAxis(position-pivot, vec3(0,1,0), orbit.x);
  relative = rotateAxis(relative, right, orbit.y);
  vec4 view = camera * vec4(pivot+relative, 1.);
  gl_Position = view;
  gl_Position.xy *= fit;
  gl_Position.xy += offset*gl_Position.w;
  if (floorPass) sourceA = view;
}`;

const fragmentSource = `#version 300 es
precision highp float;
in vec4 sourceA, sourceB;
in vec2 ground;
flat in float keyX;
uniform sampler2D lightingA, lightingB;
uniform float blend;
uniform bool floorPass, backdropPass;
out vec4 color;
vec3 radiance(sampler2D plate, vec4 projected) {
  vec2 uv = projected.xy / projected.w * vec2(.5,-.5) + .5;
  return texture(plate,uv).rgb;
}
float falloff(vec2 p) {
  return exp(-dot(p,p));
}
float wheelShadow(vec2 delta) {
  return .72*falloff(delta/vec2(.34,.22)) + .28*falloff(delta/vec2(.8,.5));
}
vec3 studio() {
  vec2 uv = sourceA.xy/sourceA.w * vec2(.5,-.5) + .5;
  float key = falloff((uv-vec2(keyX,.43))/vec2(.57,.65));
  vec3 wall = vec3(2.,3.,4.) + vec3(38.,44.,51.)*key;
  vec3 matte = vec3(16.,19.,22.) + vec3(20.,23.,27.)*key;
  vec3 light = mix(wall,matte,smoothstep(.54,.68,uv.y));
  if (!backdropPass) {
    // Local X runs along the fuselage, Z across the paired main wheels.
    // Distances are in model units so the contacts follow the camera exactly.
    vec2 axle = vec2(ground.x,abs(ground.y));
    float contact = wheelShadow(ground-vec2(-6.95,0.))
                  + wheelShadow(axle-vec2(0.,1.35))
                  + wheelShadow(axle-vec2(0.,1.65));
    float body = falloff((ground-vec2(-1.4,0.))/vec2(6.8,2.3));
    float wing = falloff(ground/vec2(1.85,6.));
    light *= (1.-.52*body)*(1.-.36*wing)*(1.-min(contact,.96));
  }
  light *= 1.-smoothstep(.67,.84,uv.y);
  // Subtle dithering keeps the near-black gradient smooth on 8-bit displays.
  float noise = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  return (light+noise-.5)/255.;
}
void main() {
  if (floorPass) {
    color = vec4(studio(),1.);
    return;
  }
  color = vec4(mix(radiance(lightingA,sourceA), radiance(lightingB,sourceB), blend),1);
}`;

function createProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  return program;
}

function meshBuffers(gl, positions, indices) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  return {vao, count:indices.length};
}

const asset = file => new URL('./assets/aircraft/orbit/' + file + '?orbit=5', import.meta.url);
async function loadGeometry(gl) {
  const response = await fetch(asset('pc24.glb'));
  if (!response.ok) throw new Error('PC-24 geometry unavailable');
  const buffer = await response.arrayBuffer();
  const jsonLength = new DataView(buffer).getUint32(12,true);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLength)));
  const binaryOffset = 28 + jsonLength;
  function attribute(index, Type, components) {
    const accessor = doc.accessors[index];
    const view = doc.bufferViews[accessor.bufferView];
    return new Type(buffer, binaryOffset + (view.byteOffset || 0), accessor.count * components);
  }
  function loadMesh(mesh) {
    const primitive = mesh.primitives[0];
    return meshBuffers(gl, attribute(primitive.attributes.POSITION,Float32Array,3), attribute(primitive.indices,Uint32Array,1));
  }
  const [jet, floor] = doc.meshes.map(loadMesh);
  return {jet, floor, cameras:doc.extras.studioCameras, pivot:doc.extras.orbitTarget};
}

// The studio cameras rise above the first wing, dip near the nose and
// return to the photo's viewing angle. Interpolate the dense projection
// samples with a Catmull-Rom spline so their vertical velocity stays smooth.
function sampleCamera(out, cameras, index, t) {
  const a = cameras[Math.max(0,index-1)], b = cameras[index];
  const c = cameras[index+1], d = cameras[Math.min(index+2,cameras.length-1)];
  for (let i=0; i<16; i++) {
    const delta = c[i]-b[i];
    const start = (c[i]-a[i])*.5, end = (d[i]-b[i])*.5;
    out[i] = b[i] + t*(start + t*(3*delta-2*start-end + t*(start+end-2*delta)));
  }
}

export async function createAircraftOrbit(canvas) {
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:true, powerPreference:'low-power'});
  if (!gl) throw new Error('WebGL2 unavailable');
  const program = createProgram(gl);
  const uniform = {};
  for (const name of ['camera','projectorA','projectorB','lightingA','lightingB','blend','pivot','orbit','fit','offset','floorPass','backdropPass']) {
    uniform[name] = gl.getUniformLocation(program,name);
  }
  const {jet, floor, cameras, pivot} = await loadGeometry(gl);
  const camera = new Float32Array(16);
  const backdrop = meshBuffers(gl, new Float32Array([-1,-1,0, 3,-1,0, -1,3,0]), new Uint32Array([0,1,2]));
  gl.uniform3fv(uniform.pivot,pivot);
  gl.uniform1i(uniform.lightingA,0);
  gl.uniform1i(uniform.lightingB,1);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,1);

  let phase = 0, targetPhase = 0, visible = false, pointerWeight = 1, pending = 0, lastDraw = 0;
  let pointerX = 0, pointerY = 0, yaw = 0, pitch = 0;
  let framing;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const plates = new Map();
  const uhd = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 3840 &&
    window.innerWidth * Math.min(devicePixelRatio, 2) > 2000 && window.innerWidth > 1000;
  const neighbours = uhd ? 1 : 2;
  function schedule() {
    if (visible && !document.hidden && !pending) pending = requestAnimationFrame(draw);
  }
  function plate(index) {
    if (plates.has(index)) return plates.get(index);
    const entry = {texture:null};
    plates.set(index,entry);
    const img = new Image();
    img.onload = () => {
      if (plates.get(index) !== entry || gl.isContextLost()) return;
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
      entry.texture = texture;
      schedule();
    };
    img.onerror = () => { entry.failed = true; schedule(); };
    img.src = asset((uhd ? 'uhd-' : 'light-') + String(index).padStart(2,'0') + '.webp');
    return entry;
  }
  function draw(now) {
    pending = 0;
    if (!visible || document.hidden || gl.isContextLost()) return;
    const dt = Math.min(64, now-lastDraw);
    lastDraw = now;
    // Remove easing lag as the camera locks onto the light studio photograph.
    const free = 1-framing.mix;
    phase += (targetPhase-phase)*(1-free*Math.exp(-dt/60));
    if (Math.abs(targetPhase-phase)<.0001) phase = targetPhase;
    const last = cameras.length-1;
    const frame = phase*last;
    const a = Math.floor(frame), b = Math.ceil(frame);
    const left = plate(a), right = plate(b);
    // Keep only neighbouring projections on the GPU, including on large scroll jumps.
    for (const [index,entry] of plates) {
      if (index < a-neighbours || index > b+neighbours) {
        if (entry.texture) gl.deleteTexture(entry.texture);
        plates.delete(index);
      }
    }
    if (!left.texture || !right.texture) {
      if (left.failed || right.failed) canvas.classList.remove('ready');
      return;
    }
    if (a > 0) plate(a-1);
    if (b < last) plate(b+1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const density = Math.min(devicePixelRatio, 2, 3840 / Math.max(w,h));
    const width = Math.round(w*density), height = Math.round(h*density);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0,0,width,height);
    const ratio = (16/9) / (w/h);
    // With pointer movement the jet spans [-.69, .90] vertically in clip
    // space. Centre this envelope above the rule with breathing room at both
    // edges. Move a little closer as the wings turn parallel to the screen.
    const rule = framing.line/h;
    const nose = Math.exp(-(((phase-.425)/.14)**2));
    const available = (rule-.10)/.8 * (1+.10*nose);
    const fitX = Math.min(Math.max(1, .75*ratio), ratio*available, 2.5);
    const centre = 1-rule-.105*fitX/ratio;
    // Match the light studio's projection before the split crosses the jet.
    const {x,y,width:fw,height:fh,mix} = framing;
    const fit = fitX + (fw/w-fitX)*mix;
    gl.uniform2f(uniform.fit,fit,fit/ratio);
    gl.uniform2f(uniform.offset,((2*x+fw)/w-1)*mix,
      centre*(1-mix) + (1-(2*y+fh)/h)*mix);
    const damping = 1 - free*Math.exp(-dt/95);
    const targetX = pointerX*.040*pointerWeight, targetY = pointerY*.023*pointerWeight;
    yaw += (targetX-yaw)*damping;
    pitch += (targetY-pitch)*damping;
    gl.uniform2f(uniform.orbit,yaw,pitch);
    if (a===b) camera.set(cameras[a]);
    else sampleCamera(camera,cameras,a,frame-a);
    gl.uniformMatrix4fv(uniform.camera,false,camera);
    gl.uniformMatrix4fv(uniform.projectorA,false,cameras[a]);
    gl.uniformMatrix4fv(uniform.projectorB,false,cameras[b]);
    gl.uniform1f(uniform.blend,frame-a);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,left.texture);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,right.texture);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const mesh of [backdrop,floor,jet]) {
      gl.uniform1i(uniform.backdropPass,mesh===backdrop);
      gl.uniform1i(uniform.floorPass,mesh!==jet);
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_INT,0);
    }
    canvas.classList.add('ready');
    if (phase !== targetPhase || Math.abs(yaw-targetX)+Math.abs(pitch-targetY)>.00003) schedule();
  }
  function center() { pointerX = pointerY = 0; schedule(); }
  const listeners = new AbortController();
  const signal = listeners.signal;
  canvas.addEventListener('webglcontextlost', () => {
    canvas.classList.remove('ready');
    visible = false;
    cancelAnimationFrame(pending);
    plates.clear();
    listeners.abort();
  }, {once:true});
  window.addEventListener('pointermove', event => {
    if (!visible || event.pointerType === 'touch' || !finePointer.matches) return;
    pointerX = 2*event.clientX/window.innerWidth-1;
    pointerY = 2*event.clientY/window.innerHeight-1;
    schedule();
  },{passive:true,signal});
  document.documentElement.addEventListener('pointerleave',center,{signal});
  finePointer.addEventListener('change',center,{signal});
  window.addEventListener('blur',center,{signal});
  document.addEventListener('visibilitychange',schedule,{signal});
  return (position, active, weight, frame) => {
    framing = frame;
    targetPhase = position;
    if (!visible) phase = position;
    visible = active;
    pointerWeight = weight;
    if (!active) {
      pointerX = pointerY = yaw = pitch = 0;
      cancelAnimationFrame(pending);
      pending = 0;
      return;
    }
    schedule();
  };
}
