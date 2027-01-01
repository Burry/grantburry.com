export struct Globe {
  matrix: mat4x4f,
  eye: vec3f,
  time: f32,
  light: vec3f,
  peak: f32,
  // Where the land starts to appear, and how far that has come.
  middle: vec3f,
  shown: f32,
  size: vec2f,
  density: f32,
  routes: f32,
  // Where the viewer is, in degrees, which moves close flakes more than far ones.
  drift: vec2f,
  snow: f32,
}

/** Moves a point of a line sideways on the screen, by canvas pixels. */
export fn widen(globe: Globe, at: vec3f, ahead: vec3f, side: f32) -> vec4f {
  let clip = globe.matrix * vec4f(at, 1.0);
  let next = globe.matrix * vec4f(ahead, 1.0);
  let direction = normalize((next.xy / next.w - clip.xy / clip.w) * globe.size + vec2f(1e-6, 0.0));
  let shift = vec2f(-direction.y, direction.x) * side * 2.0 / (globe.size * globe.density) * clip.w;
  return vec4f(clip.xy + shift, clip.zw);
}
