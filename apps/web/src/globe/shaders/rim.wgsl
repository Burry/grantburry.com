// The edge of the earth, as a line of light.
import { Globe, widen } from "./globe.wgsl";
import { corner, display } from "../../scene/shaders/stage.wgsl";

@group(0) @binding(0) var<uniform> globe: Globe;

const SEGMENTS = 256u;
const TURN = 6.2831853;
const RADIUS = 1.001;

struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) across: f32,
}

// The circle where rays from the eye only just touch the ball.
fn rim(angle: f32) -> vec3f {
  let far = length(globe.eye);
  let axis = globe.eye / far;
  let right = normalize(cross(vec3f(0.0, 1.0, 0.0), axis));
  let up = cross(axis, right);
  let near = RADIUS * RADIUS / far;
  return axis * near + (right * cos(angle) + up * sin(angle)) * sqrt(RADIUS * RADIUS - near * near);
}

@vertex
fn vs_main(@builtin(vertex_index) vertex: u32) -> Varyings {
  let at = corner(vertex);
  let angle = (f32(vertex / 6u) + at.x) / f32(SEGMENTS) * TURN;
  let side = (at.y * 2.0 - 1.0) * (0.6 * globe.density + 1.0);
  return Varyings(widen(globe, rim(angle), rim(angle + 0.01), side), side);
}

@fragment
fn fs_main(in: Varyings) -> @location(0) vec4f {
  let coverage = clamp(0.6 * globe.density + 0.5 - abs(in.across), 0.0, 1.0);
  return vec4f(display(vec3f(0.55 * coverage * globe.shown), in.clip.xy), 0.0);
}
