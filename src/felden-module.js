/**
 * Zero-dependency FeldenEngine ModuleHost adapter for animaJS.
 */

function readSignal(signals, key, fallback) {
  if (!signals) return fallback;
  const val = typeof signals.get === 'function' ? signals.get(key) : signals[key];
  return val !== undefined ? val : fallback;
}

export function createWildlifeModule({
  id = 'animajs',
  priority = 10,
  cadence = 1,
  onUpdate,
} = {}) {
  const env = {
    time: 0,
    season: 0,
    rainIntensity: 0,
    temperatureC: 15,
    windSpeed: 0,
  };

  let hostCtx = null;

  return {
    id,
    version: '0.6.0',
    priority,
    cadence,

    init(ctx) {
      hostCtx = ctx ?? null;
    },

    update(dt, ctx) {
      const activeCtx = ctx ?? hostCtx;
      const signals = activeCtx?.signals;

      env.time = readSignal(signals, 'time', env.time);
      env.season = readSignal(signals, 'season', env.season);
      env.rainIntensity = readSignal(signals, 'rainIntensity', env.rainIntensity);
      env.temperatureC = readSignal(signals, 'temperatureC', env.temperatureC);
      env.windSpeed = readSignal(signals, 'windSpeed', env.windSpeed);

      onUpdate?.(env, dt, activeCtx);
    },

    dispose() {
      hostCtx = null;
    },
  };
}
