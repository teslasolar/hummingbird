/**
 * SpectrogramViz — Real-time scrolling spectrogram (Canvas 2D)
 * Displays 0-22kHz with hummingbird frequency bands highlighted
 */
class SpectrogramViz {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.width = this.canvas.width;
    this.height = this.canvas.height;

    // Scrolling column position
    this.x = 0;

    // Color scheme matching hummingbird frequency bands
    this.colors = {
      low: [64, 128, 232],      // blue — below hummingbird range (0-2kHz)
      normal: [57, 232, 145],   // green — normal bird range (2-8kHz)
      hf: [240, 192, 64],       // gold — hummingbird HF range (8-16kHz)
      ultra: [232, 80, 80]      // red — ultrasonic edge (16-22kHz)
    };

    // Band boundaries in kHz
    this.bands = [
      { max: 2000, color: this.colors.low, label: 'Sub-bird' },
      { max: 8000, color: this.colors.normal, label: 'Normal bird' },
      { max: 16000, color: this.colors.hf, label: 'Hummingbird HF' },
      { max: 22050, color: this.colors.ultra, label: 'Ultrasonic' }
    ];

    // Draw initial background and band labels
    this.ctx.fillStyle = '#111820';
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.drawBandOverlay();
  }

  /**
   * Draw one column of the spectrogram
   * @param {Uint8Array} freqData - Frequency bin amplitudes
   * @param {number} sampleRate - Audio sample rate in Hz
   */
  draw(freqData, sampleRate) {
    if (!freqData) return;

    const nyquist = sampleRate / 2;
    const binCount = freqData.length;

    // Draw one vertical column at current x position
    for (let y = 0; y < this.height; y++) {
      // Map y position to frequency (bottom = 0Hz, top = Nyquist)
      const freq = ((this.height - y) / this.height) * nyquist;
      const bin = Math.floor((freq / nyquist) * binCount);
      const amplitude = bin < binCount ? freqData[bin] : 0;

      // Get color for this frequency band
      const color = this.getColor(freq, amplitude);
      this.ctx.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
      this.ctx.fillRect(this.x, y, 1, 1);
    }

    // Draw cursor line
    this.ctx.fillStyle = 'rgba(57, 232, 145, 0.5)';
    this.ctx.fillRect(this.x + 1, 0, 1, this.height);

    // Advance and wrap
    this.x = (this.x + 1) % this.width;

    // Clear ahead
    this.ctx.fillStyle = '#111820';
    this.ctx.fillRect(this.x + 2, 0, 3, this.height);
  }

  /** Get color based on frequency band and amplitude */
  getColor(freq, amplitude) {
    if (amplitude < 5) return [10, 14, 20]; // near-black for silence

    let bandColor = this.colors.low;
    for (const band of this.bands) {
      if (freq <= band.max) {
        bandColor = band.color;
        break;
      }
    }

    // Scale brightness by amplitude (0-255)
    const scale = amplitude / 255;
    return [
      Math.floor(bandColor[0] * scale),
      Math.floor(bandColor[1] * scale),
      Math.floor(bandColor[2] * scale)
    ];
  }

  /** Draw subtle band overlay lines */
  drawBandOverlay() {
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([4, 8]);

    // Draw horizontal lines at band boundaries
    const nyquist = 22050;
    for (const band of this.bands) {
      const y = this.height - (band.max / nyquist) * this.height;
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
    }

    this.ctx.setLineDash([]);
  }
}
