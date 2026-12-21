// Sunset Circuit • procedural audio. The game clock pumps the radio scheduler.
function createSound() {
  let ctx, out, motor, rumble, tires, ocean, gust, siren, alarm, overtone, noise;
  let enabled = true, paused = false, vehicle = null, lastMix = -1, radio = null;
  let gear = 0, previousCar, shiftAt = -1, lastImpact = -1, lastHorn = -1;
  let lastDoor = -1, nextBeat = 0, tick = 0, suspended = true;
  const bound = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const gain = (dest, value = 0) => {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(dest);
    return node;
  };
  function filter(dest, type, frequency, q = .7) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(dest);
    return node;
  }
  function source(dest, wave, pitch, at) {
    let node;
    if (wave === 'noise') {
      node = ctx.createBufferSource();
      node.buffer = noise;
      node.loop = true;
      node.playbackRate.value = pitch;
    } else {
      node = ctx.createOscillator();
      node.type = wave;
      node.frequency.value = pitch;
    }
    node.connect(dest);
    node.start(at);
    return node;
  }
  const glide = (param, value, seconds = .05) =>
    param.setTargetAtTime(value, ctx.currentTime, seconds);
  function init() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    radio = null;
    suspended = true;
    lastImpact = lastHorn = lastDoor = shiftAt = -1;
    out = gain(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
    const now = ctx.currentTime;
    motor = gain(out);
    const pipes = filter(motor, 'lowpass', 440);
    // Alternating firing pulses, intake whine and a low exhaust fundamental.
    rumble = [
      source(gain(pipes, .5), 'triangle', 39, now),
      source(gain(pipes, .29), 'sawtooth', 78, now),
      source(gain(pipes, .17), 'triangle', 118, now),
      source(gain(pipes, .09), 'sawtooth', 156, now)
    ];
    rumble.filterNode = pipes;
    tires = gain(out);
    source(filter(tires, 'bandpass', 710, .47), 'noise', .97, now);
    ocean = gain(out);
    gust = filter(ocean, 'lowpass', 980);
    source(gust, 'noise', .71, now);
    source(filter(ocean, 'bandpass', 2480, .8), 'noise', 1.17, now);
    siren = gain(out);
    alarm = source(siren, 'sine', 620, now);
    overtone = source(gain(siren, .13), 'sine', 1240, now);
  }
  function unlock() {
    try {
      if (!ctx || ctx.state === 'closed') init();
      if (!ctx || !out) return;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      lastMix = -1;
    } catch (_) {
      // A partially supported context must not leave an incomplete mixer active.
      out = null;
    }
  }
  function voice(bus, at, wave, pitch, volume, duration, attack = .005, slide, cut) {
    const env = gain(bus);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + attack);
    env.gain.exponentialRampToValueAtTime(.00001, at + duration);
    const dest = cut ? filter(env, cut < 0 ? 'highpass' : 'lowpass', Math.abs(cut)) : env;
    const node = source(dest, wave, pitch, at);
    if (slide) {
      node.frequency.setValueAtTime(pitch, at);
      node.frequency.exponentialRampToValueAtTime(slide, at + duration * .62);
    }
    node.stop(at + duration + .01);
    node.onended = () => {
      node.disconnect();
      if (cut) dest.disconnect();
      env.disconnect();
    };
  }
  function audible() {
    return ctx && out && ctx.state === 'running' && enabled && !paused;
  }
  function horn() {
    if (!audible() || !vehicle || ctx.currentTime - lastHorn < .18) return;
    const now = lastHorn = ctx.currentTime;
    const low = vehicle === 'suv' ? 303 : 353;
    voice(out, now, 'sawtooth', low, .125, .47, .045, low - 4, 1600);
    voice(out, now + .012, 'sawtooth', low * 1.245, .1, .44, .045, low * 1.23, 1850);
  }
  function impact(force = .6) {
    if (!audible() || ctx.currentTime - lastImpact < .14) return;
    const now = lastImpact = ctx.currentTime, v = .05 + .36 * bound(force, 0, 1);
    voice(out, now, 'sine', 137, v, .32, .003, 34);
    voice(out, now, 'noise', .89, v, .26, .002, null, 1850);
    voice(out, now + .037, 'triangle', 232, v * .24, .23, .001, 97);
  }
  function door() {
    if (!audible() || ctx.currentTime - lastDoor < .17) return;
    const now = lastDoor = ctx.currentTime;
    voice(out, now, 'noise', 1.3, .1, .046, .001, null, 3200);
    voice(out, now + .092, 'sine', 143, .22, .18, .003, 51);
    voice(out, now + .096, 'noise', .79, .18, .12, .002, null, 1300);
  }
  // Each row contains bass, three chord tones and an eight-bar melodic motif.
  const sunset = [
    [42, 57, 61, 68, 76, 73, 69], [38, 54, 61, 64, 73, 69, 68],
    [33, 56, 61, 64, 71, 73, 76], [40, 56, 59, 64, 68, 71, 73],
    [42, 57, 61, 68, 76, 78, 80], [38, 54, 61, 64, 81, 76, 73],
    [33, 56, 61, 64, 71, 69, 73], [40, 56, 59, 64, 68, 66, 64]
  ];
  const lagoon = [
    [43, 54, 59, 62, 74, 71, 69], [35, 54, 57, 62, 71, 69, 66],
    [33, 55, 60, 64, 67, 69, 72], [38, 54, 60, 64, 69, 66, 64],
    [43, 54, 59, 62, 74, 76, 78], [35, 54, 57, 62, 81, 78, 74],
    [33, 55, 60, 64, 76, 72, 71], [38, 54, 60, 64, 69, 67, 66]
  ];
  function step(at, index, tropical) {
    const bus = radio.bus, bar = (index >> 4) % 8, part = index % 16;
    const chord = (tropical ? lagoon : sunset)[bar];
    if (part % (tropical ? 4 : 8) === 0 || (!tropical && part === 11))
      voice(bus, at, 'sine', 135, .31, .29, .003, 39);
    if (part === 4 || part === 12)
      voice(bus, at, 'noise', .9, .095, .19, .004, null, -1040);
    if (part % 4 === 2 || (tropical && part % 4 === 3))
      voice(bus, at, 'noise', 1.22, part % 2 ? .024 : .05, .1, .001, null, -6400);
    if ((tropical ? [0, 3, 6, 10, 14] : [0, 4, 6, 8, 12, 14]).includes(part))
      voice(bus, at, 'triangle', hz(chord[0] + (part === 14 ? 7 : 0)), .24, .45, .01);
    if (tropical ? part === 2 || part === 10 : part === 0) {
      for (let i = 1; i < 4; i++)
        voice(bus, at + .013 * i, 'triangle', hz(chord[i]), .076,
          tropical ? .76 : 3.8, tropical ? .014 : .31);
    }
    const slot = (tropical ? [1, 7, 12] : [2, 8, 11]).indexOf(part);
    if (slot !== -1) {
      const note = hz(chord[4 + slot]);
      voice(bus, at, 'sine', note, .087, tropical ? .66 : 1.2, .013);
      voice(bus, at + .004, 'triangle', note * 2.003, .025, .24, .005);
      voice(bus, at + (tropical ? .39 : .48), 'sine', note, .023, .74, .026);
    }
  }
  function schedule(station, now) {
    if (radio && radio.id !== station) {
      const old = radio.bus;
      glide(old.gain, 0, .035);
      setTimeout(() => old.disconnect(), 300);
      radio = null;
    }
    if (!station) return;
    if (!radio) {
      radio = {id:station, bus:gain(out)};
      glide(radio.bus.gain, .46, .12);
      tick = 0;
      nextBeat = now + .02;
    }
    const span = 15 / (station === 2 ? 114 : 93);
    if (nextBeat < now - span) nextBeat = now + .01;
    while (nextBeat < now + .16) {
      step(Math.max(now, nextBeat), tick++, station === 2);
      nextBeat += span;
    }
  }
  function update(state) {
    vehicle = state.vehicle;
    enabled = state.enabled !== false;
    paused = !!state.paused;
    if (!ctx || !out || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (suspended !== (!enabled || paused)) {
      suspended = !enabled || paused;
      glide(out.gain, suspended ? 0 : .51, suspended ? .009 : .045);
      lastMix = -1;
    }
    if (suspended || now - lastMix < .024) return;
    lastMix = now;
    const speed = bound(state.speed || 0, 0, 60);
    const power = state.throttle ? 1 : 0, wanted = bound(state.police || 0, 0, 5);
    const shifts = [0, 11, 21, 32, 44, 56];
    if (vehicle !== previousCar) {
      gear = 0;
      previousCar = vehicle;
    }
    if (speed > shifts[gear + 1]) {
      gear++;
      shiftAt = now;
    } else if (gear && speed < shifts[gear] - 3) gear--;
    const rev = bound(speed / (shifts[gear + 1] || 70), 0, 1);
    const changing = now - shiftAt < .095;
    const factor = vehicle === 'sport' ? 1.12 : vehicle === 'suv' ? .82 : 1;
    const pitch = factor * (36 + rev * 97 + power * 7 + .8 * Math.sin(now * 18));
    const ratios = [1, 2.01, 3.007, 3.982];
    rumble.forEach((node, i) => glide(node.frequency, pitch * ratios[i], .062));
    glide(rumble.filterNode.frequency, 245 + rev * 358 + power * 406);
    glide(motor.gain, vehicle ? (.085 + rev * .062 + power * .075) * (changing ? .49 : 1) : 0);
    glide(tires.gain, vehicle ? speed * .0022 : 0);
    const wave = Math.sin(now * .79) * .32 + Math.sin(now * 1.18) * .13;
    const shore = bound(1 - (state.distanceToSea ?? 300) / 140, 0, 1);
    glide(gust.frequency, 1020 + 760 * wave, .19);
    glide(ocean.gain, shore * (.7 + wave) * (vehicle ? .085 : .16), .25);
    const wail = 756 + 252 * Math.sin(now * (wanted > 2 ? 5.6 : 3.3));
    glide(alarm.frequency, wail, .025);
    glide(overtone.frequency, wail * 2, .025);
    glide(siren.gain, wanted ? .016 + wanted * .004 : 0, .25);
    schedule(vehicle && (state.station === 1 || state.station === 2) ? state.station : 0, now);
  }
  return {unlock, update, horn, impact, door};
}
