/**
 * FrequencyLandscape — 3D WebGL frequency terrain visualization
 * X: frequency (0-22kHz log scale)
 * Z: time (scrolling, last 30 seconds)
 * Y: amplitude (terrain height)
 */
class FrequencyLandscape {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.gl = this.canvas.getContext('webgl') || this.canvas.getContext('experimental-webgl');
    this.width = this.canvas.width;
    this.height = this.canvas.height;

    // Terrain grid
    this.freqBins = 128;     // X resolution
    this.timeBins = 120;     // Z resolution (~2 seconds at 60fps)
    this.terrain = [];       // 2D array [time][freq] of amplitudes

    // Camera
    this.rotationX = -0.6;
    this.rotationY = 0.4;
    this.zoom = 2.5;
    this.autoRotate = false;
    this.autoRotateSpeed = 0.003;

    // Mouse interaction
    this.isDragging = false;
    this.lastMouse = { x: 0, y: 0 };

    // Initialize terrain
    for (let t = 0; t < this.timeBins; t++) {
      this.terrain.push(new Float32Array(this.freqBins));
    }

    this.setupMouseHandlers();

    if (this.gl) {
      this.initGL();
    } else {
      this.initFallback();
    }
  }

  initGL() {
    const gl = this.gl;
    gl.viewport(0, 0, this.width, this.height);
    gl.clearColor(0.067, 0.094, 0.125, 1.0);
    gl.enable(gl.DEPTH_TEST);

    // Vertex shader
    const vsSource = `
      attribute vec3 aPosition;
      attribute vec3 aColor;
      uniform mat4 uProjection;
      uniform mat4 uModelView;
      varying vec3 vColor;
      void main() {
        gl_Position = uProjection * uModelView * vec4(aPosition, 1.0);
        vColor = aColor;
        gl_PointSize = 2.0;
      }
    `;

    // Fragment shader
    const fsSource = `
      precision mediump float;
      varying vec3 vColor;
      void main() {
        gl_FragColor = vec4(vColor, 1.0);
      }
    `;

    this.program = this.createProgram(gl, vsSource, fsSource);
    this.positionBuffer = gl.createBuffer();
    this.colorBuffer = gl.createBuffer();

    this.aPosition = gl.getAttribLocation(this.program, 'aPosition');
    this.aColor = gl.getAttribLocation(this.program, 'aColor');
    this.uProjection = gl.getUniformLocation(this.program, 'uProjection');
    this.uModelView = gl.getUniformLocation(this.program, 'uModelView');

    gl.enableVertexAttribArray(this.aPosition);
    gl.enableVertexAttribArray(this.aColor);
  }

  createProgram(gl, vsSource, fsSource) {
    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vsSource);
    gl.compileShader(vs);

    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fsSource);
    gl.compileShader(fs);

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    return program;
  }

  /** Fallback to Canvas 2D if WebGL unavailable */
  initFallback() {
    this.ctx = this.canvas.getContext('2d');
    this.useFallback = true;
  }

  /**
   * Update terrain with new frequency data
   * @param {Uint8Array} freqData - Current frequency bin data
   * @param {number} sampleRate - Audio sample rate
   */
  update(freqData, sampleRate) {
    if (!freqData) return;

    // Shift terrain (scroll time axis)
    this.terrain.shift();
    const newRow = new Float32Array(this.freqBins);

    // Resample frequency data to terrain resolution
    const nyquist = sampleRate / 2;
    for (let i = 0; i < this.freqBins; i++) {
      // Log-scale frequency mapping
      const logMin = Math.log(20);
      const logMax = Math.log(nyquist);
      const freq = Math.exp(logMin + (i / this.freqBins) * (logMax - logMin));
      const bin = Math.floor((freq / nyquist) * freqData.length);
      newRow[i] = bin < freqData.length ? freqData[bin] / 255.0 : 0;
    }

    this.terrain.push(newRow);

    // Auto-rotate
    if (this.autoRotate) {
      this.rotationY += this.autoRotateSpeed;
    }

    // Render
    if (this.useFallback) {
      this.renderFallback();
    } else {
      this.renderGL();
    }
  }

  renderGL() {
    const gl = this.gl;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);

    // Build vertex data
    const positions = [];
    const colors = [];

    for (let t = 0; t < this.timeBins; t++) {
      for (let f = 0; f < this.freqBins; f++) {
        const x = (f / this.freqBins - 0.5) * 2;
        const z = (t / this.timeBins - 0.5) * 2;
        const y = this.terrain[t][f] * 0.8;

        positions.push(x, y, z);

        // Color by frequency band
        const color = this.freqToColor(f / this.freqBins, this.terrain[t][f]);
        colors.push(color[0], color[1], color[2]);
      }
    }

    // Build index array for lines
    const linePositions = [];
    const lineColors = [];

    for (let t = 0; t < this.timeBins; t++) {
      for (let f = 0; f < this.freqBins - 1; f++) {
        const idx1 = (t * this.freqBins + f) * 3;
        const idx2 = (t * this.freqBins + f + 1) * 3;
        linePositions.push(
          positions[idx1], positions[idx1 + 1], positions[idx1 + 2],
          positions[idx2], positions[idx2 + 1], positions[idx2 + 2]
        );
        lineColors.push(
          colors[idx1], colors[idx1 + 1], colors[idx1 + 2],
          colors[idx2], colors[idx2 + 1], colors[idx2 + 2]
        );
      }
    }

    // Upload and draw
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(linePositions), gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(this.aPosition, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineColors), gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(this.aColor, 3, gl.FLOAT, false, 0, 0);

    // Set matrices
    const projection = this.perspectiveMatrix(Math.PI / 4, this.width / this.height, 0.1, 100);
    const modelView = this.modelViewMatrix();

    gl.uniformMatrix4fv(this.uProjection, false, projection);
    gl.uniformMatrix4fv(this.uModelView, false, modelView);

    gl.drawArrays(gl.LINES, 0, linePositions.length / 3);
  }

  /** Canvas 2D fallback — isometric wireframe */
  renderFallback() {
    const ctx = this.ctx;
    ctx.fillStyle = '#111820';
    ctx.fillRect(0, 0, this.width, this.height);

    const cx = this.width / 2;
    const cy = this.height * 0.7;
    const scaleX = 3;
    const scaleY = -150;
    const scaleZ = 2;

    for (let t = 0; t < this.timeBins; t += 2) {
      ctx.beginPath();
      for (let f = 0; f < this.freqBins; f++) {
        const x = (f - this.freqBins / 2) * scaleX;
        const z = (t - this.timeBins / 2) * scaleZ;
        const y = this.terrain[t][f] * scaleY;

        // Simple isometric projection with rotation
        const cosR = Math.cos(this.rotationY);
        const sinR = Math.sin(this.rotationY);
        const px = cx + (x * cosR - z * sinR) * 0.8;
        const py = cy + y + (x * sinR + z * cosR) * 0.3;

        if (f === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }

      const alpha = 0.1 + (t / this.timeBins) * 0.5;
      ctx.strokeStyle = `rgba(57, 232, 145, ${alpha})`;
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  }

  /** Map normalized frequency position to RGB color */
  freqToColor(normalizedFreq, amplitude) {
    const a = Math.max(0.1, amplitude);
    // 0-0.09: blue (0-2kHz), 0.09-0.36: green (2-8kHz), 0.36-0.73: gold (8-16kHz), 0.73+: red
    if (normalizedFreq < 0.09) return [0.25 * a, 0.5 * a, 0.91 * a];
    if (normalizedFreq < 0.36) return [0.22 * a, 0.91 * a, 0.57 * a];
    if (normalizedFreq < 0.73) return [0.94 * a, 0.75 * a, 0.25 * a];
    return [0.91 * a, 0.31 * a, 0.31 * a];
  }

  perspectiveMatrix(fov, aspect, near, far) {
    const f = 1.0 / Math.tan(fov / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }

  modelViewMatrix() {
    const cx = Math.cos(this.rotationX), sx = Math.sin(this.rotationX);
    const cy = Math.cos(this.rotationY), sy = Math.sin(this.rotationY);
    const z = -this.zoom;
    return new Float32Array([
      cy, sx * sy, -cx * sy, 0,
      0, cx, sx, 0,
      sy, -sx * cy, cx * cy, 0,
      0, 0, z, 1
    ]);
  }

  setupMouseHandlers() {
    this.canvas.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.lastMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastMouse.x;
      const dy = e.clientY - this.lastMouse.y;
      this.rotationY += dx * 0.005;
      this.rotationX += dy * 0.005;
      this.rotationX = Math.max(-Math.PI / 2, Math.min(0, this.rotationX));
      this.lastMouse = { x: e.clientX, y: e.clientY };
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom += e.deltaY * 0.005;
      this.zoom = Math.max(1, Math.min(8, this.zoom));
    });

    // Touch support
    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        this.isDragging = true;
        this.lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    });

    this.canvas.addEventListener('touchmove', (e) => {
      if (!this.isDragging || e.touches.length !== 1) return;
      e.preventDefault();
      const dx = e.touches[0].clientX - this.lastMouse.x;
      const dy = e.touches[0].clientY - this.lastMouse.y;
      this.rotationY += dx * 0.005;
      this.rotationX += dy * 0.005;
      this.rotationX = Math.max(-Math.PI / 2, Math.min(0, this.rotationX));
      this.lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    });

    this.canvas.addEventListener('touchend', () => {
      this.isDragging = false;
    });
  }

  toggleAutoRotate() {
    this.autoRotate = !this.autoRotate;
  }

  resetView() {
    this.rotationX = -0.6;
    this.rotationY = 0.4;
    this.zoom = 2.5;
    this.autoRotate = false;
  }
}
