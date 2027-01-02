// The corridor behind the page: four walls of polished black panels that start
// at the edges of the viewport, with light set into their seams. The mesh does
// the twisting, so a pixel costs two looks at the pattern and no searching. Most
// pixels have no light in them, and skip what only the lit ones need.
//
// Every light is at most as bright as the display can show before it is
// filtered. Anything brighter would clip after filtering and bring the jagged
// edges back.
import { Stage, RED, corner, display, project, turn, twistAt } from "./stage.wgsl";
import { pcg2d, unitFloat } from "@vgpu/wgsl-std/hash";

@group(0) @binding(0) var<uniform> stage: Stage;

const CELL = 72.0;
const PANEL = 4.0;
const FRAME = 20.0;
const SEGMENTS = 128u;
const COLUMNS = 16u;
const LENGTH = 11000.0;
// When nothing is left of a pulse, in seconds.
const SPENT = 12.0;

struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) local: vec3f,
  @location(1) world: vec3f,
  @location(2) @interpolate(flat, either) wall: u32,
}

// Short segments near the viewer, long ones far away.
fn depthAt(step: f32) -> f32 {
  return 300.0 - LENGTH * (exp(4.0 * step) - 1.0) / (exp(4.0) - 1.0);
}

@vertex
fn vs_main(@builtin(vertex_index) vertex: u32) -> Varyings {
  // Far segments come first, so near ones cover them without a depth buffer.
  let quad = vertex / 6u;
  let segment = SEGMENTS - 1u - quad / (COLUMNS * 4u);
  let wall = quad / COLUMNS % 4u;
  let at = corner(vertex);
  let z = depthAt((f32(segment) + at.y) / f32(SEGMENTS));
  let half = stage.view * 0.5 + 2.0;
  let across = (f32(quad % COLUMNS) + at.x) / f32(COLUMNS) * 2.0 - 1.0;
  let edge = f32(wall % 2u) * 2.0 - 1.0;
  let local = select(vec2f(across, edge), vec2f(edge, across), wall > 1u) * half;
  let world = vec3f(stage.view * 0.5 + turn(-twistAt(stage, z)) * local, z);
  return Varyings(project(stage, world), vec3f(local, z), world, wall);
}

fn random2(x: f32, y: f32) -> vec2f {
  let h = pcg2d(vec2u(vec2i(i32(floor(x)), i32(floor(y))) + vec2i(1 << 20)));
  return vec2f(unitFloat(h.x), unitFloat(h.y));
}

fn on(x: f32, edge: f32) -> f32 {
  return select(0.0, 1.0, x >= edge);
}

// Box-filtered coverage of a line of `width` centred on every integer of `p`.
fn ruled(p: f32, width: f32, footprint: f32) -> f32 {
  let w = max(footprint, 0.0001);
  let a = p + 0.5 * w + 0.5 * width;
  let b = p - 0.5 * w + 0.5 * width;
  let covered = floor(a) * width + min(fract(a), width) - floor(b) * width - min(fract(b), width);
  return clamp(covered / w, 0.0, 1.0);
}

struct Spot {
  p: vec3f,
  ray: vec3f,
  wall: u32,
}

// How much of the pattern a pixel covers, in cells along x, y and z.
fn footprint(p: vec3f) -> vec3f {
  let x = dpdx(p);
  let y = dpdy(p);
  return sqrt(x * x + y * y) / CELL;
}

