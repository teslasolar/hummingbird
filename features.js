/**
 * FeatureExtractor — Syllable extraction and frequency pattern analysis
 * Extracts feature vectors from audio data for classification
 */
class FeatureExtractor {
  constructor() {
    // Hummingbird vocalization parameters
    this.minFreq = 2000;     // Hz — lower bound of hummingbird range
    this.maxFreq = 16000;    // Hz — upper bound (most species)
    this.energyThreshold = 15; // Minimum energy to consider as vocalization

    // Syllable detection parameters
    this.minSyllableDuration = 30;   // ms
    this.maxSyllableDuration = 200;  // ms
    this.syllableGap = 50;           // ms between syllables

    // State for temporal analysis
    this.history = [];
    this.maxHistory = 60;  // ~1 second at 60fps
    this.syllableBuffer = [];
    this.lastDetectionTime = 0;
  }

  /**
   * Extract feature vector from current audio frame
   * @param {Uint8Array} freqData - Frequency domain data
   * @param {Uint8Array} timeData - Time domain data
   * @param {number} sampleRate - Audio sample rate
   * @returns {object|null} Feature vector or null if below threshold
   */
  extract(freqData, timeData, sampleRate) {
    if (!freqData || !timeData) return null;

    const fftSize = freqData.length * 2;
    const binWidth = sampleRate / fftSize;

    // Calculate energy in hummingbird band
    const minBin = Math.floor(this.minFreq / binWidth);
    const maxBin = Math.min(Math.ceil(this.maxFreq / binWidth), freqData.length - 1);

    let energy = 0;
    let peakFreq = 0;
    let peakAmplitude = 0;
    const spectrum = [];

    for (let i = minBin; i <= maxBin; i++) {
      const amplitude = freqData[i];
      energy += amplitude;
      spectrum.push(amplitude);

      if (amplitude > peakAmplitude) {
        peakAmplitude = amplitude;
        peakFreq = i * binWidth;
      }
    }

    energy /= (maxBin - minBin + 1);

    // Store in history for temporal analysis
    this.history.push({
      energy,
      peakFreq,
      peakAmplitude,
      spectrum: spectrum.slice(),
      timestamp: performance.now()
    });

    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }

    // Below energy threshold — no vocalization detected
    if (energy < this.energyThreshold) return null;

    // Extract features
    const fundamentalFreq = this.findFundamental(freqData, binWidth, minBin, maxBin);
    const harmonics = this.findHarmonics(freqData, fundamentalFreq, binWidth);
    const contour = this.extractContour();
    const pattern = this.detectPattern();
    const syllableCount = this.countSyllables();
    const energyProfile = this.history.slice(-10).map(h => h.energy);

