import * as T from 'three'

// Paint the static light spill once per layout, in map coordinates. Red
// holds intensity, green the elevation of the strongest source and blue
// its peak contribution. The same lookup lights moving figures and boats.
const size = 512
export function lightField() {
  const tex = new T.DataTexture(new Uint8Array(size * size * 4), size, size)
  tex.minFilter = tex.magFilter = T.LinearFilter
  return tex
}
export function illuminate(texture, lamps, span) {
  const data = texture.image.data
  const scale = size / span
  data.fill(0)
  for (const [x, y, z, power] of lamps) {
    const cx = x * scale + size / 2 - 0.5,
      cz = z * scale + size / 2 - 0.5
    const r = (0.46 + Math.min(power, 1.3) * 0.83) * scale
    const inv = 1 / (r * r)
    for (let j = Math.max(0, Math.ceil(cz - r)); j <= Math.min(size - 1, cz + r); j++) {
      const dz = (j - cz) ** 2
      for (let i = Math.max(0, Math.ceil(cx - r)); i <= Math.min(size - 1, cx + r); i++) {
        const d = (dz + (i - cx) ** 2) * inv
        if (d >= 1) continue
        const k = (j * size + i) * 4
        const energy = Math.min(255, Math.round((207 * power * (1 - d) ** 2) / (1 + 5 * d)))
        data[k] = Math.min(255, data[k] + energy)
        if (energy > data[k + 2]) {
          data[k + 1] = Math.round(Math.min(255, y * 32))
          data[k + 2] = energy
        }
      }
    }
  }
  texture.needsUpdate = true
}

const field = { value: null }
export const dusk = { value: new T.Vector3() }
export function setNight(texture, width, amount, time) {
  field.value = texture
  dusk.value.set(1 / width, amount, time)
}

export function nightShader(shader, animals = false) {
  shader.uniforms.lamplight = field
  shader.uniforms.dusk = dusk
  shader.vertexShader =
    'varying vec3 townPos;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    vec4 townPoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      townPoint=instanceMatrix*townPoint;
    #endif
    townPos=(modelMatrix*townPoint).xyz;
    #include <project_vertex>`,
    )
  shader.fragmentShader =
    'uniform sampler2D lamplight; uniform vec3 dusk; varying vec3 townPos;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    if(dusk.y>.001){
      vec2 coords=townPos.xz*dusk.x+.5;
      vec3 spill=texture2D(lamplight,coords).rgb;
      float heightDelta=townPos.y-spill.g*7.96875;
      float amount=spill.r*exp(-abs(heightDelta)*1.38)*dusk.y;
      vec3 amber=vec3(1.,.43,.13);
      outgoingLight+=amount*amber*(diffuseColor.rgb*.93+.063);
      ${
        animals
          ? ''
          : `
      if(washFace.z>.5 && washFace.z<2.5){
        // Preserve silk ribs and window lattice instead of a floating orb.
        float variation=texture2D(pigments,townPos.xz*.21+townPos.y*.21).a;
        float warm=smoothstep(.17,.77,variation);
        float wick=.97+.03*sin(2.2*dusk.z+variation*15.);
        vec3 heated=washFace.z<1.5 ? vec3(1.36,.186,.017)*(.27+diffuseColor.r)
          :mix(vec3(.77,.245,.046),vec3(1.,.57,.184),warm)*(.082+warm*.85);
        outgoingLight+=heated*wick*dusk.y;
      }
      if(water){
        // Trace broken bands towards lamps on the bank facing the camera.
        vec3 viewDir=isOrthographic ? vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)
          : normalize(cameraPosition-townPos);
        vec2 across=viewDir.xz/max(.2,length(viewDir.xz));
        vec2 rippleUV=vec2(dot(townPos.xz,vec2(across.y,-across.x)),dot(townPos.xz,across));
        vec4 wave=texture2D(pigments,rippleUV*vec2(.72,1.68)+vec2(.028,.09)*dusk.z);
        vec2 drift=(wave.rg-.5)*vec2(.36,.51);
        float shine=0.;
        for(int k=0;k<7;k++){
          float dist=.13+.49*float(k);
          float dim=1.-.18*dist;
          vec2 uv=coords+dusk.x*(drift-across*dist);
          vec3 hit=texture2D(lamplight,uv).rgb;shine=max(shine,(.45*hit.r+.66*hit.b)*dim);
        }
        float broken=.013+1.26*smoothstep(.49,.86,wave.g+.32*(wave.b-.5));
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(.37,.49,.63),dusk.y);
        outgoingLight+=vec3(1.,.412,.078)*shine*broken*dusk.y;
      }`
      }
    }
    #include <opaque_fragment>`,
    )
}

// Soft, depth-tested halos only at the physical lanterns. Window light
// stays inside its frame. Point size is measured in tile units.
export function makeLights() {
  const lights = new T.Points(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { size: { value: 72 }, intensity: { value: 1 }, clock: { value: 0 } },
      vertexShader: `
      uniform float size,clock; attribute float power; varying float heat;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        eye.z+=.073;
        heat=power*(.96+.04*sin(2.64*clock+position.x*7.+position.z*3.));
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(size*(.26+.65*power),2.,360.);
      }`,
      fragmentShader: `
      uniform float intensity; varying float heat;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r2=dot(p,p);
        float alpha=(.31*exp(-6.5*r2)+.39*exp(-52.*r2))*heat*intensity;
        gl_FragColor=vec4(1.,.45+.16*exp(-24.*r2),.119,alpha);
      }`,
    }),
  )
  lights.frustumCulled = false
  lights.renderOrder = 5
  return lights
}
export function placeHalos(o, sources) {
  const points = [],
    energy = []
  for (const [x, y, z, k] of sources)
    if (k > 0.26) {
      points.push(x, y, z)
      energy.push(k)
    }
  o.geometry.dispose()
  o.geometry = new T.BufferGeometry()
  o.geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  o.geometry.setAttribute('power', new T.Float32BufferAttribute(energy, 1))
}
