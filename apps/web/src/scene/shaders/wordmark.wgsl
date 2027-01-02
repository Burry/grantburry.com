// The letters. Every bar is a box: the front is one flat white light, the sides
// are black, and a red line runs round the back. Overlapping bars of a letter
// share their front plane, so together they look like one piece.
import { Stage, RED, corner, display, line, project } from "./stage.wgsl";

struct Bar {
  rect: vec4f,
  front: f32,
  depth: f32,
  unit: f32,
  heat: f32,
  tip: vec3f,
  reach: f32,
}

@group(0) @binding(0) var<uniform> stage: Stage;
@group(0) @binding(1) var<uniform> bars: array<Bar, 40>;

struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) world: vec3f,
  @location(1) @interpolate(flat, either) bar: u32,
  @location(2) @interpolate(flat, either) face: u32,
}

@vertex
fn vs_main(@builtin(vertex_index) vertex: u32, @builtin(instance_index) instance: u32) -> Varyings {
  let rect = bars[instance].rect;
  let front = bars[instance].front;
  let back = front - bars[instance].depth;
  let face = vertex / 6u;
  let at = corner(vertex);
  var p = vec3f(rect.xy + at * rect.zw, front);
  if (face == 1u || face == 2u) {
    p = vec3f(rect.x + f32(face - 1u) * rect.z, rect.y + at.x * rect.w, mix(front, back, at.y));
  } else if (face > 2u) {
    p = vec3f(rect.x + at.x * rect.z, rect.y + f32(face - 3u) * rect.w, mix(front, back, at.y));
  }
  var clip = project(stage, p);
  // Fronts get the near half of the depth range and sides the far half. A wall
  // inside a letter starts right at the front plane, and would otherwise show
  // through as a hairline where bars overlap.
  clip.z = 0.5 * (clip.z + select(clip.w, 0.0, face == 0u));
  return Varyings(clip, p, instance, face);
}

@fragment
fn fs_main(in: Varyings) -> @location(0) vec4f {
  let bar = bars[in.bar];
  let behind = (bar.front - in.world.z) / bar.unit;
  let back = bar.depth / bar.unit;
  let pixel = max(fwidth(behind), 1e-3);

  // The red line sits on the back edge, and its light creeps up the sides.
  let edge = line(behind - back, 5.0, pixel);
  let creep = 0.3 * exp((behind - back) / 9.0);
  let side = RED * max(edge, creep) * smoothstep(1.0, 12.0, back);
  let lit = select(side, vec3f(stage.peak), in.face == 0u);

  // The growing end is still hot.
  let heat = clamp(exp(-distance(in.world, bar.tip) / bar.reach) * bar.heat * 1.9, 0.0, 1.0);
  return vec4f(display(mix(lit, RED * stage.peak, heat), in.clip.xy), 1.0);
}

struct Halo {
  @builtin(position) clip: vec4f,
  @location(0) world: vec2f,
  @location(1) @interpolate(flat, either) bar: u32,
}

const SPREAD = 11.0;

@vertex
fn vs_halo(@builtin(vertex_index) vertex: u32, @builtin(instance_index) instance: u32) -> Halo {
  let bar = bars[instance];
  let margin = SPREAD * bar.unit * 3.0;
  let p = bar.rect.xy - margin + corner(vertex) * (bar.rect.zw + margin * 2.0);
  return Halo(project(stage, vec3f(p, bar.front)), p, instance);
}

fn erf(x: vec2f) -> vec2f {
  return sign(x) * sqrt(1.0 - exp(-x * x * 1.2732));
}

// A blurred rectangle has an exact formula, so the glow needs no blur passes.
@fragment
fn fs_halo(in: Halo) -> @location(0) vec4f {
  let bar = bars[in.bar];
  let scale = 1.0 / (SPREAD * bar.unit * 1.4142);
  let near = (in.world - bar.rect.xy) * scale;
  let far = (in.world - bar.rect.xy - bar.rect.zw) * scale;
  let blurred = (erf(near) - erf(far)) * 0.5;
  let heat = clamp(exp(-distance(in.world, bar.tip.xy) / (bar.reach * 2.0)) * bar.heat * 1.9, 0.0, 1.0);
  let glow = blurred.x * blurred.y * 0.2;
  return vec4f(display(mix(vec3f(1.0), RED, heat) * glow * glow * 2.0, in.clip.xy), 0.0);
}