    return {
      fundamental_freq: fundamentalFreq,
      peak_freq: peakFreq,
      duration_ms: this.estimateDuration(),
      freq_contour: contour,
      harmonics: harmonics,
      syllable_count: syllableCount,
      pattern: pattern,
      energy_profile: energyProfile,
      energy: energy,
      peak_amplitude: peakAmplitude,
      spectral_centroid: this.spectralCentroid(freqData, binWidth, minBin, maxBin),
      spectral_bandwidth: this.spectralBandwidth(freqData, binWidth, minBin, maxBin),
      timestamp: new Date().toISOString()
    };
  }

  /** Find fundamental frequency using peak detection */
  findFundamental(freqData, binWidth, minBin, maxBin) {
    let maxVal = 0;
    let maxBinIdx = minBin;

    for (let i = minBin; i <= maxBin; i++) {
      if (freqData[i] > maxVal) {
        maxVal = freqData[i];
        maxBinIdx = i;
      }
    }

    // Parabolic interpolation for better precision
    if (maxBinIdx > 0 && maxBinIdx < freqData.length - 1) {
      const alpha = freqData[maxBinIdx - 1];
      const beta = freqData[maxBinIdx];
      const gamma = freqData[maxBinIdx + 1];
      const p = 0.5 * (alpha - gamma) / (alpha - 2 * beta + gamma);
      return (maxBinIdx + p) * binWidth;
    }

    return maxBinIdx * binWidth;
  }

  /** Find harmonic frequencies */
  findHarmonics(freqData, fundamental, binWidth) {
    const harmonics = [];
    if (fundamental <= 0) return harmonics;

    for (let h = 2; h <= 5; h++) {
      const harmonicFreq = fundamental * h;
      const bin = Math.round(harmonicFreq / binWidth);

      if (bin < freqData.length && freqData[bin] > 20) {
        harmonics.push(harmonicFreq);
      }
    }

    return harmonics;
  }

  /** Extract frequency contour from recent history */
  extractContour() {
    return this.history.slice(-10).map(h => h.peakFreq);
  }

  /** Detect vocalization pattern */
  detectPattern() {
    if (this.history.length < 5) return 'unknown';

    const recent = this.history.slice(-20);
    const energies = recent.map(h => h.energy);
    const peaks = [];

    // Find energy peaks (syllable onsets)
    for (let i = 1; i < energies.length - 1; i++) {
      if (energies[i] > energies[i - 1] && energies[i] > energies[i + 1] &&
          energies[i] > this.energyThreshold) {
        peaks.push(i);
      }
    }

    if (peaks.length === 0) return 'unknown';

    // Check for triplet pattern (characteristic of many hummingbird species)
    if (peaks.length >= 3) {
      const intervals = [];
      for (let i = 1; i < peaks.length; i++) {
        intervals.push(peaks[i] - peaks[i - 1]);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const variance = intervals.reduce((a, b) => a + (b - avgInterval) ** 2, 0) / intervals.length;

      if (variance < 2 && peaks.length % 3 === 0) return 'triplet';
      if (variance < 2) return 'trill';
    }

    // Check frequency modulation
    const freqs = recent.map(h => h.peakFreq);
    const freqRange = Math.max(...freqs) - Math.min(...freqs);

    if (freqRange > 3000) return 'chirp';
    if (freqRange < 500 && peaks.length >= 3) return 'buzz';

    return 'chirp';
  }

  /** Count syllables in recent history */
  countSyllables() {
    const energies = this.history.map(h => h.energy);
    let count = 0;
    let inSyllable = false;

    for (const e of energies) {
      if (e > this.energyThreshold && !inSyllable) {
        count++;
        inSyllable = true;
      } else if (e < this.energyThreshold * 0.7) {
        inSyllable = false;
      }
    }

    return count;
  }

  /** Estimate duration of current vocalization in ms */
  estimateDuration() {
    const recent = this.history.slice().reverse();
    let duration = 0;

    for (const frame of recent) {
      if (frame.energy < this.energyThreshold * 0.5) break;
      duration++;
    }

    // Approximate ms per frame at 60fps
    return duration * (1000 / 60);
  }

  /** Spectral centroid — "center of mass" of the spectrum */
  spectralCentroid(freqData, binWidth, minBin, maxBin) {
    let weightedSum = 0;
    let totalWeight = 0;

    for (let i = minBin; i <= maxBin; i++) {
      weightedSum += i * binWidth * freqData[i];
      totalWeight += freqData[i];
    }

    return totalWeight > 0 ? weightedSum / totalWeight : 0;
  }

  /** Spectral bandwidth — spread around centroid */
  spectralBandwidth(freqData, binWidth, minBin, maxBin) {
    const centroid = this.spectralCentroid(freqData, binWidth, minBin, maxBin);
    let weightedSum = 0;
    let totalWeight = 0;

    for (let i = minBin; i <= maxBin; i++) {
      const freq = i * binWidth;
      weightedSum += freqData[i] * (freq - centroid) ** 2;
      totalWeight += freqData[i];
    }

    return totalWeight > 0 ? Math.sqrt(weightedSum / totalWeight) : 0;
  }
}
