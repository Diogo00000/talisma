// A bola no centro do relvado, desenhada na placa gráfica. Roda sozinha, devagar, e com o dedo
const VQ=`attribute vec2 a;void main(){gl_Position=vec4(a.x*2.-1.,a.y*2.,0.,1.);}`;
const FQ=`precision highp float;uniform vec2 T,rola;uniform float ent,D,sai,E;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
void main(){vec2 p=gl_FragCoord.xy/D;p.y=T.y-p.y;vec2 u=(p-vec2(T.x*.5,T.y*.36))/E/(1.+sai*sai*2.2);
 float pe=1./(.62+u.y*.62);vec2 g=vec2(u.x*pe,(u.y)*pe*1.75);g*=1.+(1.-ent)*.5;
 float fx=mix(.5,smoothstep(-.12,.12,sin(g.y*6.+.6)),smoothstep(-.42,-.05,u.y));vec3 c=mix(vec3(.010,.115,.062),vec3(.018,.165,.088),fx);
 float gr=ru(vec2(g.x*420.,g.y*150.))*.6+ru(g*70.)*.4;c*=.62+.76*gr;
 float r=length(g),li=smoothstep(.013,.007,abs(r-.62)*1.)+smoothstep(.011,.006,abs(g.y));li=clamp(li,0.,1.)*(.72+.35*gr);c=mix(c,vec3(.86,.95,.9),li*.85);
 float R=.205;vec2 bc=vec2(0.,-.168);vec2 so=(u-vec2(.065,.040))/vec2(.25,.058);c*=1.-.82*exp(-dot(so,so)*1.1);
 float lz=exp(-dot(u-vec2(-.12,-.1),u-vec2(-.12,-.1))*3.2);c*=.18+1.7*lz;c+=vec3(.0,.10,.06)*exp(-dot(u-vec2(-.5,-.6),u-vec2(-.5,-.6))*3.);
 vec2 b=(u-bc)/R;float d=length(b);
 if(d<1.02){vec3 N=vec3(b,sqrt(max(0.,1.-d*d)));mat3 M=rx(rola.y+.30)*ry(rola.x+.42);vec3 o=M*N;
  // Icosaedro truncado: 12 pentágonos pretos e 20 hexágonos brancos, com as medidas certas
  float p1=0.,h1=0.,h2=0.;vec3 pc=vec3(0.),hc=vec3(0.);
  #define P(vv) {vec3 c0=vv;float k=dot(o,c0);if(k<0.){k=-k;c0=-c0;}if(k>p1){p1=k;pc=c0;}}
  #define X(vv) {vec3 c0=vv;float k=dot(o,c0);if(k<0.){k=-k;c0=-c0;}if(k>h1){h2=h1;h1=k;hc=c0;}else if(k>h2)h2=k;}
  P(vec3(0.,.52573,.85065))P(vec3(0.,-.52573,.85065))P(vec3(.52573,.85065,0.))P(vec3(-.52573,.85065,0.))P(vec3(.85065,0.,.52573))P(vec3(-.85065,0.,.52573))
  X(vec3(.57735,.57735,.57735))X(vec3(-.57735,.57735,.57735))X(vec3(.57735,-.57735,.57735))X(vec3(.57735,.57735,-.57735))
  X(vec3(.35682,0.,.93417))X(vec3(-.35682,0.,.93417))X(vec3(.93417,.35682,0.))X(vec3(.93417,-.35682,0.))X(vec3(0.,.93417,.35682))X(vec3(0.,.93417,-.35682))
  float dp=p1*.97415-h1,px=1.6/(R*E*D),pn=smoothstep(-px*.35,px*.35,dp),junta=min(abs(dp)/.62,mix(h1-h2,9.,pn)/.71);
  // Cada gomo é ligeiramente almofadado e afunda na costura
  vec3 ce=mix(hc,pc,step(.5,pn));float co=1.-smoothstep(0.,.085,junta);vec3 no=normalize(o+(o-ce*dot(o,ce))*co*1.5);vec3 Q=normalize(no*M);
  float cs=1.-smoothstep(.006,.006+px*1.6,junta),gr2=ru(o.xy*90.+o.z*70.)-.5;
  vec3 k=mix(vec3(.90,.925,.91),vec3(.018,.022,.021),pn);k*=1.+gr2*.07;k=mix(k,vec3(.05,.06,.055),cs*.9);
  vec3 lu=normalize(vec3(-.48,-.72,.58));float l=max(dot(Q,lu),0.),ao=1.-.55*smoothstep(.1,1.,N.y);
  vec3 cor=k*(.13+1.02*l)*ao+k*vec3(.02,.20,.11)*max(N.y,0.);
  cor+=pow(max(dot(reflect(vec3(0.,0.,-1.),Q),lu),0.),22.)*.20*(1.-cs)+pow(max(dot(reflect(vec3(0.,0.,-1.),Q),normalize(vec3(.75,-.45,.35))),0.),14.)*vec3(.05,.10,.08);
  cor+=pow(1.-N.z,3.5)*vec3(.03,.13,.08);c=mix(cor,c,smoothstep(1.-px,1.+px*.5,d));}
 float f=smoothstep(T.y*.60,T.y*.40,p.y)*smoothstep(-.02,.10,p.y/T.y+.02);c=pow(max(c,0.),vec3(.86));f*=1.-smoothstep(.35,1.,sai);gl_FragColor=vec4(c*f*ent,f*ent);}`;
