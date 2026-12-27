(function (root) {
  "use strict";
  const Vehicles = typeof module !== "undefined" && module.exports ? require("./vehicles.js") : root.Vehicles;
  const radians = Math.PI / 180;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const vehicleId = id => Object.hasOwn(Vehicles, id) ? id : "monoposto";
  const profile = state => Vehicles[vehicleId(state.vehicle)].drive;
  const gearCount = state => profile(state).gears.length;
  const gearNumber = (n, count) => clamp(Math.round(n), 1, count);
  const available = ({ extra, cost }, reserve) => extra * (cost === 0 ? 1 : clamp(reserve / cost, 0, 1));
  const expense = ({ extra, cost }, used) => extra === 0 ? 0 : cost * (used / extra);
  function initial(vehicle) {
    const state = { x: 0, y: 0, a: 0, gear: 0, fuel: 100, tires: 100 };
    if (vehicle !== undefined) state.vehicle = vehicleId(vehicle);
    return state;
  }
  function limits(state, gear) {
    const { gears, turbo, brake, steer } = profile(state);
    const [min, top, degrees] = gears[gearNumber(gear, gears.length) - 1];
    const draftBonus = state.draft ? 0.5 : 0;
    const max = top + draftBonus, angle = degrees * radians;
    return {
      min, max, angle, draftBonus,
      low: Math.max(0.5, min - available(brake, state.tires)),
      high: max + available(turbo, state.fuel),
      wide: angle + available(steer, state.tires) * radians
    };
  }
  function plan(state, gear, distance, offset) {
    const { gears, turbo, brake, steer } = profile(state);
    const current = clamp(Math.round(state.gear), 0, gears.length);
    const g = clamp(gearNumber(gear, gears.length), Math.max(1, current - 1), Math.min(gears.length, current + 1));
    const l = limits(state, g);
    const d = clamp(distance, l.low, l.high);
    const fuelCost = expense(turbo, Math.max(0, d - l.max));
    const brakeCost = expense(brake, Math.max(0, l.min - d));
    // Braking uses the tire reserve before extra steering.
    const extraAngle = available(steer, state.tires - brakeCost) * radians;
    const maxAngle = l.angle + extraAngle;
    const o = clamp(offset, -maxAngle, maxAngle);
    const steerCost = expense(steer, Math.max(0, Math.abs(o) - l.angle) / radians);
    const tireCost = brakeCost + steerCost;
    function at(t, origin = state) {
      const u = clamp(t, 0, 1);
      const turn = 2 * o * u;
      const radius = Math.abs(o) < 1e-10 ? 0 : d / (2 * Math.sin(o));
      const localX = radius === 0 ? d * u : radius * Math.sin(turn);
      const localY = radius === 0 ? 0 : radius * (1 - Math.cos(turn));
      return {
        x: origin.x + localX * Math.cos(origin.a) - localY * Math.sin(origin.a),
        y: origin.y + localX * Math.sin(origin.a) + localY * Math.cos(origin.a),
        a: origin.a + turn
      };
    }
    const end = { ...at(1), gear: g, fuel: Math.max(0, state.fuel - fuelCost), tires: Math.max(0, state.tires - tireCost) };
    if (state.vehicle !== undefined) end.vehicle = vehicleId(state.vehicle);
    // An impact cannot spend tyres on behalf of the driver.
    const lower = limits(state, Math.max(1, g - 1));
    const recovery = { min: lower.min, turn: lower.angle * 2 };
    return { start: state, distance: d, offset: o, fuelCost, tireCost, end, at, recovery };
  }
  const Drive = { initial, gearCount, limits, plan };
  root.Drive = Drive;
  if (typeof module !== "undefined" && module.exports) module.exports = Drive;
})(globalThis);
