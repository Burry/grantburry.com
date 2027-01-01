// World units are CSS pixels: x right, y down, z towards the viewer. The page
// lives on z = 0 and the eye looks at it off-axis, so anything drawn at z = 0
// stays aligned with the DOM wherever the eye moves.
export struct Stage {
  eye: vec3f,
  time: f32,
  view: vec2f,
  density: f32,
  brightness: f32,
  pointer: vec2f,
  pull: f32,
  energy: f32,
  travel: f32,
  twist: f32,
  pulseAge: f32,
  pad: f32,
  pulse: vec3f,
  pulseColor: vec3f,
  quiet: array<vec4f, 4>,
}

export const RED = vec3f(1.0, 0.0, 0.0);

export fn rayThrough(stage: Stage, point: vec2f) -> vec3f {
  return normalize(vec3f(point, 0.0) - stage.eye);
}

export fn fresnel(facing: f32, base: f32) -> f32 {
  return base + (1.0 - base) * pow(1.0 - clamp(facing, 0.0, 1.0), 5.0);
}
