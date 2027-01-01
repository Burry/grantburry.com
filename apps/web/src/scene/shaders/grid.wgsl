// The grid behind the page: a corridor of polished black panels that starts at
// the edges of the viewport, with light set into its seams. Everything is
// solved per ray, so armour and panels can reflect it.
import { Stage, RED, fresnel } from "./stage.wgsl";
import { pcg2d, unitFloat } from "@vgpu/wgsl-std/hash";

const CELL = 72.0;
const PANEL = 4.0;
const FRAME = 20.0;
const RIBBONS = 5;

struct Hit {
  at: vec3f,
  local: vec3f,
  ray: vec2f,
  normal: vec3f,
  t: f32,
  side: bool,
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

fn twistAt(stage: Stage, z: f32) -> f32 {
  return stage.twist * clamp(z, -9000.0, 900.0) * 0.001;
}

fn turn(angle: f32) -> mat2x2f {
  let c = cos(angle);
  let s = sin(angle);
  return mat2x2f(c, s, -s, c);
}

// Walls twist with depth, so solve in the frame of the depth last hit.
fn trace(stage: Stage, origin: vec3f, ray: vec3f) -> Hit {
  let center = stage.view * 0.5;
  let half = center + 2.0;
  var hit: Hit;
  var angle = twistAt(stage, origin.z);
  for (var i = 0; i < 8; i++) {
    let m = turn(angle);
    let o = m * (origin.xy - center);
    let d = m * ray.xy;
    let reach = (sign(d) * half - o) / (d + sign(d) * 1e-5 + vec2f(1e-7));
    hit.side = reach.x < reach.y;
    hit.t = max(min(reach.x, reach.y), 0.0);
    hit.ray = d;
    hit.local = vec3f(o + d * hit.t, origin.z + ray.z * hit.t);
    let next = twistAt(stage, hit.local.z);
    if (abs(next - angle) < 0.0005) { break; }
    angle = mix(next, angle, 0.35);
  }
  hit.at = origin + ray * hit.t;
  let inward = select(vec2f(0.0, -sign(hit.ray.y)), vec2f(-sign(hit.ray.x), 0.0), hit.side);
  hit.normal = vec3f(inward * turn(angle), 0.0);
  return hit;
}

fn fogAt(hit: Hit) -> f32 {
  return exp(-max(-hit.local.z, 0.0) / 2300.0) * smoothstep(11000.0, 6000.0, hit.t);
}

// Light set into the panels. `blur` widens the filter for rough reflections.
fn light(stage: Stage, hit: Hit, blur: f32) -> vec3f {
  let p = hit.local;
  let depth = length(hit.at - stage.eye);
  let along = (p.z - stage.travel) / CELL;
  let across = select(p.x, p.y, hit.side) / CELL;
  let wall = select(f32(p.y > 0.0), 2.0 + f32(p.x > 0.0), hit.side);
  let facing = max(abs(select(hit.ray.y, hit.ray.x, hit.side)), 0.02);
  let pixel = depth / stage.eye.z / stage.density / CELL * blur;
  let print = vec2f(pixel, pixel / facing);

  let hair = 1.0 / CELL;
  let fine = max(ruled(across, hair, print.x), ruled(along, hair, print.y));
  let seam = max(
    ruled(across / PANEL, hair * 1.6 / PANEL, print.x / PANEL),
    ruled(along / PANEL, hair * 1.6 / PANEL, print.y / PANEL),
  );
  var color = vec3f(fine * 0.028 + seam * 0.11);

  // Frames of light the viewer flies through, every other one broken.
  let index = floor(along / FRAME + 0.5);
  let cut = mix(1.0, on(random2(across / PANEL + index * 7.0, wall * 91.0).x, 0.55), abs(index % 2.0));
  color += vec3f(ruled(along / FRAME, 5.0 * hair / FRAME, print.y / FRAME) * 2.4 * cut);

  // Runners: a hot head on a grid line, dragging a hard-edged tail.
  let lane = floor(across + 0.5);
  let seed = random2(lane, wall * 977.0 + 13.0);
  let length = mix(24.0, 70.0, seed.y);
  let phase = fract((along * select(-1.0, 1.0, seed.y > 0.5) + stage.time * mix(4.0, 13.0, seed.x)) / length + seed.x * 31.0);
  let tail = smoothstep(0.55, 0.0, phase) * 0.55 + smoothstep(0.03, 0.0, phase) * 3.0;
  let track = ruled(across, 2.6 * hair, print.x) * on(seed.y * 1.7 % 1.0, 0.66);
  let hue = mix(vec3f(1.0), RED * 1.7, on(seed.x, 0.52));
  color += hue * track * tail * (1.0 + stage.energy * 1.5);

  // The circuit wakes up around the pointer.
  let near = smoothstep(420.0, 0.0, distance(hit.at.xy * (stage.eye.z / max(stage.eye.z - hit.at.z, 1.0))
    + stage.eye.xy * (1.0 - stage.eye.z / max(stage.eye.z - hit.at.z, 1.0)), stage.pointer));
  color += vec3f(fine * 0.3 + seam * 0.5) * near * near * stage.pull;

  // Commands send a shell of light down the corridor that flashes panels.
  let front = (distance(hit.at, stage.pulse) - stage.pulseAge * 3200.0) / 240.0;
  let shell = exp(-front * front) * exp(-stage.pulseAge * 1.1);
  let flash = on(random2(along, across + wall * 53.0).y, 0.8);
  color += stage.pulseColor * shell * (fine * 1.4 + seam * 3.0 + flash * 0.35);
  return color * fogAt(hit);
}

struct Ribbon {
  color: vec3f,
  alpha: f32,
  t: f32,
}

// Walls of light left standing on the floor by something fast. Each runs down
// one lane, turns a hard corner and carries on down another.
fn ribbons(stage: Stage, origin: vec3f, ray: vec3f, limit: f32) -> Ribbon {
  let center = stage.view * 0.5;
  let floorY = center.y + 2.0;
  let lanes = max(floor(center.x / CELL) - 1.0, 2.0);
  // The slack keeps a ribbon's foot from flickering against the floor.
  var best = Ribbon(vec3f(0.0), 0.0, limit + 6.0);

  for (var i = 0; i < RIBBONS; i++) {
    let id = f32(i);
    let cycle = stage.time * 0.085 + id * 0.37;
    let lap = floor(cycle);
    let a = random2(id, lap);
    let b = random2(id + 40.0, lap);
    let height = mix(0.55, 1.0, b.y) * CELL;
    let head = mix(1100.0, -9500.0, fract(cycle));
    let rear = head + mix(1900.0, 3600.0, a.y);
    let corner = mix(-700.0, -3000.0, b.x);
    let first = (floor(a.x * lanes * 2.0) - lanes + 0.5) * CELL;
    let second = first + select(-1.0, 1.0, first < 0.0) * CELL * (1.0 + floor(a.y * lanes * 0.8));
    let hue = select(vec3f(1.5), RED * 2.6, i % 2 == 0);

    for (var leg = 0; leg < 3; leg++) {
      var t = 0.0;
      var q = vec3f(0.0);
      var inside = false;
      if (leg == 2) {
        t = (corner - origin.z) / ray.z;
        q = vec3f(turn(twistAt(stage, corner)) * (origin.xy + ray.xy * t - center), corner);
        inside = q.x > min(first, second) && q.x < max(first, second) && head < corner && rear > corner;
      } else {
        let x = select(first, second, leg == 1);
        var angle = twistAt(stage, -800.0);
        for (var k = 0; k < 6; k++) {
          let m = turn(angle);
          let o = m * (origin.xy - center);
          let d = m * ray.xy;
          t = (x - o.x) / select(d.x, 1e-4, abs(d.x) < 1e-4);
          q = vec3f(o + d * t, origin.z + ray.z * t);
          angle = mix(twistAt(stage, q.z), angle, 0.35);
        }
        inside = q.z > head && q.z < rear && select(q.z > corner, q.z <= corner, leg == 1);
      }
      let up = (floorY - q.y) / height;
      if (!inside || t <= 0.0 || t >= best.t || up < 0.0 || up > 1.0) { continue; }
      let rim = smoothstep(0.93, 0.965, up) + smoothstep(0.03, 0.0, up) * 0.6;
      let age = clamp((q.z - head) / (rear - head), 0.0, 1.0);
      let fade = smoothstep(1.0, 0.7, age) * exp(-max(-q.z, 0.0) / 2600.0) * smoothstep(500.0, 0.0, q.z);
      let body = 0.26 + 0.2 * up;
      best = Ribbon(hue * (body + rim * 1.9 + smoothstep(0.05, 0.0, age) * 1.6), clamp(0.42 + rim, 0.0, 1.0) * fade, t);
    }
  }
  return best;
}

/** One straight look down the grid, for reflections in other things. */
export fn gridLight(stage: Stage, origin: vec3f, ray: vec3f, blur: f32) -> vec3f {
  return light(stage, trace(stage, origin, ray), blur) * stage.brightness;
}

export fn grid(stage: Stage, origin: vec3f, ray: vec3f) -> vec3f {
  let hit = trace(stage, origin, ray);
  let fog = fogAt(hit);
  var color = light(stage, hit, 1.0);

  // Polished panels: each one sits at a slightly different angle and finish.
  let along = (hit.local.z - stage.travel) / CELL / PANEL;
  let across = select(hit.local.x, hit.local.y, hit.side) / CELL / PANEL;
  let finish = random2(along, across + select(0.0, 77.0, hit.side));
  let tilt = (finish.yx - 0.5) * 0.012;
  let normal = normalize(hit.normal + vec3f(tilt, tilt.x));
  let bounce = reflect(ray, normal);
  let gloss = fresnel(-dot(ray, normal), 0.05) * mix(0.55, 1.0, finish.x);
  let start = hit.at + hit.normal * 2.0;
  let mirrored = trace(stage, start, bounce);
  var reflection = light(stage, mirrored, mix(2.0, 5.0, finish.y));
  if (!hit.side && hit.local.y > 0.0) {
    let wall = ribbons(stage, start, bounce, mirrored.t);
    reflection = mix(reflection, wall.color, wall.alpha);
  }
  color += reflection * gloss * fog * 1.3 + vec3f(0.0035) * fog * (0.5 + finish.x);

  let wall = ribbons(stage, origin, ray, hit.t);
  return mix(color, wall.color, wall.alpha) * stage.brightness;
}
