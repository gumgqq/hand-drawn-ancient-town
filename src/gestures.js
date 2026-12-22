import { BufferGeometry, Group } from 'three'

// Split only the draw range, and only while someone is looking around.
// The coat and the turning head use the existing vertices, normals and ink.
function neckJoint(person) {
  const joint = new Group()
  joint.position.y = 0.174
  const original = []
  for (const part of person.body.children) {
    if (!part.geometry) continue
    const first = person.neck[part.isMesh ? 0 : 1]
    const count = part.geometry.attributes.position.count
    if (count === first) continue
    const head = part.clone(false)
    head.geometry = new BufferGeometry()
    for (const [key, value] of Object.entries(part.geometry.attributes))
      head.geometry.setAttribute(key, value)
    head.geometry.setDrawRange(first, count - first)
    head.position.y = -joint.position.y
    joint.add(head)
    original.push([part.geometry, first])
  }
  person.body.add(joint)
  joint.visible = false
  return { joint, original }
}

export function gesturePose(p) {
  const r = p.reaction
  const w = r?.weight ?? 0
  if (!w && !p.gesturing) return
  p.gesturing = !!w
  if (p.neck) {
    const { joint, original } = (p.glance ??= neckJoint(p))
    if (joint.visible !== !!w) {
      joint.visible = !!w
      for (const [geometry, first] of original) geometry.setDrawRange(0, w ? first : Infinity)
    }
    for (const [arm] of p.arms) arm.rotation.y = 0
    for (const foot of p.legs) foot.rotation.y = 0
    if (!w) return
    const { gesture, age, phase, turn, pitch } = r
    const bow =
      gesture === 'salute'
        ? 0.5 - 0.5 * Math.cos(Math.min(1, Math.max(0, (age - 0.33) / 1.5)) * Math.PI * 2)
        : 0
    const lean = gesture === 'lean' ? 0.118 : 0
    const clap = gesture === 'clap' ? 0.5 + 0.5 * Math.cos(age * 12.4 + phase) : 0
    const twist = w * turn * 0.37
    // Face the performer while keeping the feet on their original course.
    p.body.rotation.y += twist
    p.body.rotation.z -= w * (0.135 * bow + lean - 0.024 * clap)
    for (const foot of p.legs) foot.rotation.y = -twist
    joint.rotation.set(
      0,
      w * turn * 0.63,
      w * (pitch - 0.18 * bow + 0.036 * Math.sin(5 * age + phase)),
      'YXZ',
    )
    for (const [arm, s] of p.arms) {
      let raised,
        inward = 0
      if (gesture === 'clap' || gesture === 'salute') {
        raised = gesture === 'clap' ? 1.37 + 0.1 * clap : 1.22 + bow * 0.08 + s * 0.051
        inward = gesture === 'clap' ? 0.035 + 0.382 * clap : 0.423
      } else if (gesture === 'wave' && s === 1) {
        raised = 2.03 + 0.27 * Math.sin(age * 8 + phase)
        inward = -0.28 + 0.28 * Math.sin(age * 10 + phase)
      } else if (gesture === 'point' && s === 1) {
        raised = 1.19 + pitch + 0.064 * Math.sin(6 * age)
        inward = 0.08
      } else continue
      arm.rotation.z += (raised - arm.rotation.z) * w
      arm.rotation.y = w * s * inward
    }
  } else if (w) {
    // Baskets, documents, parasols and instruments keep their grips.
    p.body.rotation.y += 0.31 * w * r.turn
    p.body.rotation.z += 0.12 * w * (r.pitch - 0.23)
  }
}
