import { Howl, Howler } from 'howler';

const STORAGE_KEY = 'chest_rush_sound_settings';

const DEFAULT_SETTINGS = {
  masterVolume: 0.8,
  musicVolume: 0.4,
  sfxVolume: 0.85,
  muted: false,
};

const SFX_FILES = {
  dice: '/audio/dice.wav',
  move: '/audio/move.wav',
  medicine: '/audio/medicine.wav',
  cannon: '/audio/cannon.wav',
  gun: '/audio/gun.wav',
  barrel: '/audio/barrel.wav',
  eliminate: '/audio/eliminate.wav',
  respawn: '/audio/respawn.wav',
  chest: '/audio/chest.wav',
  victory: '/audio/victory.wav',
};

class SoundManager {
  constructor() {
    this.settings = this.loadSettings();
    this.sfx = {};
    this.bgm = null;
    this.initialized = false;
    this.bgmPlaying = false;
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return { ...DEFAULT_SETTINGS };
  }

  saveSettings(next) {
    this.settings = { ...this.settings, ...next };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
    this.applyVolumes();
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;

    for (const [key, src] of Object.entries(SFX_FILES)) {
      this.sfx[key] = new Howl({
        src: [src],
        volume: this.getEffectiveSfxVolume(),
        preload: true,
      });
    }

    this.bgm = new Howl({
      src: ['/audio/bgm.wav'],
      loop: true,
      volume: this.getEffectiveMusicVolume(),
      preload: true,
    });

    Howler.mute(this.settings.muted);
  }

  getEffectiveSfxVolume() {
    return this.settings.masterVolume * this.settings.sfxVolume;
  }

  getEffectiveMusicVolume() {
    return this.settings.masterVolume * this.settings.musicVolume;
  }

  applyVolumes() {
    Howler.mute(this.settings.muted);
    const sfxVol = this.getEffectiveSfxVolume();
    for (const howl of Object.values(this.sfx)) {
      howl.volume(sfxVol);
    }
    if (this.bgm) {
      this.bgm.volume(this.getEffectiveMusicVolume());
    }
  }

  play(key) {
    this.init();
    const howl = this.sfx[key];
    if (howl && !this.settings.muted) {
      howl.volume(this.getEffectiveSfxVolume());
      howl.play();
    }
  }

  startBgm() {
    this.init();
    if (this.bgm && !this.bgmPlaying) {
      this.bgm.volume(this.getEffectiveMusicVolume());
      this.bgm.play();
      this.bgmPlaying = true;
    }
  }

  stopBgm() {
    if (this.bgm && this.bgmPlaying) {
      this.bgm.stop();
      this.bgmPlaying = false;
    }
  }
}

export const soundManager = new SoundManager();
