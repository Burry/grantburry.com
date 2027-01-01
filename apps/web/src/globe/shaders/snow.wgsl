// Snow between the viewer and the earth. The close flakes have six arms, and
// the far ones are dots.
import { Globe } from "./globe.wgsl";
import { corner, display, turn } from "../../scene/shaders/stage.wgsl";

@group(0) @binding(0) var<uniform> globe: Globe;

const MARGIN = 20.0;
const TURN = 6.2831853;

struct Varyings {
  @builtin(position) clip: vec4f,
  // From the middle of the flake, in canvas pixels.
  @location(0) at: vec2f,
  @location(1) @interpolate(flat, either) radius: f32,
  @location(2) @interpolate(flat, either) light: f32,
}

fn scatter(seed: f32) -> vec4f {
  return fract(sin(seed * vec4f(12.9898, 78.233, 37.719, 4.581) + 1.7) * 43758.5453);
}

@vertex
fn vs_main(
  @builtin(vertex_index) vertex: u32,
  @builtin(instance_index) index: u32,
) -> Varyings {
  let random = scatter(f32(index) + 1.0);
  let close = random.x * random.x;
  let sway = sin(globe.time * (0.4 + random.y) + random.z * TURN) * mix(3.0, 16.0, close);
  let fallen = globe.time * mix(vec2f(5.0, 24.0), vec2f(18.0, 82.0), close);
  let shifted = globe.drift * mix(1.0, 9.0, close);

  // What leaves on one side comes back on the other.
  let room = globe.size + 2.0 * MARGIN;
  let place = random.yw * room + fallen + shifted + vec2f(sway, 0.0);
  let middle = (fract(place / room) * room - MARGIN) * globe.density;

  let radius = mix(0.7, 5.0, close) * globe.density;
  let at = (corner(vertex) * 2.0 - 1.0) * (radius + 1.0);
  let clip = (middle + at) * 2.0 / (globe.size * globe.density) - 1.0;
  let spin = turn(random.z * TURN + globe.time * (random.w - 0.5));
  return Varyings(vec4f(clip.x, -clip.y, 0.0, 1.0), spin * at, radius, mix(0.16, 0.75, close));
}

@fragment
fn fs_main(in: Varyings) -> @location(0) vec4f {
  let disc = clamp(in.radius - length(in.at) + 0.5, 0.0, 1.0);
  // Three lines through the middle make six arms.
  let across = min(
    abs(in.at.y),
    min(abs(in.at.y * 0.5 - in.at.x * 0.8660254), abs(in.at.y * 0.5 + in.at.x * 0.8660254)),
  );
  let arms = clamp(0.45 * globe.density - across + 0.5, 0.0, 1.0);
  let shape = select(1.0, arms, in.radius > 2.0 * globe.density);
  let light = disc * shape * in.light * globe.snow;
  return vec4f(display(vec3f(light), in.clip.xy), light);
}
