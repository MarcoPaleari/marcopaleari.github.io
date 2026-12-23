(function (root) {
  "use strict";
  const radians = Math.PI / 180;
  const angles = [50, 37.5, 27.5, 20, 12.5, 7.5];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const gearNumber = n => clamp(Math.round(n), 1, 6);
  function initial() {
    return { x: 0, y: 0, a: 0, gear: 1, fuel: 100, tires: 100 };
  }
  function limits(state, gear) {
    const g = gearNumber(gear);
    const min = g, max = g + 1.5, angle = angles[g - 1] * radians;
    return {
      min, max, angle,
      low: state.tires >= 10 ? Math.max(0.5, min - 1) : min,
      high: state.fuel >= 10 ? max + 1 : max,
      wide: state.tires >= 5 ? angle + 7.5 * radians : angle
    };
  }
  function plan(state, gear, distance, offset) {
    const current = gearNumber(state.gear);
    const g = clamp(gearNumber(gear), Math.max(1, current - 1), Math.min(6, current + 1));
    const l = limits(state, g);
    const d = clamp(distance, l.low, l.high);
    const o = clamp(offset, -l.wide, l.wide);
    const fuelCost = d > l.max ? 10 : 0;
    const tireCost = (d < l.min ? 10 : 0) + (Math.abs(o) > l.angle ? 5 : 0);
    // Both extensions share the same tire reserve.
    if (tireCost > state.tires) {
      return plan(state, g, d, clamp(o, -l.angle, l.angle));
    }
    function at(t) {
      const u = clamp(t, 0, 1);
      const turn = 2 * o * u;
      const radius = Math.abs(o) < 1e-10 ? 0 : d / (2 * Math.sin(o));
      const localX = radius === 0 ? d * u : radius * Math.sin(turn);
      const localY = radius === 0 ? 0 : radius * (1 - Math.cos(turn));
      return {
        x: state.x + localX * Math.cos(state.a) - localY * Math.sin(state.a),
        y: state.y + localX * Math.sin(state.a) + localY * Math.cos(state.a),
        a: state.a + turn
      };
    }
    const end = { ...at(1), gear: g, fuel: state.fuel - fuelCost, tires: state.tires - tireCost };
    return { distance: d, offset: o, fuelCost, tireCost, end, at };
  }
  const Drive = { initial, limits, plan };
  root.Drive = Drive;
  if (typeof module !== "undefined" && module.exports) module.exports = Drive;
})(globalThis);