export class Bola{
  constructor(tela){
    this.c=tela;this.rola=[0,0];this.vr=[.25,0];this.ent=0;this.sai=0;this.vivo=false;
    this.calma=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.g=tela.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});if(!this.g)return;
    this.prepara();
    tela.addEventListener('webglcontextlost',e=>e.preventDefault());tela.addEventListener('webglcontextrestored',()=>{this.prepara();this.pinta()});
    let u=null;
    tela.onpointerdown=e=>{u=[e.clientX,e.clientY];try{tela.setPointerCapture(e.pointerId)}catch{/* sem captura */}};
    tela.onpointermove=e=>{if(!u)return;const x=e.clientX-u[0],y=e.clientY-u[1];this.vr=[x*.6,-y*.6];this.rola[0]+=x*.014;this.rola[1]-=y*.014;u=[e.clientX,e.clientY];this.mao=true;if(this.calma)this.pinta()};
    tela.onpointerup=tela.onpointercancel=()=>{u=null;this.mao=false};
    addEventListener('resize',()=>this.pinta());document.addEventListener('visibilitychange',()=>this.ciclo());
  }
  prepara(){
    const g=this.g,p=g.createProgram();
    for(const[t,s]of[[g.VERTEX_SHADER,VQ],[g.FRAGMENT_SHADER,FQ]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)&&!g.isContextLost())console.error(g.getShaderInfoLog(o));g.attachShader(p,o)}
    g.bindAttribLocation(p,0,'a');g.linkProgram(p);g.useProgram(p);this.u=Object.fromEntries(['T','D','E','ent','sai','rola'].map(n=>[n,g.getUniformLocation(p,n)]));
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,-1,1,-1,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  }
  mostra(sim){this.vivo=sim;if(sim){this.sai=0;this.saindo=false;this.ent=this.calma?1:0;this.pinta()}this.ciclo()}
  // A bola vem na direção de quem vê
  parte(){this.saindo=true}
  ciclo(){
    if(!this.vivo||document.hidden||!this.g){cancelAnimationFrame(this.r);this.r=0;return}
    if(this.r)return;let a=performance.now();
    const f=x=>{const d=Math.min(.04,(x-a)/1000);a=x;
      this.ent+=(1-this.ent)*Math.min(1,d*3.2);if(this.ent>.998||this.calma)this.ent=1;if(this.saindo)this.sai=Math.min(1,this.sai+d/.72);
      if(!this.mao&&!this.calma){this.rola[0]+=this.vr[0]*d;this.rola[1]+=this.vr[1]*d;this.vr[0]+=(.25-this.vr[0])*d*1.2;this.vr[1]-=this.vr[1]*d*1.2}
      this.pinta();this.r=requestAnimationFrame(f)};
    this.r=requestAnimationFrame(f)}
  pinta(){
    const g=this.g,c=this.c,W=c.clientWidth,H=c.clientHeight;if(!g||!W||!this.vivo)return;
    const D=Math.min(2,devicePixelRatio||1),w=Math.round(W*D),h=Math.round(H*D);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
    g.viewport(0,0,w,h);g.uniform2f(this.u.T,W,H);g.uniform1f(this.u.D,D);g.uniform1f(this.u.E,Math.min(W,H*.62));g.uniform1f(this.u.ent,this.ent);g.uniform1f(this.u.sai,this.sai);g.uniform2f(this.u.rola,...this.rola);g.drawArrays(g.TRIANGLE_STRIP,0,4)}
}
