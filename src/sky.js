import { snowField } from './snowfall.js'
import { rainField } from './drizzle.js'
import { SkyBlend } from './flow.js'
import * as T from 'three'
import { bounds } from './land.js'

// Keep particles in world space so nearby buildings occlude rain and snow.
export function sky(scene) {
  const count = 3500
  function geometry(n) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage))
    return g
  }
  const rain = new T.LineSegments(
    geometry(2 * 2100),
    new T.LineBasicMaterial({ color: 0xe1f5ff, vertexColors: true, transparent: true, depthWrite: false }),
  )
  const drizzle = rainField(rain.geometry)
  const motes = new T.Points(
    geometry(count),
    new T.ShaderMaterial({
      uniforms: {
        amount: { value: 0 },
        tint: { value: new T.Color() },
        size: { value: 1 },
        halfField: { value: new T.Vector2() },
        darkness: { value: 0 },
        roundness: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float size,roundness,darkness;
      uniform vec2 halfField;
      attribute vec3 flake;
      varying vec3 paint;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*eye;
        float tilt=sin(position.z+position.y*2.);
        if(roundness>1.){
          gl_PointSize=size*(1.+.34*tilt);
          paint=vec3(tilt,.92,0.);
          return;
        }
        vec2 border=halfField-abs(position.xz);
        float fade=smoothstep(-.55,1.55,min(border.x,border.y))
             *smoothstep(-.09,.32,position.y)*(1.-smoothstep(5.36,6.72,position.y));
        float near=isOrthographic?1.-smoothstep(41.,61.,-eye.z):1.-smoothstep(1.,22.,-eye.z);
        if(!isOrthographic) fade*=smoothstep(.32,1.6,-eye.z);
        float depth=mix(.71,1.25,near);
        float width=.64+.91*flake.x;
        float spin=sin(6.28*flake.y+position.y*(1.26+flake.z));
        gl_PointSize=max(1.45,size*width*depth*(1.+.103*spin));
        float opacity=(.48+.32*flake.y+.16*flake.x)*(.68+.32*near)*(1.-.24*darkness);
        paint=vec3(spin,fade*opacity,flake.z);
      }`,
      fragmentShader: `
      uniform vec3 tint;
      uniform float amount,roundness;
      varying vec3 paint;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float coverage;
        if(roundness>1.){
          uv.y=roundness*(uv.y+paint.x*uv.x*(roundness-1.));
          coverage=1.-smoothstep(.46,1.,length(uv));
        }else{
          // Soft, tilted flakes. Vary the translucent rim independently
          // of size so close flakes don't look like identical white discs.
          uv.y=(uv.y+.25*paint.x*uv.x)*(1.12+.29*paint.z);
          float r=length(uv)+.065*sin(uv.x*6.+paint.z*6.28)*paint.x;
          coverage=1.-smoothstep(.13+.31*paint.z,1.,r);
        }
        gl_FragColor=vec4(tint,amount*paint.y*coverage);
      #include <colorspace_fragment>
    }`,
    }),
  )
  const settle = snowField(motes.geometry)
  // Normally one layer suffices. A spare lets the last petals drift down
  // while the first snowflakes fall at a different speed.
  let spare
  rain.frustumCulled = motes.frustumCulled = false
  scene.add(rain, motes)
  const blossom = new T.Color(0xffb3ab),
    maple = new T.Color(0xe55c19)
  const still = new SkyBlend()
  return (time, climate, zoom, pixelRatio, dark = false, bloom = 1) => {
    const {
      spring,
      autumn,
      sunny,
      rain: wet,
      snow,
      night,
    } = climate.season ? still.set(climate, dark ? 2 : 0, time) : climate
    const petals = spring * bloom + autumn,
      leaf = sunny * petals
    const size = pixelRatio * Math.sqrt(zoom)
    rain.visible = wet > 0.001
    rain.material.opacity = wet * (0.5 - 0.18 * night)
    if (rain.visible) drizzle(time)
    const overlap = snow > 0.001 && leaf > 0.001
    if (overlap && !spare) {
      spare = new T.Points(geometry(count), motes.material.clone())
      spare.geometry.setAttribute('flake', motes.geometry.attributes.flake)
      spare.frustumCulled = false
      scene.add(spare)
    }
    if (spare) spare.visible = overlap
    if (snow > 0.001) {
      const f = motes.material.uniforms
      f.tint.value.setRGB(1 - 0.23 * night, 1 - 0.14 * night, 1)
      f.halfField.value.set(bounds.width / 2, bounds.depth / 2)
      f.darkness.value = night
      f.roundness.value = 1
      f.size.value = pixelRatio * Math.min(7.2, 3.02 * zoom ** 0.36)
      f.amount.value = snow
      motes.visible = true
      settle(time)
      if (!overlap) return
    }
    const layer = overlap ? spare : motes
    const u = layer.material.uniforms
    u.tint.value.lerpColors(blossom, maple, autumn / (petals || 1))
    u.size.value = Math.min(10, size * 3.5)
    u.roundness.value = 1.74
    u.amount.value = leaf
    fall(time, layer, leaf, 78 + 64 * autumn)
  }
  function fall(time, layer, amount, density) {
    layer.visible = amount > 0.001
    if (!layer.visible) return
    const g = layer.geometry,
      v = g.attributes.position
    const N = Math.min(count, Math.round(density * bounds.scale ** 1.6))
    const t = time * 0.414
    g.setDrawRange(0, N)
    for (let i = 0; i < N; i++) {
      const y = 6.5 - ((t * (0.81 + 0.074 * (i % 7)) + i * 1.362) % 6.65)
      const x = (((i * 0.618034) % 1) - 0.5) * (bounds.width - 1) + 0.45 * Math.sin(i + t)
      const z = (((i * 0.4289321) % 1) - 0.5) * (bounds.depth - 1) + 0.4 * Math.cos(i * 0.476 + t)
      v.setXYZ(i, x, y, z)
    }
    v.needsUpdate = true
  }
}
