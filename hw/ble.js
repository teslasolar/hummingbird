/**
 * BLEFeeder — Web Bluetooth API connection to hardware feeder
 * Connects to ESP32-S3 based hummingbird feeder via BLE
 *
 * Services:
 *   - Audio streaming (mic data from feeder)
 *   - Playback control (send tones to piezo speaker)
 *   - Calibration (mic/speaker response curves)
 *   - Status (battery, solar, SD card, temperature)
 */
class BLEFeeder {
  constructor() {
    this.device = null;
    this.server = null;
    this.connected = false;

    // BLE service UUIDs (custom for Konomi Tori)
    this.SERVICE_UUID = '4b6f6e6f-6d69-746f-7269-000000000001';
    this.CHAR_AUDIO = '4b6f6e6f-6d69-746f-7269-000000000010';
    this.CHAR_PLAYBACK = '4b6f6e6f-6d69-746f-7269-000000000020';
    this.CHAR_STATUS = '4b6f6e6f-6d69-746f-7269-000000000030';
    this.CHAR_CALIBRATE = '4b6f6e6f-6d69-746f-7269-000000000040';

    this.audioCharacteristic = null;
    this.playbackCharacteristic = null;
    this.statusCharacteristic = null;
    this.calibrateCharacteristic = null;

    this.onAudioData = null;   // Callback for incoming audio
    this.onStatusUpdate = null; // Callback for status updates
  }

  /** Connect to feeder via Web Bluetooth */
  async connect() {
    if (!navigator.bluetooth) {
      throw new Error('Web Bluetooth not supported. Use Chrome or Edge.');
    }

    this.device = await navigator.bluetooth.requestDevice({
      filters: [{ namePrefix: 'KonomiTori' }],
      optionalServices: [this.SERVICE_UUID]
    });

    this.device.addEventListener('gattserverdisconnected', () => {
      this.connected = false;
      console.log('[BLE] Feeder disconnected');
    });

    this.server = await this.device.gatt.connect();
    const service = await this.server.getPrimaryService(this.SERVICE_UUID);

    // Get characteristics
    this.audioCharacteristic = await service.getCharacteristic(this.CHAR_AUDIO);
    this.playbackCharacteristic = await service.getCharacteristic(this.CHAR_PLAYBACK);
    this.statusCharacteristic = await service.getCharacteristic(this.CHAR_STATUS);
    this.calibrateCharacteristic = await service.getCharacteristic(this.CHAR_CALIBRATE);

    // Subscribe to audio stream notifications
    await this.audioCharacteristic.startNotifications();
    this.audioCharacteristic.addEventListener('characteristicvaluechanged', (event) => {
      if (this.onAudioData) {
        this.onAudioData(new Uint8Array(event.target.value.buffer));
      }
    });

    this.connected = true;
    console.log('[BLE] Connected to feeder:', this.device.name);
  }

  /** Disconnect from feeder */
  disconnect() {
    if (this.device && this.device.gatt.connected) {
      this.device.gatt.disconnect();
    }
    this.connected = false;
  }

  /** Send playback command (frequency, duration, amplitude) */
  async sendPlayback(freqHz, durationMs, amplitude) {
    if (!this.connected || !this.playbackCharacteristic) {
      throw new Error('Not connected to feeder');
    }

    // Pack into 8 bytes: freq(u16) + duration(u16) + amplitude(u8) + flags(u8) + reserved(u16)
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    view.setUint16(0, freqHz, true);
    view.setUint16(2, durationMs, true);
    view.setUint8(4, amplitude);
    view.setUint8(5, 0); // flags: 0 = play once

    await this.playbackCharacteristic.writeValue(buffer);
  }

  /** Read feeder status */
  async getStatus() {
    if (!this.connected || !this.statusCharacteristic) {
      return null;
    }

    const value = await this.statusCharacteristic.readValue();
    return {
      battery_mv: value.getUint16(0, true),
      solar_mv: value.getUint16(2, true),
      temperature_c: value.getInt8(4),
      sd_free_mb: value.getUint16(5, true),
      recording: value.getUint8(7) === 1,
      mic_count: value.getUint8(8)
    };
  }

  /** Send calibration command */
  async sendCalibrationCommand(command) {
    if (!this.connected || !this.calibrateCharacteristic) {
      throw new Error('Not connected to feeder');
    }

    const encoder = new TextEncoder();
    await this.calibrateCharacteristic.writeValue(encoder.encode(command));
  }

  isConnected() {
    return this.connected;
  }
}
