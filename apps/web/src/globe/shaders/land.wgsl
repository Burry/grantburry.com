// The land, as tiles with a gap between them and a bright line at the coast.
import { Globe } from "./globe.wgsl";
import { display } from "../../scene/shaders/stage.wgsl";

@group(0) @binding(0) var<uniform> globe: Globe;

// Geometry finds these by name, and the minifier leaves fields alone.
struct Vertex {
  @location(0) at: vec4f,
  @location(1) info: vec4f,
}

struct Varyings {
  @builtin(position) clip: vec4f,
  // 0 in the middle of a tile, and 1 on its sides.
  @location(0) out: f32,
  @location(1) up: vec3f,
  @location(2) @interpolate(flat, either) coast: f32,
  @location(3) @interpolate(flat, either) seed: f32,
}

@vertex
fn vs_main(in: Vertex) -> Varyings {
  let clip = globe.matrix * vec4f(in.at.xyz, 1.0);
  return Varyings(clip, in.at.w, in.at.xyz, in.info.x, in.info.y);
}

@fragment
fn fs_main(in: Varyings) -> @location(0) vec4f {
  let pixel = max(fwidth(in.out), 1e-4);
  let inside = clamp((0.92 - in.out) / pixel + 0.5, 0.0, 1.0);
  let shore = clamp((in.out - 1.0) / pixel + 1.5, 0.0, 1.0) * in.coast;

  let lit = 0.35 + 0.65 * max(dot(normalize(in.up), globe.light), 0.0);
  let tile = mix(0.02, 0.055, in.seed * in.seed);

  // It spreads from the middle of the view, behind a bright front.
  let away = acos(clamp(dot(normalize(in.up), globe.middle), -1.0, 1.0)) / 3.1416;
  let front = globe.shown * 1.25 - away - in.seed * 0.12;
  let flash = exp(-max(front, 0.0) * 26.0) * (1.0 - globe.shown);
  let light = (tile * inside + shore * 0.3) * lit + inside * flash * 0.7;
  return vec4f(display(vec3f(light * step(0.0, front)), in.clip.xy), 1.0);
}
