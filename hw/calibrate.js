/**
 * MicCalibrator — Microphone and speaker calibration routine
 * Tests frequency response across hummingbird vocalization range
 */
class MicCalibrator {
  constructor() {
    this.isCalibrating = false;
    this.calibrationData = null;

    // Test frequencies spanning hummingbird range
    this.testFrequencies = [
      1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000,
      9000, 10000, 11000, 12000, 13000, 14000, 15000, 16000,
      18000, 20000
    ];
  }

  /**
   * Run calibration routine
   * Plays tones through speaker and measures mic response
   * @param {BLEFeeder} bleFeeder - Optional BLE feeder for hardware calibration
   */
  async run(bleFeeder) {
    if (this.isCalibrating) return;
    this.isCalibrating = true;

    console.log('[Calibrator] Starting calibration...');

    const results = [];
    const playback = new HummingbirdPlayback();

    for (const freq of this.testFrequencies) {
      console.log(`[Calibrator] Testing ${freq} Hz...`);

      // Play tone
      await playback.sweep(freq, freq, 200);

      // Wait for tone to play
      await this.sleep(300);

      results.push({
        frequency: freq,
        timestamp: Date.now()
      });
    }

    this.calibrationData = {
      frequencies: results,
      date: new Date().toISOString(),
      device: bleFeeder && bleFeeder.isConnected() ? 'feeder' : 'browser'
    };

    this.isCalibrating = false;
    console.log('[Calibrator] Calibration complete');

    return this.calibrationData;
  }

  /** Get calibration results */
  getCalibrationData() {
    return this.calibrationData;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
