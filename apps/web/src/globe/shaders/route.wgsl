// The shortest way between two places, with a light that travels along it. It
// rises over the ground for a flight, and stays down for a ship or a car.
import { Globe, widen } from "./globe.wgsl";
import { RED, corner, display } from "../../scene/shaders/stage.wgsl";

@group(0) @binding(0) var<uniform> globe: Globe;

const SEGMENTS = 64u;
const PI = 3.14159265;

// Geometry finds these by name, and the minifier leaves fields alone.
struct Route {
  @location(0) a: vec3f,
  @location(1) weight: f32,
  @location(2) b: vec3f,
  @location(3) seed: f32,
  @location(4) lift: f32,
}

struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) across: f32,
  @location(1) along: f32,
  @location(2) @interpolate(flat, either) half: f32,
  @location(3) @interpolate(flat, either) weight: f32,
  @location(4) @interpolate(flat, either) seed: f32,
  @location(5) @interpolate(flat, either) angle: f32,
  @location(6) away: f32,
}

fn on_route(route: Route, angle: f32, t: f32) -> vec3f {
  let p = (route.a * sin((1.0 - t) * angle) + route.b * sin(t * angle)) / sin(angle);
  return p * (1.003 + route.lift * angle * 0.16 * sin(PI * t));
}

@vertex
fn vs_main(@builtin(vertex_index) vertex: u32, route: Route) -> Varyings {
  let at = corner(vertex);
  let t = (f32(vertex / 6u) + at.x) / f32(SEGMENTS);
  let angle = acos(clamp(dot(route.a, route.b), -1.0, 1.0));
  let world = on_route(route, angle, t);

  // In canvas pixels, with one more on both sides to fade out.
  let half = 0.5 * globe.density * mix(1.0, 2.2, route.weight);
  let wide = half + 1.0;
  let side = (at.y * 2.0 - 1.0) * wide;
  let clip = widen(globe, world, on_route(route, angle, t + 0.002), side);
  let away = acos(clamp(dot(normalize(world), globe.middle), -1.0, 1.0)) / PI;
  return Varyings(clip, side, t, half, route.weight, route.seed, angle, away);
}

@fragment
fn fs_main(in: Varyings) -> @location(0) vec4f {
  let coverage = clamp(in.half + 0.5 - abs(in.across), 0.0, 1.0) * step(in.away, globe.shown * 1.25 - 0.12);
  let t = select(in.along, 1.0 - in.along, in.seed > 0.5);

  // Every light flies at the same speed, and waits a while before the next one.
  let lap = in.angle + 0.5 + in.seed;
  let head = fract((globe.time * 0.07 + in.seed * 7.0) / lap) * lap;
  let behind = head - t * in.angle;
  let pulse = select(0.0, exp(-behind * 22.0), behind >= 0.0);

  let rest = mix(0.1, 0.6, in.weight);
  let color = mix(vec3f(rest), RED * globe.peak, pulse);
  return vec4f(display(color * coverage * globe.routes, in.clip.xy), 0.0);
}
