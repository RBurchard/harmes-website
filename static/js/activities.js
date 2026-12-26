(function () {
  'use strict';

  // Theme Toggle (shared with index.html)
  const THEME_STORAGE_KEY = 'rb-theme-preference';
  const SUN_ICON_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
  const MOON_ICON_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';

  function getPreferredTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) { /* ignore */ }
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.innerHTML = theme === 'dark' ? SUN_ICON_SVG : MOON_ICON_SVG;
      btn.setAttribute('title', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
  }

  function initTheme() {
    applyTheme(getPreferredTheme());
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', function () {
        const cur = document.documentElement.getAttribute('data-theme') || 'light';
        const next = cur === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch (e) { /* ignore */ }
        applyTheme(next);
      });
    }
  }

  // Deterministic pseudo-noise helper
  function noise(t, seed) {
    return Math.sin(t * 12.9898 + seed * 78.233) * 0.5 +
           Math.sin(t * 27.13 + seed * 19.7) * 0.3 +
           Math.cos(t * 43.7 + seed * 5.3) * 0.2;
  }

  // Spectrogram color map (dark navy -> blue -> purple -> yellow)
  function specColor(val) {
    const v = Math.max(0, Math.min(1, val));
    let r, g, b;
    if (v < 0.35) {
      const k = v / 0.35;
      r = Math.round(9 + k * (29 - 9));
      g = Math.round(21 + k * (78 - 21));
      b = Math.round(36 + k * (216 - 36));
    } else if (v < 0.7) {
      const k = (v - 0.35) / 0.35;
      r = Math.round(29 + k * (168 - 29));
      g = Math.round(78 + k * (85 - 78));
      b = Math.round(216 + k * (247 - 216));
    } else {
      const k = (v - 0.7) / 0.3;
      r = Math.round(168 + k * (250 - 168));
      g = Math.round(85 + k * (204 - 85));
      b = Math.round(247 + k * (21 - 247));
    }
    return `rgb(${r},${g},${b})`;
  }

  // All 15 HARMES Activities
  const ACTIVITIES = [
    {
      id: 'brush_teeth',
      name: 'Brushing teeth',
      desc: 'High-frequency wrist oscillation near the mouth with bristle scrubbing acoustics.',
      envProps: ['prop-sink'],
      handPropR: 'toothbrush',
      waterOn: false,
      mist: 0.15,
      pose: (t) => ({
        torso: 4,
        head: 6 + Math.sin(t * 14) * 2,
        armR: -75 + Math.sin(t * 16) * 8,
        forearmR: -85 + Math.sin(t * 16) * 14,
        armL: 12,
        forearmL: -18
      }),
      imu: (t) => ({
        x: Math.sin(t * 16) * 1.45 + noise(t, 1) * 0.25,
        y: 0.8 + Math.cos(t * 16) * 0.95,
        z: Math.sin(t * 32) * 0.75
      }),
      humidity: (t) => 46 + 2.5 * (1 - Math.exp(-t * 0.08)),
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const burst = 0.5 + 0.5 * Math.sin(t * 16);
        const band = Math.exp(-Math.pow((f - 0.55) / 0.22, 2));
        return Math.min(1, 0.1 + burst * band * 0.72 + Math.abs(noise(t + f, 2)) * 0.18);
      })
    },
    {
      id: 'clean_dishwasher',
      name: 'Cleaning out the dishwasher',
      desc: 'Bending forward to lift dishes from the lower rack and placing them aside.',
      envProps: ['prop-dishwasher'],
      handPropR: 'plate',
      waterOn: false,
      mist: 0.25,
      pose: (t) => {
        const cycle = Math.sin(t * 1.8);
        return {
          torso: 16 + cycle * 10,
          head: 14 + cycle * 6,
          armR: -35 - cycle * 28,
          forearmR: -45 - cycle * 18,
          armL: -25 - cycle * 20,
          forearmL: -35 - cycle * 15
        };
      },
      imu: (t) => ({
        x: Math.sin(t * 1.8) * 0.85 + Math.sin(t * 7.2) * 0.2,
        y: -0.6 + Math.cos(t * 1.8) * 0.7,
        z: Math.sin(t * 3.6) * 0.55 + noise(t, 3) * 0.15
      }),
      humidity: (t) => 47 + 4.5 * (1 - Math.exp(-t * 0.1)),
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const clink = Math.pow(Math.max(0, Math.sin(t * 3.6)), 14);
        const clinkBand = Math.exp(-Math.pow((f - 0.72) / 0.14, 2));
        return Math.min(1, 0.08 + clink * clinkBand * 0.85 + Math.abs(noise(t + f, 4)) * 0.1);
      })
    },
    {
      id: 'clean_table',
      name: 'Cleaning table',
      desc: 'Lateral sweeping arm motions across the tabletop surface.',
      envProps: ['prop-table'],
      handPropR: 'sponge',
      waterOn: false,
      mist: 0.05,
      pose: (t) => ({
        torso: 12,
        head: 16,
        armR: -42 + Math.sin(t * 4.5) * 26,
        forearmR: -48 + Math.cos(t * 4.5) * 22,
        armL: -10,
        forearmL: -25
      }),
      imu: (t) => ({
        x: Math.cos(t * 4.5) * 1.25 + noise(t, 5) * 0.15,
        y: 0.3 + Math.sin(t * 4.5) * 0.65,
        z: Math.sin(t * 9.0) * 0.55
      }),
      humidity: () => 45.2,
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const rub = 0.4 + 0.5 * Math.abs(Math.cos(t * 4.5));
        const lowMid = Math.exp(-Math.pow((f - 0.32) / 0.2, 2));
        return Math.min(1, 0.07 + rub * lowMid * 0.52 + Math.abs(noise(t + f, 6)) * 0.08);
      })
    },
    {
      id: 'cream_hands',
      name: 'Cream hands',
      desc: 'Both hands rubbing together in front of the torso with quiet acoustic profile.',
      envProps: [],
      handPropR: '',
      waterOn: false,
      mist: 0.0,
      pose: (t) => ({
        torso: 2,
        head: 12,
        armR: -32 + Math.sin(t * 6.5) * 7,
        forearmR: -78 + Math.cos(t * 6.5) * 10,
        armL: -28 - Math.sin(t * 6.5) * 7,
        forearmL: -74 - Math.cos(t * 6.5) * 10
      }),
      imu: (t) => ({
        x: Math.sin(t * 6.5) * 0.72 + noise(t, 7) * 0.12,
        y: 0.45 + Math.cos(t * 6.5) * 0.58,
        z: Math.sin(t * 13) * 0.35
      }),
      humidity: () => 45.0,
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        return Math.min(1, 0.06 + Math.exp(-f * 3) * 0.18 + Math.abs(noise(t + f, 8)) * 0.08);
      })
    },
    {
      id: 'cut_vegetables',
      name: 'Cutting vegetables',
      desc: 'Periodic downward chopping strokes on the cutting board with sharp acoustic transients.',
      envProps: ['prop-table', 'prop-cutting-board'],
      handPropR: 'knife',
      waterOn: false,
      mist: 0.05,
      pose: (t) => {
        const chop = Math.pow(0.5 + 0.5 * Math.sin(t * 7.5), 2);
        return {
          torso: 8,
          head: 18,
          armR: -36 + chop * 10,
          forearmR: -58 + chop * 22,
          armL: -30,
          forearmL: -62
        };
      },
      imu: (t) => {
        const spike = Math.pow(Math.max(0, Math.sin(t * 7.5)), 8);
        return {
          x: 0.25 + spike * 0.9,
          y: -0.3 - spike * 1.65,
          z: noise(t, 9) * 0.25 + spike * 0.6
        };
      },
      humidity: () => 45.8,
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const chopImpact = Math.pow(Math.max(0, Math.sin(t * 7.5)), 12);
        return Math.min(1, 0.07 + chopImpact * (0.45 + 0.5 * Math.exp(-Math.pow((f - 0.45) / 0.35, 2))) + Math.abs(noise(t + f, 10)) * 0.06);
      })
    },
    {
      id: 'disinfecting_hands',
      name: 'Disinfecting hands',
      desc: 'Brisk hand-rubbing motion with short initial pump/spray sound.',
      envProps: [],
      handPropR: 'bottle',
      waterOn: false,
      mist: 0.12,
      pose: (t) => ({
        torso: 2,
        head: 10,
        armR: -34 + Math.sin(t * 8.5) * 9,
        forearmR: -76 + Math.cos(t * 8.5) * 12,
        armL: -30 - Math.sin(t * 8.5) * 9,
        forearmL: -72 - Math.cos(t * 8.5) * 12
      }),
      imu: (t) => ({
        x: Math.sin(t * 8.5) * 0.95 + noise(t, 11) * 0.15,
        y: 0.5 + Math.cos(t * 8.5) * 0.72,
        z: Math.sin(t * 17) * 0.45
      }),
      humidity: (t) => 45.5 + 1.5 * (1 - Math.exp(-t * 0.12)),
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const spray = Math.pow(Math.max(0, Math.sin(t * 1.4)), 16);
        return Math.min(1, 0.07 + spray * 0.75 * f + Math.abs(noise(t + f, 12)) * 0.12);
      })
    },
    {
      id: 'drink',
      name: 'Drinking',
      desc: 'Slow lifting of a cup to the mouth, holding briefly, and lowering back down.',
      envProps: ['prop-table'],
      handPropR: 'cup',
      waterOn: false,
      mist: 0.0,
      pose: (t) => {
        const lift = 0.5 - 0.5 * Math.cos(t * 1.5);
        return {
          torso: -2 * lift,
          head: -8 * lift,
          armR: -25 - lift * 42,
          forearmR: -35 - lift * 58,
          armL: 8,
          forearmL: -12
        };
      },
      imu: (t) => {
        const vel = Math.sin(t * 1.5);
        return {
          x: vel * 0.35 + noise(t, 13) * 0.05,
          y: 0.95 - Math.abs(vel) * 0.25,
          z: vel * 0.22
        };
      },
      humidity: () => 45.0,
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        return Math.min(1, 0.05 + Math.exp(-f * 4) * 0.14 + Math.abs(noise(t + f, 14)) * 0.06);
      })
    },
    {
      id: 'clean_floor',
      name: 'Floor cleaning',
      desc: 'Two-handed forward-and-back mopping sweeps across the floor.',
      envProps: ['prop-mop'],
      handPropR: '',
      waterOn: false,
      mist: 0.18,
      pose: (t) => {
        const sweep = Math.sin(t * 3.0);
        return {
          torso: 10 + sweep * 4,
          head: 14,
          armR: -28 + sweep * 22,
          forearmR: -42 + sweep * 14,
          armL: -34 + sweep * 20,
          forearmL: -38 + sweep * 14
        };
      },
      imu: (t) => ({
        x: Math.cos(t * 3.0) * 1.15 + noise(t, 15) * 0.15,
        y: -0.2 + Math.sin(t * 6.0) * 0.5,
        z: Math.sin(t * 3.0) * 0.85
      }),
      humidity: (t) => 46 + 3.2 * (1 - Math.exp(-t * 0.09)),
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const swish = 0.3 + 0.6 * Math.abs(Math.cos(t * 3.0));
        return Math.min(1, 0.08 + swish * Math.exp(-Math.pow((f - 0.3) / 0.25, 2)) * 0.58 + Math.abs(noise(t + f, 16)) * 0.08);
      })
    },
    {
      id: 'make_tea',
      name: 'Making tea',
      desc: 'Low-motion pouring from kettle to mug with rising steam humidity and pouring sound.',
      envProps: ['prop-table', 'prop-kettle'],
      handPropR: 'cup',
      waterOn: false,
      mist: 0.55,
      pose: (t) => {
        const pour = 0.5 + 0.5 * Math.sin(t * 1.4);
        return {
          torso: 6,
          head: 14,
          armR: -38 - pour * 14,
          forearmR: -52 - pour * 18,
          armL: -18,
          forearmL: -36
        };
      },
      imu: (t) => ({
        x: Math.sin(t * 1.4) * 0.32 + noise(t, 17) * 0.06,
        y: 0.85 + Math.cos(t * 1.4) * 0.24,
        z: Math.sin(t * 2.8) * 0.18
      }),
      humidity: (t) => 46 + 14.5 * (1 - Math.exp(-t * 0.14)),
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const pour = 0.45 + 0.45 * Math.sin(t * 1.4);
        const pitchRise = Math.exp(-Math.pow((f - (0.35 + 0.25 * pour)) / 0.18, 2));
        return Math.min(1, 0.08 + pour * pitchRise * 0.68 + Math.abs(noise(t + f, 18)) * 0.12);
      })
    },
    {
      id: 'put_away_dishes',
      name: 'Putting away the dishes',
      desc: 'Reaching upward toward the shelf to stack plates.',
      envProps: ['prop-shelf'],
      handPropR: 'plate',
      waterOn: false,
      mist: 0.0,
      pose: (t) => {
        const reach = 0.5 - 0.5 * Math.cos(t * 2.0);
        return {
          torso: -3 * reach,
          head: -10 * reach,
          armR: -32 - reach * 72,
          forearmR: -48 + reach * 18,
          armL: -20 - reach * 35,
          forearmL: -35
        };
      },
      imu: (t) => ({
        x: Math.sin(t * 2.0) * 0.65,
        y: 0.5 + Math.cos(t * 2.0) * 0.85,
        z: Math.sin(t * 4.0) * 0.4 + noise(t, 19) * 0.1
      }),
      humidity: () => 45.1,
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const clack = Math.pow(Math.max(0, Math.sin(t * 2.0)), 16);
        return Math.min(1, 0.06 + clack * Math.exp(-Math.pow((f - 0.78) / 0.12, 2)) * 0.85 + Math.abs(noise(t + f, 20)) * 0.07);
      })
    },
    {
      id: 'vacuum',
      name: 'Vacuum Cleaning',
      desc: 'Rhythmic forward-back wand strokes paired with continuous broadband motor hum.',
      envProps: ['prop-vacuum'],
      handPropR: '',
      waterOn: false,
      mist: 0.0,
      pose: (t) => {
        const stroke = Math.sin(t * 3.4);
        return {
          torso: 8 + stroke * 4,
          head: 12,
          armR: -25 + stroke * 24,
          forearmR: -35 + stroke * 12,
          armL: 10,
          forearmL: -15
        };
      },
      imu: (t) => ({
        x: Math.cos(t * 3.4) * 1.2 + noise(t, 21) * 0.35,
        y: 0.2 + Math.sin(t * 6.8) * 0.55 + noise(t, 22) * 0.2,
        z: Math.sin(t * 3.4) * 0.75
      }),
      humidity: () => 44.8,
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const motor = 0.75 * Math.exp(-f * 1.6) + 0.35 * Math.exp(-Math.pow((f - 0.22) / 0.08, 2));
        return Math.min(1, 0.25 + motor + Math.abs(noise(t + f, 23)) * 0.15);
      })
    },
    {
      id: 'wash_dishes',
      name: 'Washing dishes',
      desc: 'Circular scrubbing over the sink under running water with strong humidity rise.',
      envProps: ['prop-sink'],
      handPropR: 'sponge',
      waterOn: true,
      mist: 0.75,
      pose: (t) => ({
        torso: 10,
        head: 16,
        armR: -38 + Math.sin(t * 5.2) * 12,
        forearmR: -62 + Math.cos(t * 5.2) * 16,
        armL: -34,
        forearmL: -58
      }),
      imu: (t) => ({
        x: Math.sin(t * 5.2) * 0.95 + noise(t, 24) * 0.18,
        y: 0.15 + Math.cos(t * 5.2) * 0.85,
        z: Math.sin(t * 10.4) * 0.5
      }),
      humidity: (t) => 46 + 18.0 * (1 - Math.exp(-t * 0.16)),
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const water = 0.45 + 0.25 * Math.exp(-Math.pow((f - 0.58) / 0.3, 2));
        return Math.min(1, water + Math.abs(noise(t + f, 25)) * 0.22);
      })
    },
    {
      id: 'wash_hands',
      name: 'Washing hands',
      desc: 'Vigorous hand rubbing under running faucet with steep local humidity peak.',
      envProps: ['prop-sink'],
      handPropR: '',
      waterOn: true,
      mist: 0.85,
      pose: (t) => ({
        torso: 8,
        head: 14,
        armR: -36 + Math.sin(t * 8.0) * 8,
        forearmR: -64 + Math.cos(t * 8.0) * 12,
        armL: -34 - Math.sin(t * 8.0) * 8,
        forearmL: -62 - Math.cos(t * 8.0) * 12
      }),
      imu: (t) => ({
        x: Math.sin(t * 8.0) * 1.05 + noise(t, 26) * 0.2,
        y: 0.35 + Math.cos(t * 8.0) * 0.8,
        z: Math.sin(t * 16.0) * 0.45
      }),
      humidity: (t) => 46 + 21.0 * (1 - Math.exp(-t * 0.2)),
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const faucet = 0.5 + 0.25 * Math.exp(-Math.pow((f - 0.62) / 0.28, 2));
        return Math.min(1, faucet + Math.abs(noise(t + f, 27)) * 0.22);
      })
    },
    {
      id: 'water_plant',
      name: 'Watering plant',
      desc: 'Tilting a watering can gently over the plant with subtle pouring splash and humidity bump.',
      envProps: ['prop-plant'],
      handPropR: 'watering-can',
      waterOn: false,
      mist: 0.35,
      pose: (t) => {
        const tilt = 0.5 + 0.5 * Math.sin(t * 1.6);
        return {
          torso: 8,
          head: 12,
          armR: -42 - tilt * 12,
          forearmR: -45 - tilt * 24,
          armL: 8,
          forearmL: -16
        };
      },
      imu: (t) => ({
        x: Math.sin(t * 1.6) * 0.28 + noise(t, 28) * 0.06,
        y: 0.78 + Math.cos(t * 1.6) * 0.22,
        z: Math.sin(t * 3.2) * 0.16
      }),
      humidity: (t) => 46 + 7.5 * (1 - Math.exp(-t * 0.12)),
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const trickle = 0.3 + 0.4 * Math.sin(t * 1.6);
        return Math.min(1, 0.08 + trickle * Math.exp(-Math.pow((f - 0.52) / 0.24, 2)) * 0.52 + Math.abs(noise(t + f, 29)) * 0.12);
      })
    },
    {
      id: 'clean_window',
      name: 'Window cleaning',
      desc: 'High vertical and diagonal wiping strokes across the window pane.',
      envProps: ['prop-window'],
      handPropR: 'sponge',
      waterOn: false,
      mist: 0.1,
      pose: (t) => ({
        torso: -2,
        head: -4,
        armR: -88 + Math.sin(t * 3.6) * 28,
        forearmR: -38 + Math.cos(t * 3.6) * 24,
        armL: 10,
        forearmL: -16
      }),
      imu: (t) => ({
        x: Math.cos(t * 3.6) * 1.15,
        y: Math.sin(t * 3.6) * 1.35 + noise(t, 30) * 0.15,
        z: Math.sin(t * 7.2) * 0.55
      }),
      humidity: () => 45.4,
      spectrum: (t, bins) => Array.from({ length: bins }, (_, i) => {
        const f = i / bins;
        const squeak = Math.pow(Math.abs(Math.sin(t * 3.6)), 6) * Math.exp(-Math.pow((f - 0.76) / 0.12, 2));
        return Math.min(1, 0.07 + squeak * 0.65 + Math.abs(noise(t + f, 31)) * 0.08);
      })
    }
  ];

  // State
  let activeActivity = ACTIVITIES[0];
  let isPlaying = true;
  let simTime = 0;
  let lastTimestamp = null;

  const IMU_BUFFER_LEN = 180;
  const HUM_BUFFER_LEN = 120;
  const SPEC_BINS = 28;
  let imuBuffer = [];
  let humBuffer = [];
  let specImageData = null;

  // DOM Elements
  const selectorEl = document.getElementById('activity-selector');
  const titleEl = document.getElementById('active-activity-title');
  const descEl = document.getElementById('active-activity-desc');
  const playBtn = document.getElementById('play-pause-btn');
  const humReadoutEl = document.getElementById('humidity-readout');

  const torsoEl = document.getElementById('fig-torso');
  const headEl = document.getElementById('fig-head');
  const armLEl = document.getElementById('arm-left');
  const forearmLEl = document.getElementById('forearm-left');
  const armREl = document.getElementById('arm-right');
  const forearmREl = document.getElementById('forearm-right');
  const handPropREl = document.getElementById('hand-prop-right');
  const waterStreamEl = document.getElementById('prop-water-stream');
  const mistEl = document.getElementById('humidity-mist');
  const vacWandEl = document.getElementById('prop-vac-wand');

  const imuCanvas = document.getElementById('imu-canvas');
  const humCanvas = document.getElementById('humidity-canvas');
  const audioCanvas = document.getElementById('audio-canvas');

  const imuCtx = imuCanvas ? imuCanvas.getContext('2d') : null;
  const humCtx = humCanvas ? humCanvas.getContext('2d') : null;
  const audioCtx = audioCanvas ? audioCanvas.getContext('2d') : null;

  function resetBuffers() {
    imuBuffer = Array.from({ length: IMU_BUFFER_LEN }, () => ({ x: 0, y: 0, z: 0 }));
    humBuffer = Array.from({ length: HUM_BUFFER_LEN }, () => 45.0);
    if (audioCtx && audioCanvas) {
      audioCtx.fillStyle = '#091524';
      audioCtx.fillRect(0, 0, audioCanvas.width, audioCanvas.height);
      specImageData = null;
    }
  }

  function setActivity(activity) {
    activeActivity = activity;
    simTime = 0;

    if (titleEl) titleEl.textContent = activity.name;
    if (descEl) descEl.textContent = activity.desc;

    // Update selector pills
    if (selectorEl) {
      Array.from(selectorEl.children).forEach((btn) => {
        const isSel = btn.dataset.id === activity.id;
        btn.classList.toggle('is-active', isSel);
        btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
      });
    }

    // Update visible environment props
    const allProps = document.querySelectorAll('#prop-layer > div');
    allProps.forEach((el) => {
      el.style.display = activity.envProps.includes(el.id) ? 'block' : 'none';
    });

    if (handPropREl) {
      handPropREl.className = 'hand-prop' + (activity.handPropR ? ' ' + activity.handPropR : '');
    }
    if (waterStreamEl) {
      waterStreamEl.classList.toggle('is-on', Boolean(activity.waterOn));
    }
    if (mistEl) {
      mistEl.style.opacity = String(activity.mist || 0);
    }

    resetBuffers();
  }

  function buildSelector() {
    if (!selectorEl) return;
    selectorEl.innerHTML = '';
    ACTIVITIES.forEach((act) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'activity-pill';
      btn.dataset.id = act.id;
      btn.textContent = act.name;
      btn.setAttribute('role', 'tab');
      btn.addEventListener('click', () => setActivity(act));
      selectorEl.appendChild(btn);
    });
  }

  function updateFigurePose(t) {
    const p = activeActivity.pose(t);
    if (torsoEl) torsoEl.style.transform = `rotate(${p.torso}deg)`;
    if (headEl) headEl.style.transform = `rotate(${p.head}deg)`;
    if (armLEl) armLEl.style.transform = `rotate(${p.armL}deg)`;
    if (forearmLEl) forearmLEl.style.transform = `rotate(${p.forearmL}deg)`;
    if (armREl) armREl.style.transform = `rotate(${p.armR}deg)`;
    if (forearmREl) forearmREl.style.transform = `rotate(${p.forearmR}deg)`;
    if (vacWandEl && activeActivity.id === 'vacuum') {
      vacWandEl.style.transform = `rotate(${24 + Math.sin(t * 3.4) * 14}deg)`;
    }
  }

  function getThemeColors() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      bg: dark ? '#0d1f33' : '#f8fafc',
      grid: dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.15)',
      text: dark ? '#94a3b8' : '#64748b'
    };
  }

  function drawImuCanvas() {
    if (!imuCtx || !imuCanvas) return;
    const w = imuCanvas.width;
    const h = imuCanvas.height;
    const colors = getThemeColors();

    imuCtx.fillStyle = colors.bg;
    imuCtx.fillRect(0, 0, w, h);

    // Grid lines
    imuCtx.strokeStyle = colors.grid;
    imuCtx.lineWidth = 1;
    [0.25, 0.5, 0.75].forEach((frac) => {
      const y = Math.round(h * frac) + 0.5;
      imuCtx.beginPath();
      imuCtx.moveTo(0, y);
      imuCtx.lineTo(w, y);
      imuCtx.stroke();
    });

    const channels = [
      { key: 'x', color: '#3b82f6' },
      { key: 'y', color: '#10b981' },
      { key: 'z', color: '#f59e0b' }
    ];

    channels.forEach((ch) => {
      imuCtx.strokeStyle = ch.color;
      imuCtx.lineWidth = 2;
      imuCtx.beginPath();
      for (let i = 0; i < imuBuffer.length; i++) {
        const x = (i / (imuBuffer.length - 1)) * w;
        const val = Math.max(-2.5, Math.min(2.5, imuBuffer[i][ch.key]));
        const y = h * 0.5 - (val / 2.5) * (h * 0.42);
        if (i === 0) imuCtx.moveTo(x, y);
        else imuCtx.lineTo(x, y);
      }
      imuCtx.stroke();
    });
  }

  function drawHumidityCanvas() {
    if (!humCtx || !humCanvas) return;
    const w = humCanvas.width;
    const h = humCanvas.height;
    const colors = getThemeColors();

    humCtx.fillStyle = colors.bg;
    humCtx.fillRect(0, 0, w, h);

    humCtx.strokeStyle = colors.grid;
    humCtx.lineWidth = 1;
    [0.25, 0.5, 0.75].forEach((frac) => {
      const y = Math.round(h * frac) + 0.5;
      humCtx.beginPath();
      humCtx.moveTo(0, y);
      humCtx.lineTo(w, y);
      humCtx.stroke();
    });

    const minH = 40;
    const maxH = 72;

    // Area fill
    humCtx.beginPath();
    for (let i = 0; i < humBuffer.length; i++) {
      const x = (i / (humBuffer.length - 1)) * w;
      const norm = Math.max(0, Math.min(1, (humBuffer[i] - minH) / (maxH - minH)));
      const y = h - 8 - norm * (h - 18);
      if (i === 0) humCtx.moveTo(x, y);
      else humCtx.lineTo(x, y);
    }
    humCtx.lineTo(w, h);
    humCtx.lineTo(0, h);
    humCtx.closePath();
    humCtx.fillStyle = 'rgba(14, 165, 233, 0.16)';
    humCtx.fill();

    // Line stroke
    humCtx.strokeStyle = '#0ea5e9';
    humCtx.lineWidth = 2.4;
    humCtx.beginPath();
    for (let i = 0; i < humBuffer.length; i++) {
      const x = (i / (humBuffer.length - 1)) * w;
      const norm = Math.max(0, Math.min(1, (humBuffer[i] - minH) / (maxH - minH)));
      const y = h - 8 - norm * (h - 18);
      if (i === 0) humCtx.moveTo(x, y);
      else humCtx.lineTo(x, y);
    }
    humCtx.stroke();

    // Scale labels
    humCtx.fillStyle = colors.text;
    humCtx.font = '11px Inter, sans-serif';
    humCtx.fillText('70%', 6, 14);
    humCtx.fillText('40%', 6, h - 6);
  }

  function drawSpectrogramColumn(bins) {
    if (!audioCtx || !audioCanvas) return;
    const w = audioCanvas.width;
    const h = audioCanvas.height;
    const colW = 4;

    if (specImageData) {
      audioCtx.putImageData(specImageData, -colW, 0);
    } else {
      audioCtx.fillStyle = '#091524';
      audioCtx.fillRect(0, 0, w, h);
    }

    const binH = h / bins.length;
    for (let b = 0; b < bins.length; b++) {
      audioCtx.fillStyle = specColor(bins[b]);
      const y = h - (b + 1) * binH;
      audioCtx.fillRect(w - colW, y, colW, Math.ceil(binH));
    }

    specImageData = audioCtx.getImageData(0, 0, w, h);
  }

  function tick(timestamp) {
    if (lastTimestamp === null) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    if (isPlaying) {
      simTime += dt;
      updateFigurePose(simTime);

      imuBuffer.push(activeActivity.imu(simTime));
      if (imuBuffer.length > IMU_BUFFER_LEN) imuBuffer.shift();

      const curHum = activeActivity.humidity(simTime);
      humBuffer.push(curHum);
      if (humBuffer.length > HUM_BUFFER_LEN) humBuffer.shift();
      if (humReadoutEl) humReadoutEl.textContent = `${curHum.toFixed(1)} %`;

      drawImuCanvas();
      drawHumidityCanvas();
      drawSpectrogramColumn(activeActivity.spectrum(simTime, SPEC_BINS));
    }

    requestAnimationFrame(tick);
  }

  function init() {
    initTheme();
    buildSelector();
    setActivity(ACTIVITIES[0]);

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        isPlaying = !isPlaying;
        playBtn.textContent = isPlaying ? 'Pause' : 'Play';
      });
    }

    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
