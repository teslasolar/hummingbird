/**
 * AudioCapture — Web Audio API microphone capture with FFT analysis
 * Captures at native sample rate (typically 44.1kHz or 48kHz)
 * Provides frequency data up to Nyquist (~22kHz)
 */
class AudioCapture {
  constructor(fftSize = 4096) {
    this.fftSize = fftSize;
    this.audioContext = null;
    this.analyser = null;
    this.source = null;
    this.stream = null;
    this.sampleRate = 0;
    this.frequencyData = null;
    this.timeDomainData = null;

    // Band-pass filter for hummingbird range (2-16kHz)
    this.bandpassFilter = null;
    this.filteredAnalyser = null;
    this.filteredFrequencyData = null;
  }

  async start() {
    // Request mic with high sample rate preference
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        sampleRate: { ideal: 44100 }
      }
    });

    this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
      sampleRate: 44100
    });

    this.sampleRate = this.audioContext.sampleRate;

    // Source from mic
    this.source = this.audioContext.createMediaStreamSource(this.stream);

    // Main analyser (full spectrum)
    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = this.fftSize;
    this.analyser.smoothingTimeConstant = 0.3;
    this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);
    this.timeDomainData = new Uint8Array(this.analyser.fftSize);

    // Band-pass filter for hummingbird range
    const lowpass = this.audioContext.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 16000;
    lowpass.Q.value = 0.7;

    const highpass = this.audioContext.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 2000;
    highpass.Q.value = 0.7;

    // Filtered analyser (hummingbird band only)
    this.filteredAnalyser = this.audioContext.createAnalyser();
    this.filteredAnalyser.fftSize = this.fftSize;
    this.filteredAnalyser.smoothingTimeConstant = 0.3;
    this.filteredFrequencyData = new Uint8Array(this.filteredAnalyser.frequencyBinCount);

    // Connect: source -> full analyser
    this.source.connect(this.analyser);

    // Connect: source -> highpass -> lowpass -> filtered analyser
    this.source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(this.filteredAnalyser);

    document.getElementById('fft-size').textContent = this.fftSize;
  }

  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
    }
    if (this.audioContext) {
      this.audioContext.close();
    }
    this.audioContext = null;
    this.analyser = null;
    this.source = null;
    this.stream = null;
  }

  /** Full spectrum frequency data (0 to Nyquist) */
  getFrequencyData() {
    if (!this.analyser) return null;
    this.analyser.getByteFrequencyData(this.frequencyData);
    return this.frequencyData;
  }

  /** Time domain waveform data */
  getTimeDomainData() {
    if (!this.analyser) return null;
    this.analyser.getByteTimeDomainData(this.timeDomainData);
    return this.timeDomainData;
  }

  /** Band-passed frequency data (hummingbird range: 2-16kHz) */
  getFilteredFrequencyData() {
    if (!this.filteredAnalyser) return null;
    this.filteredAnalyser.getByteFrequencyData(this.filteredFrequencyData);
    return this.filteredFrequencyData;
  }

  /** Convert bin index to frequency in Hz */
  binToFreq(bin) {
    return bin * this.sampleRate / this.fftSize;
  }

  /** Convert frequency in Hz to bin index */
  freqToBin(freq) {
    return Math.round(freq * this.fftSize / this.sampleRate);
  }

  /** Get frequency resolution (Hz per bin) */
  get frequencyResolution() {
    return this.sampleRate / this.fftSize;
  }

  /** Get Nyquist frequency */
  get nyquist() {
    return this.sampleRate / 2;
  }
}
