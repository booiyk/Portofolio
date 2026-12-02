export function createKnot(segments = 240, sides = 36) {
  if (!Number.isInteger(segments) || !Number.isInteger(sides) || segments < 12 || sides < 3 || (segments + 1) * (sides + 1) > 65535) {
    throw new RangeError('Mesh resolution is outside the supported range.');
  }
  const positions = [], normals = [], indices = [];
  const curve = t => {
    const radius = 1.05 + 0.36 * Math.cos(3 * t);
    return [radius * Math.cos(2 * t), 0.52 * Math.sin(3 * t), radius * Math.sin(2 * t)];
  };
  const normalize = v => {
    const length = Math.hypot(...v);
    return v.map(value => value / length);
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments * Math.PI * 2;
    const center = curve(t), next = curve(t + 0.001), previous = curve(t - 0.001);
    const tangent = normalize(next.map((value, axis) => value - previous[axis]));
    const normal = normalize(cross(tangent, [0, 1, 0]));
    const binormal = normalize(cross(tangent, normal));
    for (let j = 0; j <= sides; j++) {
      const angle = j / sides * Math.PI * 2;
      const n = normal.map((value, axis) => value * Math.cos(angle) + binormal[axis] * Math.sin(angle));
      normals.push(...n);
      positions.push(...center.map((value, axis) => value + 0.255 * n[axis]));
      if (i < segments && j < sides) {
        const a = i * (sides + 1) + j, b = a + sides + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals), indices: new Uint16Array(indices) };
}
