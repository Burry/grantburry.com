// The sea: a black ball with the lines of a map on it, which hides what is
// behind it.
import { Globe } from "./globe.wgsl";
import { corner, display, line } from "../../scene/shaders/stage.wgsl";

@group(0) @binding(0) var<uniform> globe: Globe;

const COLUMNS = 192u;
const ROWS = 96u;
const PI = 3.14159265;
// Just under the land.
const RADIUS = 0.9985;

struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) world: vec3f,
}

@vertex
fn vs_main(@builtin(vertex_index) vertex: u32) -> Varyings {
  let quad = vertex / 6u;
  let at = (vec2f(f32(quad % COLUMNS), f32(quad / COLUMNS)) + corner(vertex)) / vec2f(f32(COLUMNS), f32(ROWS));
  let lon = at.x * 2.0 * PI;
  let lat = (at.y - 0.5) * PI;
  let world = vec3f(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon)) * RADIUS;
  return Varyings(globe.matrix * vec4f(world, 1.0), world);
}

// A line of one pixel on every multiple of 15 degrees.
fn ruled(angle: f32) -> f32 {
  let p = angle / (PI / 12.0);
  let pixel = max(min(fwidth(p), fwidth(fract(p + 0.5))), 1e-5);
  let nearest = abs(fract(p + 0.5) - 0.5);
  return line(nearest, pixel, pixel) * smoothstep(0.5, 0.15, pixel);
}

@fragment
fn fs_main(in: Varyings) -> @location(0) vec4f {
  let p = normalize(in.world);
  let lat = asin(clamp(p.y, -1.0, 1.0));
  let lon = atan2(p.x, p.z);
  let map = max(ruled(lat), ruled(lon) * smoothstep(1.5, 1.3, abs(lat)));
  return vec4f(display(vec3f(map * 0.03), in.clip.xy), 1.0);
}
