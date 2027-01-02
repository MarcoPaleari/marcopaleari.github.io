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
  const sinc = angle => Math.abs(angle) < 1e-10 ? 1 : Math.sin(angle) / angle;
  const chord = (arcLength, offset) => arcLength * sinc(offset);
  const arc = (chordLength, offset) => chordLength / sinc(offset);
  function allowedGears(state) {
    const gears = profile(state).gears;
    const current = clamp(Math.round(state.gear || 0), 0, gears.length);
    if (!current) return [1];
    // An interrupted move restarts in its forced gear only.
    if (state.lastDistance === null) return [current];
    // States without a recorded arc use the previous gear's minimum.
    const d = Number.isFinite(state.lastDistance) ? state.lastDistance : gears[current - 1][0];
    const v = clamp(d, gears[0][0], gears.at(-1)[1]);
    return gears.flatMap(([min, max], i) => v >= min - 1e-9 && v <= max + 1e-9 ? [i + 1] : []);
  }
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
  function offsetLimits(state, gear, distance) {
    const { gears, brake, steer } = profile(state);
    const [, top] = gears[gearNumber(gear, gears.length) - 1];
    const l = limits(state, gear);
    const s = clamp(distance, l.low, l.high);
    const brakeCost = expense(brake, Math.max(0, l.min - s));
    const scale = s / top;
    const maxOffset = 89.9 * radians;
    return {
      angle: Math.min(maxOffset, l.angle * scale),
      wide: Math.min(maxOffset, (l.angle + available(steer, state.tires - brakeCost) * radians) * scale)
    };
  }
  function plan(state, gear, distance, offset) {
    const { gears, turbo, brake, steer } = profile(state);
    const allowed = allowedGears(state);
    const requested = gearNumber(gear, gears.length);
    const g = allowed.reduce((best, n) => Math.abs(n - requested) < Math.abs(best - requested) ? n : best);
    const l = limits(state, g);
    const d = clamp(distance, l.low, l.high);
    const fuelCost = expense(turbo, Math.max(0, d - l.max));
    const brakeCost = expense(brake, Math.max(0, l.min - d));
    // Braking uses the tire reserve before extra steering.
    const maxAngle = offsetLimits(state, g, d).wide;
    const o = clamp(offset, -maxAngle, maxAngle);
    const top = gears[g - 1][1];
    const steerCost = expense(steer, Math.max(0, Math.abs(o) * top / d - l.angle) / radians);
    const tireCost = brakeCost + steerCost;
    function at(t, origin = state) {
      const u = clamp(t, 0, 1);
      const turn = 2 * o * u;
      const radius = Math.abs(o) < 1e-10 ? 0 : d / (2 * o);
      const localX = radius === 0 ? d * u : radius * Math.sin(turn);
      const localY = radius === 0 ? 0 : radius * (1 - Math.cos(turn));
      return {
        x: origin.x + localX * Math.cos(origin.a) - localY * Math.sin(origin.a),
        y: origin.y + localX * Math.sin(origin.a) + localY * Math.cos(origin.a),
        a: origin.a + turn
      };
    }
    const end = { ...at(1), gear: g, lastDistance: d, fuel: Math.max(0, state.fuel - fuelCost), tires: Math.max(0, state.tires - tireCost) };
    if (state.vehicle !== undefined) end.vehicle = vehicleId(state.vehicle);
    // An impact cannot spend tyres on behalf of the driver.
    const lower = limits(state, Math.max(1, g - 1));
    const lowerTop = gears[Math.max(1, g - 1) - 1][1];
    const recovery = { min: lower.min, turnPerLength: lower.angle * 2 / lowerTop };
    return { start: state, distance: d, chord: chord(d, o), offset: o, fuelCost, tireCost, end, at, recovery };
  }
  // Rendering only. Derive steering expenditure without changing plan data.
  function visualYaw(path,phase) {
    if(!path?.start||path.hit||path.push||path.flightStart!==undefined||path.start.flight||
       !(phase>0&&phase<.8)||!path.offset)return 0;
    const gear=path.end?.gear??path.gear;
    if(!gear||!path.distance)return 0;
    const l=limits(path.start,gear),top=l.max-l.draftBonus;
    const extra=Math.max(0,Math.abs(path.offset)*top/path.distance-l.angle)/radians;
    const cost=expense(profile(path.start).steer,extra);
    if(cost<1e-8)return 0;
    const strength=Math.min(1,cost/5);
    return Math.sign(path.offset)*(10*radians)*strength*Math.sin(Math.PI*phase/.8);
  }
  const Drive = { initial, gearCount, allowedGears, limits, offsetLimits, plan, chord, arc, visualYaw };
  root.Drive = Drive;
  if (typeof module !== "undefined" && module.exports) module.exports = Drive;
})(globalThis);
