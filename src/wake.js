import * as T from 'three'
import { bend, bounds } from './land.js'
import { dusk } from './night.js'
import { granulation } from './pigment.js'
import { freighterLength, freighterWidth } from './riverFreighter.js'
import { waterLevel } from './tidalReach.js'

// A thin, horizontal patch just above the water. Hull-local coordinates
// follow the course, while the fine ripples stay in the surrounding water.
const cargoScale = freighterLength / 1.276
export function makeWake(kind) {
  const plane = new T.PlaneGeometry(3.12, 1.62, 24, 1).rotateX(-Math.PI / 2).translate(-0.84, 0, 0)
  const material = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    defines: kind === 'freighter' ? { FREIGHT: 1 } : {},
    uniforms: {
      dusk,
      grain: { value: granulation() },
      flow: { value: new T.Vector4() },
      beam: {
        value:
          kind === 'freighter'
            ? freighterWidth / (0.224 * cargoScale)
            : kind === 'junk'
              ? 1.16
              : kind === 'dragon'
                ? 0.84
                : 1,
      },
    },
    vertexShader: `
    varying vec2 keel, board;
    #ifdef FREIGHT
      varying vec2 reflectedDir;
    #endif
    uniform vec4 flow;
    void main(){
      keel=position.xz;
      #ifdef FREIGHT
        reflectedDir=vec2(normalize(modelViewMatrix[0].xyz).z,normalize(modelViewMatrix[2].xyz).z);
      #endif
      vec3 p=position;
      // Let the stern finish passing before the trail curves into the bend.
      float aft=max(0.,-p.x-.59);
      p.z += flow.z*aft*aft;
      vec4 world=modelMatrix*vec4(p,1.);
      board=world.xz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
    fragmentShader: `
    varying vec2 keel,board;
    #ifdef FREIGHT
      varying vec2 reflectedDir;
    #endif
    uniform sampler2D grain;
    uniform vec4 flow;
    uniform vec3 dusk;
    uniform float beam;
    float crest(float x,float width) {
      float d=x/(width+min(.02,fwidth(x))*.4);
      return exp(-d*d);
    }
    void main(){
      if(max(abs(board.x),abs(board.y))>flow.w)discard;
      float rate=flow.x, t=dusk.z, phase=flow.y;
      float bow=.638-keel.x, aft=bow-1.276;
      float extent=1.38+1.38*rate;
      float fade=smoothstep(-.035,.085,bow)*(1.-smoothstep(.54,extent,bow));
      float d=max(0.,bow);
      float side=keel.y;
      vec4 a=texture2D(grain,board*.93+vec2(.052,-.092)*t);
      vec4 b=texture2D(grain,vec2(d-.17*t,side)*vec2(.94,1.83)+.038*a.rg+phase);
      float chop=(a.r-.5)*.088+(a.g-.5)*.022+(b.r-.5)*.043;
      float w=abs(side)+chop*(.29+.66*d);
      float flecks=smoothstep(.24,.75,b.g*.65+a.b*.35+.26*(a.r-.5));

      // A narrow bow curl spreads into a broken train of diverging waves.
      float edge=beam*(.043+.081*(1.-exp(-d*7.)))+(.072+.036*rate)*d+.1*max(0.,d-.69);
      float roll=6.5*d-2.65*t+5.4*side+phase;
      float rim=w-edge-.011*sin(roll);
      float comb=.38+.58*smoothstep(-.76,.82,sin(roll)+chop*14.);
      float width=.008+.009*d;
      float foam=crest(rim,width)*(.31+.69*flecks)*comb;
      float under=crest(rim+.024,width*2.2);
      float outward=smoothstep(.15,.88,d)*crest(rim-.037-.041*d-.016*sin(roll+1.2),width*.65);
      foam+=outward*flecks*(.62+.28*cos(roll));
      float lip=w-beam*(.041+.071*(1.-pow(min(1.,abs(keel.x)/.638),4.)));
      foam+=crest(lip-.013,.014)*(.24+.57*flecks)*(1.-smoothstep(1.08,1.37,bow));

      // Transverse crests bow out behind the stern. A darker trough and
      // intermittent bubbles give the churn depth without an opaque decal.
      float trail=max(aft,0.);
      float spread=beam*.087+trail*.194;
      float centre=smoothstep(-.067,.091,aft)*crest(w,spread);
      float eddy=sin(22.*side+4.8*trail+phase-t*1.3)*.024;
      float curl=sin((aft+.88*w*w/(.12+trail)+chop*2.+eddy)*25.-t*4.55+phase);
      float swirl=crest(w-spread+.023*cos(roll),.029+trail*.017);
      foam+=centre*(.12+flecks*.53)*smoothstep(.1,.95,curl);
      foam+=swirl*smoothstep(-.22,.05,aft)*(.13+.51*flecks)*comb;
      float boils=smoothstep(.47,.78,b.r*.46+b.b*.37+a.g*.17);
      foam+=centre*boils*(.58+.28*sin(13.*aft+phase-t*3.));
      float stern=smoothstep(-.08,.036,aft)*(1.-smoothstep(.02,.39,aft));
      foam+=stern*crest(w-.054+eddy,.034)*(.15+.53*flecks);
      float shade=under*.31+centre*(.36-.19*curl);
      float value=clamp(foam+shade,0.,1.);
      vec3 light=mix(vec3(.98,1.,.92),vec3(.39,.62,.77),dusk.y);
      vec3 deep=mix(vec3(.065,.28,.35),vec3(.012,.043,.114),dusk.y);
      vec3 rgb=mix(deep,light,smoothstep(.0,.53,foam));
      float opacity=value*fade*min(1.,rate*1.6)*(1.-smoothstep(.67,.805,abs(side)));
      #ifdef FREIGHT
        // The deeper hull casts a close shadow. Break the two mast
        // reflections up in the moving water, shortening them from above.
        vec2 uv=keel+vec2(chop*.43,chop*.66);
        float body=1.-smoothstep(.83,1.15,length(vec2(uv.x/.625,uv.y/.181)));
        float reflection=0.;
        for(int i=1;i<6;i++){
          float h=float(i)*.105;
          vec2 q=uv-reflectedDir*h;
          float masts=min(abs(q.x+.079),abs(q.x-.32)+h*.04);
          float ink=1.-smoothstep(.018,.14,masts);
          reflection=max(reflection,ink*(1.-smoothstep(.0,.108,abs(q.y)))*(1.-h));
        }
        float stain=(.42*body+.34*reflection*(.24+flecks))*(1.-smoothstep(.56,.71,keel.x));
        vec3 tint=mix(vec3(.106,.068,.041),vec3(.014,.022,.037),dusk.y);
        float undercoat=stain*(1.-opacity);
        rgb=(rgb*opacity+tint*undercoat)/max(.0001,opacity+undercoat);
        opacity+=undercoat;
      #endif
      gl_FragColor=vec4(rgb,opacity);
      #include <colorspace_fragment>
    }`,
  })
  const wake = new T.Mesh(plane, material)
  wake.name = kind
  wake.visible = false
  return wake
}

export function driftWake(wake, x, z, yaw, speed, phase, scale = 1, wakeCurve = 0) {
  const sea = wake.name === 'junk',
    freight = wake.name === 'freighter',
    size = freight ? cargoScale : sea ? 0.91 / 0.638 : wake.name === 'dragon' ? 0.915 : 1
  const dir = Math.cos(yaw)
  const offset = 1.5 * size
  // Quadratic correction from the river centreline behind this boat.
  const curve = freight
    ? wakeCurve * size
    : sea
      ? 0
      : (dir * (bend(x - offset * dir) - bend(x) - offset * Math.sin(yaw))) / (size * 2.25)
  const edge = bounds.width / 2
  // Freight can leave through either rim. Its route continues past the
  // visible water so the world-space mask clips the very last foam.
  const exit = freight ? 1 : 1 - T.MathUtils.smoothstep(Math.sign(dir) * x - edge, 0.5, 1.34)
  const rate = T.MathUtils.clamp(speed / 0.39, 0, 1.19) * exit
  wake.position.set(x, waterLevel + 0.004, z)
  wake.scale.set(size * scale, 1, size * scale)
  wake.rotation.y = yaw
  wake.material.uniforms.flow.value.set(rate, phase, curve, edge)
  wake.visible = scale > 0.001 && rate > 0.001
}