// `size` is the footprint. Rough reflections pass a wider one.
fn light(spot: Spot, size: vec3f) -> vec3f {
  let side = spot.wall > 1u;
  let along = (spot.p.z - stage.travel) / CELL;
  let across = select(spot.p.x, spot.p.y, side) / CELL;
  let wall = f32(spot.wall);
  let print = vec2f(select(size.x, size.y, side), size.z);
  let hot = mix(1.0, stage.peak, 0.5);

  let hair = 1.0 / CELL;
  let fine = max(ruled(across, hair, print.x), ruled(along, hair, print.y));
  let seam = max(
    ruled(across / PANEL, hair * 1.5 / PANEL, print.x / PANEL),
    ruled(along / PANEL, hair * 1.5 / PANEL, print.y / PANEL),
  );
  var color = vec3f(fine * 0.012 + seam * 0.075);

  // Frames of light the viewer flies through, every other one broken.
  let frame = ruled(along / FRAME, 4.0 * hair / FRAME, print.y / FRAME);
  if (frame > 0.0) {
    let index = floor(along / FRAME + 0.5);
    let cut = mix(1.0, on(random2(across / PANEL + index * 7.0, wall * 91.0).x, 0.6), abs(index % 2.0));
    color += vec3f(frame * hot * cut);
  }

  // Runners: a hot head on a grid line, dragging a fading tail.
  let track = ruled(across, 2.4 * hair, print.x);
  if (track > 0.0) {
    let lane = floor(across + 0.5);
    let seed = random2(lane, wall * 977.0 + 13.0);
    let length = mix(24.0, 70.0, seed.y);
    let phase = fract((along * select(-1.0, 1.0, seed.y > 0.5) + stage.time * mix(4.0, 13.0, seed.x)) / length + seed.x * 31.0);
    let tail = pow(1.0 - min(phase / 0.55, 1.0), 2.0) * (1.0 + stage.energy);
    color += mix(vec3f(1.0), RED, on(seed.x, 0.5)) * track * on(seed.y * 1.7 % 1.0, 0.72) * min(tail, 1.0) * hot;
  }

  // Commands send a shell of light down the corridor.
  if (stage.pulseAge < SPENT) {
    let front = (distance(spot.p, stage.pulse) - stage.pulseAge * 3200.0) / 240.0;
    let shell = exp(-front * front) * exp(-stage.pulseAge * 1.1);
    color += stage.pulseColor * shell * (fine + seam) * hot;
  }
  return min(color, vec3f(hot));
}

// Follows a ray from one wall to the next one it meets.
fn bounceFrom(spot: Spot) -> Spot {
  let side = spot.wall > 1u;
  let ray = spot.ray * select(vec3f(1.0, -1.0, 1.0), vec3f(-1.0, 1.0, 1.0), side);
  let half = stage.view * 0.5 + 2.0;
  let safe = select(ray.xy, vec2f(1e-4), abs(ray.xy) < vec2f(1e-4));
  let reach = (sign(safe) * half - spot.p.xy) / safe;
  let sideways = reach.x < reach.y;
  let t = max(min(reach.x, reach.y), 0.0);
  let wall = select(u32(safe.y > 0.0), 2u + u32(safe.x > 0.0), sideways);
  return Spot(spot.p + ray * t, ray, wall);
}

@fragment
fn fs_main(in: Varyings) -> @location(0) vec4f {
  let travelled = distance(in.world, stage.eye);
  let view = (in.world - stage.eye) / travelled;
  let ray = vec3f(turn(twistAt(stage, in.local.z)) * view.xy, view.z);
  let spot = Spot(in.local, ray, in.wall);
  let bounce = bounceFrom(spot);
  let size = footprint(in.local);
  let bounceSize = footprint(bounce.p);
  // A little soft where pixels are large, and sharp where they are small.
  var color = light(spot, size * max(1.6 - 0.3 * stage.density, 1.0));

  // The circuit wakes up around the pointer.
  let near = smoothstep(380.0, 0.0, distance(in.clip.xy / stage.density + stage.origin, stage.pointer)) * stage.pull;
  color *= 1.0 + 5.0 * near * near * step(max(color.r, color.g), 0.1);

  // Panels differ a little in finish, which is what makes them look polished.
  let panel = vec2f(select(in.local.x, in.local.y, in.wall > 1u), in.local.z - stage.travel) / CELL / PANEL;
  let finish = random2(panel.y, panel.x + f32(in.wall) * 77.0);
  let facing = abs(select(ray.y, ray.x, in.wall > 1u));
  let gloss = (0.05 + 0.95 * pow(1.0 - facing, 5.0)) * mix(0.5, 0.9, finish.x);
  color += light(bounce, bounceSize * mix(2.0, 4.0, finish.y)) * gloss + vec3f(0.0025) * finish.x;

  let fog = exp(-max(-in.local.z, 0.0) / 2300.0) * smoothstep(LENGTH, LENGTH * 0.5, travelled);
  return vec4f(display(color * fog * stage.brightness, in.clip.xy), 1.0);
}
