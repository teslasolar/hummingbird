/**
 * RecordingTimeline — Visual timeline of detections with annotations
 */
class RecordingTimeline {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.width = this.canvas.width;
    this.height = this.canvas.height;

    this.detections = [];
    this.startTime = Date.now();
    this.windowDuration = 60000; // 60 seconds visible

    // Colors per category
    this.categoryColors = {
      territory: '#e85050',
      courtship: '#a060e0',
      alarm: '#f0c040',
      feeding: '#39e891',
      chick_begging: '#ff8040',
      chase: '#e85050',
      contact: '#4080e8',
      unknown: '#7a8a9e'
    };
  }

  addDetection(result) {
    this.detections.push({
      time: Date.now(),
      category: result.category,
      confidence: result.confidence,
      frequency: result.frequency || 0,
      species: result.species || null
    });

    // Keep last 500 detections
    if (this.detections.length > 500) {
      this.detections.shift();
    }
  }

  draw() {
    const ctx = this.ctx;
    const now = Date.now();

    ctx.fillStyle = '#111820';
    ctx.fillRect(0, 0, this.width, this.height);

    // Time axis
    ctx.strokeStyle = '#1e2a38';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, this.height - 20);
    ctx.lineTo(this.width, this.height - 20);
    ctx.stroke();

    // Time labels
    ctx.fillStyle = '#7a8a9e';
    ctx.font = '10px monospace';
    for (let s = 0; s <= 60; s += 10) {
      const x = (s / 60) * this.width;
      ctx.fillText(`-${60 - s}s`, x, this.height - 5);
      ctx.beginPath();
      ctx.moveTo(x, this.height - 20);
      ctx.lineTo(x, this.height - 15);
      ctx.stroke();
    }

    // Draw detections as vertical bars
    const windowStart = now - this.windowDuration;

    for (const det of this.detections) {
      if (det.time < windowStart) continue;

      const x = ((det.time - windowStart) / this.windowDuration) * this.width;
      const barHeight = (this.height - 25) * det.confidence;
      const color = this.categoryColors[det.category] || this.categoryColors.unknown;

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.6 + det.confidence * 0.4;
      ctx.fillRect(x - 1, this.height - 20 - barHeight, 3, barHeight);
      ctx.globalAlpha = 1;
    }

    // Legend
    ctx.font = '9px sans-serif';
    let legendX = 5;
    for (const [cat, color] of Object.entries(this.categoryColors)) {
      if (cat === 'unknown') continue;
      ctx.fillStyle = color;
      ctx.fillRect(legendX, 5, 8, 8);
      ctx.fillStyle = '#7a8a9e';
      ctx.fillText(cat, legendX + 12, 13);
      legendX += ctx.measureText(cat).width + 22;
    }
  }

  clear() {
    this.detections = [];
    this.startTime = Date.now();
    this.ctx.fillStyle = '#111820';
    this.ctx.fillRect(0, 0, this.width, this.height);
  }
}
