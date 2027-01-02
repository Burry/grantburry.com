// Walls of light left standing on the floor by something fast. Each runs down
// one lane, turns a hard corner and carries on down another. The first half of
// the instances are their reflections, upside down under the floor.
import { Stage, RED, corner, display, line, project, turn, twistAt } from "./stage.wgsl";
import { pcg2d, unitFloat } from "@vgpu/wgsl-std/hash";

@group(0) @binding(0) var<uniform> stage: Stage;

const CELL = 72.0;
const RIBBONS = 5u;
const SEGMENTS = 24u;

struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) up: f32,
  @location(1) age: f32,
  @location(2) z: f32,
  @location(3) @interpolate(flat, either) color: vec3f,
}

fn random2(x: u32, y: f32) -> vec2f {
  let h = pcg2d(vec2u(x, u32(i32(y) + (1 << 20))));
  return vec2f(unitFloat(h.x), unitFloat(h.y));
}

@vertex
fn vs_main(@builtin(vertex_index) vertex: u32, @builtin(instance_index) instance: u32) -> Varyings {
  let id = instance % RIBBONS;
  let mirrored = instance < RIBBONS;
  let cycle = stage.time * 0.085 + f32(id) * 0.37;
  let a = random2(id, floor(cycle));
  let b = random2(id + 40u, floor(cycle));
  let half = stage.view * 0.5 + 2.0;
  let lanes = max(floor(half.x / CELL) - 1.0, 2.0);

  let head = mix(1100.0, -9500.0, fract(cycle));
  let rear = head + mix(1900.0, 3600.0, a.y);
  let bend = mix(-700.0, -3000.0, b.x);
  let first = (floor(a.x * lanes * 2.0) - lanes + 0.5) * CELL;
  let second = first + select(-1.0, 1.0, first < 0.0) * CELL * (1.0 + floor(a.y * lanes * 0.8));

  // Leg 0 is before the corner, leg 1 after it, and leg 2 crosses between.
  let at = corner(vertex);
  let step = (f32(vertex / 6u % SEGMENTS) + at.x) / f32(SEGMENTS);
  let leg = vertex / (6u * SEGMENTS);
  var x = mix(first, second, step);
  var z = bend;
  var shown = head < bend && rear > bend;
  if (leg == 0u) {
    x = first;
    z = mix(clamp(head, bend, 250.0), clamp(rear, bend, 250.0), step);
    shown = rear > bend;
  } else if (leg == 1u) {
    x = second;
    z = mix(min(head, bend), min(rear, bend), step);
    shown = head < bend;
  }

  let height = mix(0.55, 1.0, b.y) * CELL * select(1.0, -1.0, mirrored);
  let world = vec3f(stage.view * 0.5 + turn(-twistAt(stage, z)) * vec2f(x, half.y - at.y * height), z);
  let clip = select(vec4f(2.0, 2.0, 2.0, 1.0), project(stage, world), shown);
  let hue = select(vec3f(1.0), RED, id % 2u == 0u) * select(1.0, 0.22, mirrored);
  return Varyings(clip, at.y, (z - head) / (rear - head), z, hue);
}

@fragment
fn fs_main(in: Varyings) -> @location(0) vec4f {
  let pixel = max(fwidth(in.up), 1e-4);
  let rim = line(in.up - 0.965, 0.05, pixel);
  let edge = clamp((1.0 - in.up) / pixel, 0.0, 1.0);
  let fade = smoothstep(1.0, 0.6, in.age) * exp(-max(-in.z, 0.0) / 2600.0) * smoothstep(250.0, -150.0, in.z);
  let strength = mix(0.05 + 0.1 * in.up, 1.0, rim) * edge * fade * stage.brightness;
  let color = display(in.color * strength * mix(1.0, stage.peak, 0.5 * rim), in.clip.xy);
  return vec4f(color, strength * 0.6);
}
