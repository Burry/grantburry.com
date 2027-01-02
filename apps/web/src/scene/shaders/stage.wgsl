// World units are CSS pixels in the viewport: x right, y down, z towards the
// viewer. The eye looks at z = 0 off-axis, so anything drawn there lands on the
// same pixels as the DOM wherever the eye moves.
import { linearToSrgb3 } from "@vgpu/wgsl-std/color";

export struct Stage {
  eye: vec3f,
  time: f32,
  view: vec2f,
  origin: vec2f,
  size: vec2f,
  density: f32,
  peak: f32,
  pointer: vec2f,
  pull: f32,
  energy: f32,
  travel: f32,
  twist: f32,
  pulseAge: f32,
  brightness: f32,
  pulse: vec3f,
  pulseColor: vec3f,
}

export const RED = vec3f(1.0, 0.0, 0.0);
const NEAR = 0.05;
const FAR = 40.0;

/** Clip space for a canvas that shows the part of the view at `origin`. */
export fn project(stage: Stage, p: vec3f) -> vec4f {
  let w = 1.0 - p.z / stage.eye.z;
  let at = (stage.eye.xy - stage.origin) * w + p.xy - stage.eye.xy;
  let clip = at * 2.0 / stage.size - w;
  return vec4f(clip.x, -clip.y, FAR / (FAR - NEAR) * (w - NEAR), w);
}

/** One corner of the two triangles that make a quad. */
export fn corner(index: u32) -> vec2f {
  let i = index % 6u;
  return vec2f(f32(i == 1u || i >= 4u), f32(i == 2u || i == 3u || i == 5u));
}

export fn turn(angle: f32) -> mat2x2f {
  let c = cos(angle);
  let s = sin(angle);
  return mat2x2f(c, s, -s, c);
}

/** The corridor twists with depth. */
export fn twistAt(stage: Stage, z: f32) -> f32 {
  return stage.twist * clamp(z, -9000.0, 900.0) * 0.001;
}

/** Coverage of a line of `width` centred on zero, in any one unit. */
export fn line(distance: f32, width: f32, pixel: f32) -> f32 {
  return clamp((width * 0.5 - abs(distance)) / pixel + 0.5, 0.0, 1.0);
}

/** Display-ready colour. Dithered, because dark gradients band in 8 bits. */
export fn display(color: vec3f, at: vec2f) -> vec3f {
  let noise = fract(52.9829189 * fract(dot(at, vec2f(0.06711056, 0.00583715)))) - 0.5;
  let shown = linearToSrgb3(color);
  return max(shown + noise / 255.0 * step(vec3f(0.002), shown) * step(shown, vec3f(0.98)), vec3f(0.0));
}
