/**
 * HummingbirdPlayback — Generate and play hummingbird-range tones
 * Can output via browser audio (for testing) or BLE to feeder speaker
 *
 * SAFETY RULES:
 *   1. Never emit predator alarm calls
 *   2. Never emit courtship calls
 *   3. Only emit contact calls and feeding calls
 *   4. Volume capped at natural hummingbird dB level
 *   5. User must confirm before any playback
 *   6. Auto-silence if alarm behavior detected
 *   7. No playback during nesting season without expert review
 */
class HummingbirdPlayback {
  constructor() {
    this.audioContext = null;

    // Safety: allowed call types for playback
    this.allowedTypes = ['contact', 'feeding'];
    this.blockedTypes = ['alarm', 'courtship', 'territory', 'chase', 'chick_begging'];

    // Volume cap (relative to natural hummingbird vocalization ~60dB SPL)
    this.maxGain = 0.15;

    // Playback templates
    this.templates = {
      contact: {
        frequency: 4000,
        duration: 30,
        type: 'sine',
        envelope: { attack: 5, decay: 25 },
        description: 'Soft contact chip — "I\'m here"'
      },
      feeding: {
        frequency: 3500,
        duration: 40,
        type: 'sine',
        envelope: { attack: 5, decay: 35 },
        description: 'Feeding area signal — "Food source safe"'
      }
    };
  }

  /**
   * Play a test tone through browser speakers
   * For testing/calibration only
   */
  async testTone(bleFeeder) {
    if (bleFeeder && bleFeeder.isConnected()) {
      // Send to hardware feeder
      await bleFeeder.sendPlayback(4000, 50, 64);
      return;
    }

    // Browser playback
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = 'sine';
    osc.frequency.value = 4000;
    gain.gain.value = this.maxGain;

    osc.connect(gain);
    gain.connect(this.audioContext.destination);

    // Short chirp with envelope
    const now = this.audioContext.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.maxGain, now + 0.005);
    gain.gain.linearRampToValueAtTime(0, now + 0.05);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  /**
   * Play a vocalization template
   * @param {string} type - 'contact' or 'feeding'
   * @param {BLEFeeder} bleFeeder - Optional BLE feeder connection
   * @returns {boolean} Whether playback was allowed
   */
  async play(type, bleFeeder) {
    // Safety gate
    if (this.blockedTypes.includes(type)) {
      console.warn(`[Playback] BLOCKED: ${type} calls are not allowed for safety`);
      return false;
    }

    if (!this.allowedTypes.includes(type)) {
      console.warn(`[Playback] Unknown type: ${type}`);
      return false;
    }

    const template = this.templates[type];
    if (!template) return false;

    if (bleFeeder && bleFeeder.isConnected()) {
      await bleFeeder.sendPlayback(
        template.frequency,
        template.duration,
        Math.round(this.maxGain * 255)
      );
    } else {
      await this.playBrowser(template);
    }

    return true;
  }

  /** Play template through browser audio */
  async playBrowser(template) {
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = template.type;
    osc.frequency.value = template.frequency;

    osc.connect(gain);
    gain.connect(this.audioContext.destination);

    const now = this.audioContext.currentTime;
    const attackSec = template.envelope.attack / 1000;
    const decaySec = template.envelope.decay / 1000;
    const totalSec = template.duration / 1000;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.maxGain, now + attackSec);
    gain.gain.linearRampToValueAtTime(0, now + totalSec);

    osc.start(now);
    osc.stop(now + totalSec + 0.01);
  }

  /**
   * Generate a frequency sweep (for speaker calibration)
   * @param {number} startFreq - Start frequency in Hz
   * @param {number} endFreq - End frequency in Hz
   * @param {number} durationMs - Duration in ms
   */
  async sweep(startFreq, endFreq, durationMs) {
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = 'sine';
    gain.gain.value = this.maxGain * 0.5; // Lower volume for sweeps

    osc.connect(gain);
    gain.connect(this.audioContext.destination);

    const now = this.audioContext.currentTime;
    const durationSec = durationMs / 1000;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);

    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }
}
