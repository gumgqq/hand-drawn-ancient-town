import { nightShader } from './night.js'
import * as T from 'three'

// A periodic noise tile with independent pigment, brush and paper scales.
// Attached to each model's local coordinates so turning the camera or
// walking through a street never slides the brushwork across a surface.
let tile
export function granulation() {
  if (tile) return tile
  const n = 256,
    bytes = new Uint8Array(n * n * 4)
  let seed = 11653
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const field = Float32Array.from({ length: n * n }, random)
  function sample(x, y, nx, ny) {
    const u = (x * nx) / n,
      v = (y * ny) / n,
      i = Math.floor(u),
      j = Math.floor(v)
    const at = (a, b) => field[(a % nx) + n * (b % ny)]
    const smooth = (t) => t * t * (3 - 2 * t)
    const mix = (a, b, t) => a + (b - a) * smooth(t)
    return mix(mix(at(i, j), at(i + 1, j), u - i), mix(at(i, j + 1), at(i + 1, j + 1), u - i), v - j)
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      bytes[i] = 255 * (0.48 * sample(x, y, 8, 8) + 0.3 * sample(x, y, 20, 20) + 0.22 * sample(x, y, 68, 68))
      bytes[i + 1] = 255 * (0.55 * sample(x, y, 16, 102) + 0.45 * sample(x, y, 38, 223))
      bytes[i + 2] = 255 * field[i / 4]
      bytes[i + 3] = 255 * sample(x, y, 5, 4)
    }
  tile = new T.DataTexture(bytes, n, n)
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.generateMipmaps = true
  tile.minFilter = T.LinearMipMapLinearFilter
  tile.magFilter = T.LinearFilter
  tile.needsUpdate = true
  return tile
}
// The wash is shared by all Ink materials, including houses under construction.
const atmosphere = { value: new T.Vector4() }
const landscape = { value: null }
const seasonMix = { value: new T.Vector4(1, 0, 0, 0) }
export function setWash({ spring, summer, autumn, winter, rain, snow }, map, extent = 0) {
  landscape.value = map
  seasonMix.value.set(spring, summer, autumn, winter)
  atmosphere.value.set(summer + 2 * autumn + 3 * winter, rain, snow, extent)
}
export function brush(shader) {
  shader.uniforms.seasonMix = seasonMix
  shader.uniforms.atmosphere = atmosphere
  shader.uniforms.landscape = landscape
  shader.uniforms.pigments = { value: granulation() }
  shader.vertexShader =
    'attribute float surface,finish; varying vec3 washPos; varying vec3 washFace;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n washPos=position; washFace=vec3(surface,abs(normal.y),finish);',
    )
  shader.fragmentShader =
    'uniform sampler2D pigments,landscape; varying vec3 washPos; varying vec3 washFace; uniform vec4 atmosphere,seasonMix;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
  #include <color_fragment>
  vec2 sheet=washPos.xz+washPos.y*vec2(.498,1.27)+washPos.z*vec2(.21,.012);
  vec4 p=texture2D(pigments,sheet*.67);
  vec4 q=texture2D(pigments,sheet*.178+vec2(.531,.07));
  float wash=(p.r-.5)*.35+(p.g-.5)*.158+(p.b-.5)*.079+(q.r-.5)*.375;
  float leaf=smoothstep(.006,.071,diffuseColor.g-diffuseColor.r)*smoothstep(.01,.092,diffuseColor.g-diffuseColor.b);
  // Ground, vegetation, masonry and paths have separate snow masks.
  // A zero surface keeps clothing, lantern light and moving boats untouched.
  bool tidal=washFace.z>5.5;
  bool water=tidal || (washFace.z>3.5 && washFace.z<4.5);
  vec2 townUV=townPos.xz*dusk.x+.5;
  vec3 baseColor=diffuseColor.rgb;
  if(washFace.x>.5) {
    float wet=atmosphere.y, snow=atmosphere.z;
    float top=smoothstep(.43,.96,washFace.y);
    bool ground=washFace.x<1.5;
    bool garden=washFace.x<2.5;

    vec3 col=diffuseColor.rgb;
    if(!water){
      float lum=dot(col,vec3(.29,.58,.13));
      if(garden && washFace.z<4.5) {
        float foliage=smoothstep(-.023,.035,col.g-col.r)*smoothstep(.006,.067,col.g-col.b);
        float grass=ground?smoothstep(.26,.52,lum):0.;
        float mottle=smoothstep(.24,.72,q.a+.33*(p.r-.5));
        vec3 spring=mix(col,col*vec3(.91,1.025,1.16)+vec3(.006,.011,.019),foliage);
        vec3 summer=mix(col,col*vec3(.46,.84,.92)+vec3(.0,.014,.031),foliage);
        vec3 ochre=mix(vec3(1.9,.345,.097),vec3(1.67,1.03,.24),mottle);
        ochre=mix(ochre,vec3(1.21,1.,.455),grass);
        vec3 autumn=mix(col,(lum+.031)*ochre,foliage*.93);
        vec3 winter=mix(col,vec3(.69,.84,.9)*(lum+.06),foliage*.86);
        col=spring*seasonMix.x+summer*seasonMix.y+autumn*seasonMix.z+winter*seasonMix.w;
      }
      col*=mix(vec3(1.),vec3(.68,.78,.83),wet);
      col+=wet*top*vec3(.038,.066,.085)*smoothstep(.49,.66,p.r);
      float frost=max(snow,seasonMix.w*(.67-.36*wet));
      float cover=ground?smoothstep(-.1,.0,washPos.y):washFace.x<2.5?1.:washFace.x>3.5?.45:smoothstep(.12,.3,washPos.y);
      vec3 white=mix(vec3(.61,.74,.81),vec3(.98,1.,1.),p.r);
      col=mix(col,white,cover*frost*smoothstep(.03,.68,top+.5*(q.r-.52))*.93);
    }
    diffuseColor.rgb=col;
  }
  float pool=1.-smoothstep(.0,.035+fwidth(p.r),abs(p.r-.43));
  diffuseColor.rgb*=1.+wash+leaf*(p.r-.5)*.64-.048*pool;
  diffuseColor.rgb+=vec3(.07,.048,.018)*max(0.,q.a-.52);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.79,.935,1.06),leaf*(1.-q.a));

  // The grain is fixed to each part, even on a moving boat or a sleeve.
  bool fired=washFace.z>2.5 && washFace.z<3.5;
  vec3 dye=diffuseColor.rgb;
  float timber=smoothstep(.034,.18,dye.r-dye.b)*(1.-smoothstep(.50,.84,dye.r));
  float stone=1.-smoothstep(.032,.15,max(dye.r,dye.b)-min(dye.r,dye.b));
  vec4 fibre=texture2D(pigments,sheet*vec2(1.37,1.84)+.031*p.ra);
  float tooth=(fibre.b-.5)*.135+(fibre.r-.5)*.25;
  if(fired){
    // Thin azurite over ink tile, or warm orpiment over ochre glaze.
    // Keep the ink at the lap and leave the crown comparatively clean.
    float slate=1.-smoothstep(.015,.104,dye.r-dye.b);
    float poolInk=1.-smoothstep(.18,.74,.66*p.a+.34*fibre.r);
    dye*=1.035+.63*tooth+.205*(p.a-.5)+.145*(washFace.y-.83);
    dye*=mix(vec3(1.02,.969,.88),vec3(.80,1.04,1.126),slate);
    dye*=mix(vec3(1.),vec3(.69,.78,.81),poolInk);
    dye+=mix(vec3(.034,.025,.009),vec3(.018,.033,.038),slate)*smoothstep(.55,.87,fibre.a);
  }else if(water){
    vec3 eye=isOrthographic ? vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)
      : normalize(cameraPosition-townPos);
    vec2 dir=eye.xz/max(.1,length(eye.xz));
    vec2 along=vec2(dot(townPos.xz,vec2(dir.y,-dir.x)),dot(townPos.xz,dir));
    vec4 swell=texture2D(pigments,along*vec2(.086,.152)+dusk.z*vec2(.008,-.016));
    vec4 wave=texture2D(pigments,along*vec2(.193,.344)+swell.aa*.083+vec2(.011,.039)*dusk.z);
    float nearBank=texture2D(landscape,townUV).r;
    float shelf=pow(nearBank,3.1);
    // The raised shore ribbons and the centre share the same water pigments.
    vec3 lake=mix(vec3(.095,.354,.368),vec3(.072,.29,.354),smoothstep(.41,.72,baseColor.b));
    lake=mix(lake,vec3(.084,.31,.26),1.-smoothstep(.31,.49,baseColor.b));
    lake=mix(lake,vec3(.45,.704,.586),shelf*(.71+.37*(q.r-.5)));
    if(tidal && townPos.z>7. && townPos.x> -19.){
      vec3 openWater=lake;
      // Long ochre silt streaks run along the channel, independently of
      // camera rotation. The current breaks up over the shallows.
      vec2 reach=vec2(townPos.x,townPos.z+.31*townPos.x);
      vec4 silt=texture2D(pigments,reach*vec2(.025,.145)+vec2(-.008*dusk.z,0.));
      vec4 thread=texture2D(pigments,reach*vec2(.107,.47)+silt.aa*.082-vec2(.021*dusk.z,0.));
      float shoal=smoothstep(.28,.98,nearBank+.45*(silt.r-.53)+.19*(thread.g-.5));
      vec3 deep=mix(vec3(.082,.223,.238),vec3(.224,.336,.295),silt.a);
      lake=mix(deep,vec3(.54,.482,.29),.64*shoal+.19*silt.r);
      lake*=.76+.43*silt.r+.18*thread.g;
      lake+=vec3(.11,.13,.113)*smoothstep(.63,.86,thread.g+.19*(wave.g-.5));

      // An intermittent tidal bore runs west against the current. A low
      // green face rolls into a feathered white crest and trailing combs.
      float t=mod(dusk.z+10.,68.);
      float bend=reach.y-18.5;
      float d=reach.x-28.+1.20*t-.037*bend*bend-.42*sin(.86*bend+.34*t);
      if(d> -2. && d<10.){
        vec4 spray=texture2D(pigments,vec2(reach.y*.41,d*.77)-vec2(.03,.083)*t);
        float fold=d+.42*(silt.g-.5)+.24*(spray.r-.5)+.11*(spray.g-.5);
        float foam=smoothstep(.21,.74,.58*spray.g+.42*wave.g+.19*(spray.b-.5));
        float bore=1.-smoothstep(.04,.38+.28*foam,abs(fold-.15));
        float face=1.-smoothstep(.0,.54,abs(fold+.32));
        float trail=max(0.,fold-.18);
        float eddy=sin(10.*trail-1.2*t+4.*silt.r+3.*spray.r);
        float bubbles=smoothstep(.0,.5,trail)*exp(-.54*trail)*(.48+.38*eddy+.43*foam);
        float strength=(1.-.74*smoothstep(.8,1.,nearBank))*smoothstep(0.,2.,t);
        lake=mix(lake,vec3(.026,.139,.141),face*.82*strength);
        lake=mix(lake,vec3(.89,.903,.793),strength*clamp(bore*(.57+.61*foam)+bubbles,0.,1.));
      }
      // The outer sea is a single continuous plane. Feather the sediment
      // at the two mouths without drawing a second, raised strip of water.
      float boundary=max(townPos.x,townPos.z)+.48*(silt.a-.5)+.29*(thread.g-.5);
      float plume=(1.-smoothstep(24.6,28.1,boundary))
        *smoothstep(-19.,-15.,townPos.x)*smoothstep(7.,10.,townPos.z);
      lake=mix(openWater,lake,plume);
    }
    lake*=.78+.34*swell.a+.12*(wave.g-.5);
    // Broken, foreshortened silhouettes. Shift samples away from the eye
    // according to elevation so the reflection shortens in a plan view.
    float reflection=0.,trees=0.;
    vec2 drift=vec2(wave.g-.5,swell.g-.5)*vec2(.35,.15);
    for(int j=0;j<4;j++){
      float reach=.19+float(j)*.54;
      vec4 sampleAt=texture2D(landscape,townUV+dusk.x*(drift-dir*reach));
      float image=smoothstep(.0,.55,sampleAt.g*4.63-reach*eye.y/max(.2,length(eye.xz))+.15)*(1.-.36*reach);
      if(image>reflection)trees=sampleAt.b;
      reflection=max(reflection,image);
    }
    vec3 reflected=mix(vec3(.182,.122,.077),vec3(.014,.093,.072),trees);
    lake=mix(lake,reflected,reflection*(.62+.22*wave.g));
    float crest=smoothstep(.68,.89,wave.g+.24*(swell.g-.5));
    float lace=smoothstep(.94,.982,nearBank+(wave.r-.5)*.116);
    lake+=vec3(.35,.36,.306)*(crest*(.27+.82*swell.r)+lace*.31);
    dye=mix(lake,vec3(.377,.531,.575),.53*seasonMix.w);
    dye*=mix(vec3(1.),vec3(.7,.79,.91),atmosphere.y);
  }else if(washFace.x<.5){
    // Fine crossed threads and softer transitions on clothing.
    vec4 thread=texture2D(pigments,vec2(sheet.y,-sheet.x)*4.1);
    dye*=1.+.117*(thread.g+fibre.g-1.)+tooth*.36;
    // A light mineral ground under the local pigments, retaining dark
    // calligraphy on the face. No screen-space grain on the eyes.
    float bodyLight=dot(baseColor,vec3(.28,.58,.14));
    float pale=smoothstep(.23,.76,bodyLight);
    dye=mix(dye,baseColor,.16+.26*pale);
    dye*=mix(vec3(.98,1.012,1.032),vec3(1.016,.992,.949),pale);
  }else{
    vec4 rings=texture2D(pigments,vec2(sheet.x*.43,sheet.y*1.98+.065*fibre.a));
    float pores=tooth+.41*(fibre.a-.5)-.10*smoothstep(.68,.9,p.b);
    float grain=(rings.g-.5)*.49+.23*(rings.r-.5);
    float leaves=.63*(fibre.r-.5)+.33*(fibre.a-.5)+.14*(fibre.b-.5);
    float textureWeight=mix(pores,grain,timber);
    textureWeight=mix(textureWeight,leaves,leaf);
    dye*=1.+textureWeight;
    dye+=vec3(.047,.045,.038)*stone*smoothstep(.64,.89,fibre.b);
    if(abs(washFace.x-3.)<.01 && washFace.z<.5){
      // Fine cinnabar posts and warm shell-white plaster. Let the
      // underlying vertical wash show through the timber grain.
      float red=smoothstep(.042,.205,baseColor.r-baseColor.g);
      float white=smoothstep(.34,.75,baseColor.g)*stone;
      vec3 glaze=mix(vec3(.94,1.01,1.035),vec3(1.055,.912,.89),red);
      dye*=mix(glaze,vec3(1.025,1.009,.948),white);
      dye*=1.+(.5-q.a)*.13*(1.-washFace.y);
    }
  }
  if(!water && washFace.x>.5 && washFace.x<1.5){
    float contact=texture2D(landscape,townUV).a*smoothstep(.43,.96,washFace.y);
    dye*=vec3(1.)-vec3(.48,.39,.31)*contact;
    if(washFace.y>.96 && washPos.y>=-.01){
      // Broad, continuous washes keep large open meadows from tiling.
      vec4 haze=texture2D(pigments,townPos.xz*.052);
      dye=mix(dye,baseColor,.18*(1.-max(atmosphere.x/3.,atmosphere.z))*(1.-contact));
      dye*=.96+.17*(haze.r-.5);
    }
  }
  diffuseColor.rgb=max(vec3(.001),dye);
 `,
    )
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float edgeWash=1.-smoothstep(.05,.4,abs(normal.z));
    // Paving and the dry quays absorb sunlight, even at grazing angles.
    bool paving = abs(washFace.x-4.)<.01 || (abs(washFace.x-1.)<.01 && !water && washPos.y<.04);
    float burnish=paving?.003:fired?.073:water?.08:.014;
    vec3 keyDir=normalize(mat3(viewMatrix)*vec3(-.47,.84,.37));
    vec3 viewDir=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
    float glint=pow(max(0.,dot(normal,normalize(viewDir+keyDir))),fired?22.:12.);
    outgoingLight+=burnish*glint*vec3(1.,.94,.83)*(.37+atmosphere.y*.42)*(1.-.83*dusk.y);
    outgoingLight*=1.-edgeWash*(washFace.x<.5?.22:.12);
    if(!water && !paving && (washFace.x<.5 || washFace.x>2.5)){
      // Dark blue-grey outer contour, feathered into the local colour.
      float nib=1.-smoothstep(.008,.155,abs(normal.z));
      outgoingLight*=mix(vec3(1.),vec3(.52,.565,.61),nib);
    }
    float farWash = isOrthographic ? smoothstep(50.,65.,vViewPosition.z)*smoothstep(4.,18.,atmosphere.w) : smoothstep(7.,31.,length(vViewPosition));
    vec3 mist=mix(vec3(.56,.655,.61),vec3(.164,.22,.295),dusk.y);
    outgoingLight=mix(outgoingLight,mist,farWash*(.095+.073*atmosphere.y));
    #include <opaque_fragment>`,
  )
  nightShader(shader)
}

