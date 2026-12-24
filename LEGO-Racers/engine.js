(function (root) {
  "use strict";
  const radians = Math.PI / 180;
  const angles = [50, 37.5, 27.5, 20, 12.5, 7.5];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const gearNumber = n => clamp(Math.round(n), 1, 6);
  function initial() {
    return { x: 0, y: 0, a: 0, gear: 0, fuel: 100, tires: 100 };
  }
  function limits(state, gear) {
    const g = gearNumber(gear);
    // Adjacent gears share 0.2 free lengths. Draft extends that window.
    const min = g, max = g + 1.2 + (state.draft ? 0.5 : 0), angle = angles[g - 1] * radians;
    return {
      min, max, angle,
      low: Math.max(0.5, min - Math.min(1, Math.max(0, state.tires) / 10)),
      high: max + Math.min(1, Math.max(0, state.fuel) / 10),
      wide: angle + Math.min(1, Math.max(0, state.tires) / 5) * 7.5 * radians
    };
  }
  function plan(state, gear, distance, offset) {
    const current = clamp(Math.round(state.gear), 0, 6);
    const g = clamp(gearNumber(gear), Math.max(1, current - 1), Math.min(6, current + 1));
    const l = limits(state, g);
    const d = clamp(distance, l.low, l.high);
    const fuelCost = Math.max(0, d - l.max) * 10;
    const brakeCost = Math.max(0, l.min - d) * 10;
    // Braking uses the tire reserve before extra steering.
    const extraAngle = Math.min(7.5 * radians, Math.max(0, state.tires - brakeCost) / 5 * 7.5 * radians);
    const maxAngle = l.angle + extraAngle;
    const o = clamp(offset, -maxAngle, maxAngle);
    const steerCost = Math.max(0, Math.abs(o) - l.angle) / (7.5 * radians) * 5;
    const tireCost = brakeCost + steerCost;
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
    const end = { ...at(1), gear: g, fuel: Math.max(0, state.fuel - fuelCost), tires: Math.max(0, state.tires - tireCost) };
    // An impact cannot spend tyres on behalf of the driver.
    const lower = limits(state, Math.max(1, g - 1));
    const recovery = { min: lower.min, turn: lower.angle * 2 };
    return { distance: d, offset: o, fuelCost, tireCost, end, at, recovery };
  }
  const Drive = { initial, limits, plan };
  root.Drive = Drive;
  if (typeof module !== "undefined" && module.exports) module.exports = Drive;
})(globalThis);
