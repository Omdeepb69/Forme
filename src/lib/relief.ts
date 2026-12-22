import { drawSetting, type Setting } from './typeset';
import { hexToRgb } from './palette';

export interface Block { id: string; setting: Setting; x: number; y: number; w: number; h: number; ink: number; dots: boolean }

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uType; uniform vec2 uRes; uniform float uDpr; uniform vec3 uPaper; uniform vec3 uInk;
uniform vec2 uDir; uniform float uLen; uniform float uDusk; uniform float uRise;
uniform vec4 uBox[4]; uniform vec2 uState[4]; uniform int uCount; uniform vec2 uLamp;
out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float front(vec2 c,vec4 b,float k,float rough){
  float e=26.; float x=b.x-e+k*(b.z-b.x+e*2.);
  return 1.-smoothstep(x-e*.55,x+e*.35,c.x+rough*e); }
float inked(vec2 c,float rough){
  for(int i=0;i<4;i++){ if(i>=uCount) break; vec4 b=uBox[i];
    if(c.y>=b.y&&c.y<b.w) return uState[i].x<=0.?0.:uState[i].x>=1.?1.:front(c,b,uState[i].x,rough); }
  return 0.; }
float dots(vec2 c){ for(int i=0;i<4;i++){ if(i>=uCount) break; vec4 b=uBox[i]; if(c.y>=b.y&&c.y<b.w) return uState[i].y; } return 0.; }
float type(vec2 px,float lod){ return textureLod(uType,px/uRes,lod).r; }
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); vec2 c=px/uDpr;
  float grain=vn(c*1.9)*.5+vn(c*vec2(.35,1.4)+7.)*.5; float fine=h21(floor(px));
  float rough=(vn(c*vec2(.05,.22))-.5)*1.6+(vn(c*.6)-.5)*.5;
  float m=inked(c,rough); float t=type(px,0.);
  float up=uRise*(1.-m);
  vec3 col=uPaper*(.985+.03*grain)+(fine-.5)*.012;
  float shade=0.;
  if(uLen>.5){
    float n=clamp(uLen*.42,8.,34.); float j=.35+.65*fine;
    for(float i=0.;i<34.;i++){ if(i>=n) break;
      float s=(i+j)/n; vec2 q=px-uDir*s*uLen*uDpr;
      float hq=type(q,log2(1.+s*uLen*uDpr*.05));
      if(hq>.02){ float a=hq*(1.-inked(q/uDpr,0.))*(1.-s*.72); shade=max(shade,a); if(shade>.97) break; } } }
  shade*=uRise;
  vec3 dark=mix(uPaper*uPaper*.62,uInk,.32);
  float contact=type(px,log2(6.*uDpr))*(1.-m)*uRise;
  col=mix(col,dark,shade*(1.-t*up)*.62);
  col=mix(col,dark,contact*(1.-t)*.24);
  float e=1.1*uDpr; vec2 g=vec2(type(px+vec2(e,0),1.)-type(px-vec2(e,0),1.),type(px+vec2(0,e),1.)-type(px-vec2(0,e),1.));
  float facing=dot(g,normalize(uDir));
  vec3 face=mix(uPaper,vec3(1.),.42)*(.985+.03*grain);
  face+=clamp(facing,0.,1.)*.22; face=mix(face,dark,clamp(-facing,0.,1.)*.62);
  col=mix(col,face,t*up);
  float d=dots(c); float cover=t;
  if(d>.0){ vec2 r=mat2(.924,-.383,.383,.924)*c/4.3; float dot_=length(fract(r)-.5); cover*=mix(1.,smoothstep(.43,.34,dot_),d); }
  float salt=smoothstep(.86,.97,vn(c*1.25+3.)*.6+grain*.45);
  float body=(.9+.1*vn(c*.12))*(1.-salt*.55);
  vec3 ink=uInk*(1.+.35*(grain-.5));
  col=mix(col,ink,cover*m*body);
  col=mix(col,ink,(1.-t)*m*type(px,2.)*.10);
  float r=distance(c,uLamp)/(uRes.y/uDpr); 
  col*=1.-uDusk*smoothstep(.12,.9,r)*.36; col=mix(col,col*vec3(1.03,.985,.93),uDusk*.6);
  o=vec4(col,1.);
}`;

export class Relief {
  private gl: WebGL2RenderingContext | null;
  private prog!: WebGLProgram;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private sheet = document.createElement('canvas');
  private dpr = 1;
  private w = 0;
  private h = 0;
  private queued = 0;
  blocks: Block[] = [];
  paper = '#f2a7b5';
  ink = '#123329';
  /** 0 at waking, 1 at evening, above 1 after dark. */
  day = 0;
  rise = 1;
  dusk = 0;

  constructor(public canvas: HTMLCanvasElement) {
    this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => { this.boot(); this.upload(); this.draw(); });
    this.boot();
  }
  get works() { return !!this.gl; }

  private boot() {
    const gl = this.gl;
    if (!gl) return;
    const make = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    this.prog = gl.createProgram()!;
    gl.attachShader(this.prog, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(this.prog, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(this.prog);
    gl.useProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(this.prog, 'p');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uType', 'uRes', 'uDpr', 'uPaper', 'uInk', 'uDir', 'uLen', 'uDusk', 'uRise', 'uBox', 'uState', 'uCount', 'uLamp']) this.u[n] = gl.getUniformLocation(this.prog, n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  layout(w: number, h: number, blocks: Block[]) {
    this.blocks = blocks.slice(0, 4);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.round(w);
    this.h = Math.round(h);
    const W = Math.round(this.w * this.dpr), H = Math.round(this.h * this.dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';
    this.upload();
    this.draw();
  }
  private upload() {
    const gl = this.gl;
    this.sheet.width = this.canvas.width;
    this.sheet.height = this.canvas.height;
    const c = this.sheet.getContext('2d')!;
    c.fillStyle = '#000';
    c.fillRect(0, 0, this.sheet.width, this.sheet.height);
    c.scale(this.dpr, this.dpr);
    c.fillStyle = '#fff';
    for (const b of this.blocks) drawSetting(c, b.setting, b.x, b.y);
    if (!gl) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, this.sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  request() {
    if (!this.queued) this.queued = requestAnimationFrame(() => { this.queued = 0; this.draw(); });
  }
  draw() {
    const gl = this.gl;
    if (!gl || !this.w) return;
    const { u } = this;
    const t = Math.min(1, Math.max(0, this.day));
    const angle = (0.24 + t * 0.52) * Math.PI;
    const box = new Float32Array(16), state = new Float32Array(8);
    this.blocks.forEach((b, i) => {
      box.set([b.x, b.y - 6, b.x + b.w, b.y + b.h + 2], i * 4);
      state.set([b.ink, b.dots ? 1 : 0], i * 2);
    });
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(u.uDpr, this.dpr);
    gl.uniform3fv(u.uPaper, hexToRgb(this.paper));
    gl.uniform3fv(u.uInk, hexToRgb(this.ink));
    gl.uniform2f(u.uDir, Math.cos(angle), Math.sin(angle));
    gl.uniform1f(u.uLen, 7 + Math.pow(t, 1.5) * 74);
    gl.uniform1f(u.uDusk, this.dusk);
    gl.uniform1f(u.uRise, this.rise);
    gl.uniform4fv(u.uBox, box);
    gl.uniform2fv(u.uState, state);
    gl.uniform1i(u.uCount, this.blocks.length);
    gl.uniform2f(u.uLamp, this.w * 0.5, Math.min(this.h, 720) * 0.36);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  destroy() {
    cancelAnimationFrame(this.queued);
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl = null;
  }
}