// Depth discontinuities supply outlines only at visible silhouettes.
// Absorb wide shadow edges into a soft wash, and preserve warm paper lights.
export function painting(renderer) {
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: Math.min(2, renderer.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(1, 1),
  })
  target.texture.colorSpace = T.SRGBColorSpace
  const scale = new T.Vector2()
  const shader = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      picture: { value: target.texture },
      rangeMap: { value: target.depthTexture },
      pixel: { value: scale },
      paper: { value: granulation() },
      opening: { value: 1 },
      edgeDepth: { value: 1 },
      detail: { value: 1 },
      night: { value: 0 },
    },
    vertexShader: 'varying vec2 v; void main(){ v=uv;gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
    varying vec2 v;
    uniform vec2 pixel;
    uniform sampler2D picture,rangeMap,paper;
    uniform float edgeDepth,night,opening,detail;
    void main(){
      vec4 c=texture2D(picture,v);
      if(c.a<.005){gl_FragColor=vec4(0.);return;}
      vec3 col=c.rgb/max(.001,c.a);
      float depth=texture2D(rangeMap,v).x;
      vec2 h=vec2(pixel.x,0.),w=vec2(0.,pixel.y);
      vec4 dz=vec4(texture2D(rangeMap,v+h).x,texture2D(rangeMap,v-h).x,texture2D(rangeMap,v+w).x,texture2D(rangeMap,v-w).x)-depth;
      vec4 edge=smoothstep(vec4(.49),vec4(2.4),abs(dz)*edgeDepth);
      // Lay most of the contour just inside the silhouette. A cool
      // half-tone carries the outline across thin veranda posts.
      float line=clamp(dot(edge,mix(vec4(.245),vec4(.615),step(vec4(0.),dz))),0.,1.);
      vec4 m=texture2D(paper,gl_FragCoord.xy/260.);
      float light=dot(col,vec3(.24,.61,.15));
      // Opposite taps cancel on flat slopes. Retain only nearby
      // concave joins, under brackets, steps, eaves and moving feet.
      vec4 farZ=vec4(texture2D(rangeMap,v+4.*h).x,texture2D(rangeMap,v-4.*h).x,
        texture2D(rangeMap,v+4.*w).x,texture2D(rangeMap,v-4.*w).x)-depth;
      vec4 local=clamp(-farZ*edgeDepth*.22,-1.,1.)*(1.-smoothstep(vec4(13.),vec4(48.),abs(farZ)*edgeDepth));
      float contact=clamp(max(0.,local.x+local.y)+max(0.,local.z+local.w),0.,1.4);
      col*=1.-.147*contact;
      col=mix(vec3(light),col,.986);
      col=col*vec3(.986,.979,.957)+mix(vec3(.006,.01,.013),vec3(.003,.005,.011),night);
      col+=vec3(.016,-.002,-.009)*smoothstep(.35,.88,light);
      // A narrow interior ink line follows pigment boundaries even where
      // the two surfaces are level (eyelids, lapels and latticework).
      float value=sqrt(max(0.,light));
      float seam=smoothstep(.104,.38,fwidth(value))*detail*(1.-line);
      vec3 soot=mix(vec3(.22,.187,.155),vec3(.144,.191,.226),smoothstep(-.045,.066,col.b-col.r));
      float load=line*(.55+.23*m.r+.094*detail)+.255*seam;
      col=mix(col,col*soot,load*(1.-.17*night));
      col*=1.+.042*(m.b-.5)+.031*(m.g-.5);
      if(opening<1.) {
        // Let the contour of the player's actual town show through the
        // paper before colour follows it outwards like wet pigment.
        vec2 pos=(v-.5)*vec2(1.12,1.42);
        float tide=1.56*opening-length(pos)*.89
          +.14*(texture2D(paper,v*1.8).b-.5)+.08*(m.b-.5)
          +.034*sin(23.*v.x+17.*v.y);
        float stroke=clamp(.64*line+.26*contact+.28*(1.-light),0.,.94);
        vec3 ground=vec3(.94,.867,.71)*(1.+.09*(m.r-.5));
        vec3 sketch=mix(ground,vec3(.078,.09,.071),stroke*smoothstep(-.36,-.04,tide));
        col=mix(sketch,col,smoothstep(.22,.61,tide));
      }
      gl_FragColor=vec4(max(vec3(0.),col),c.a);
      #include <colorspace_fragment>
      gl_FragColor.rgb*=c.a;
    }`,
  })
  const page = new T.Mesh(new T.PlaneGeometry(2, 2), shader),
    camera = new T.Camera()
  page.frustumCulled = false
  const paint = (scene, eye, night = 0) => {
    shader.uniforms.night.value = night
    const { width, height } = renderer.domElement
    if (target.width !== width || target.height !== height) target.setSize(width, height)
    const line = Math.min(1.65, renderer.getPixelRatio())
    scale.set(line / width, line / height)
    shader.uniforms.detail.value = eye.isPerspectiveCamera
      ? 0.36
      : 1 - T.MathUtils.smoothstep((eye.top - eye.bottom) / height, 0.001, 0.009)
    shader.uniforms.edgeDepth.value = eye.isPerspectiveCamera
      ? 7500
      : ((eye.far - eye.near) * 0.722) /
        Math.max(eye.near > 1 ? 0.007 : 0.031, ((eye.top - eye.bottom) * 2.5) / height)
    renderer.setRenderTarget(target)
    renderer.render(scene, eye)
    renderer.setRenderTarget(null)
    renderer.render(page, camera)
  }
  // Reuse colour and depth from the first frame, without rebuilding or
  // redrawing the scene during the wash.
  paint.reveal = (progress) => {
    shader.uniforms.opening.value = progress
    renderer.render(page, camera)
  }
  return paint
}
