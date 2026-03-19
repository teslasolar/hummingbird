# FW-001: Firmware Specification
## Konomi Tori ESP32-S3 Firmware

| field | value |
|-------|-------|
| Document | FW-001 |
| Traces to | TECH-SPEC-001, ARCH-001 |
| Version | 1.0 |
| Status | Draft |

---

## 1. Build Environment

| item | value |
|------|-------|
| Framework | ESP-IDF v5.x |
| Language | C (C11) |
| Toolchain | xtensa-esp32s3-elf-gcc |
| Flash tool | esptool.py (via USB-C native) |
| Target | ESP32-S3-WROOM-1 (16MB flash, 8MB PSRAM) |

## 2. Partition Table

```
# Name,    Type, SubType, Offset,  Size
nvs,       data, nvs,     0x9000,  0x6000
phy_init,  data, phy,     0xf000,  0x1000
factory,   app,  factory, 0x10000, 0x200000   (2MB firmware)
storage,   data, fat,     0x210000, 0x1F0000  (1.9MB config/calibration)
```

## 3. Module Structure

```
firmware/
├── main/
│   ├── main.c              entry point, state machine
│   ├── audio_capture.c     I2S input, DMA, ring buffer
│   ├── audio_capture.h
│   ├── audio_output.c      I2S output, tone generation
│   ├── audio_output.h
│   ├── beamformer.c        delay-and-sum 4-mic processing
│   ├── beamformer.h
│   ├── ble_server.c        GATT service, characteristics
│   ├── ble_server.h
│   ├── compress.c          μ-law encode/decode
│   ├── compress.h
│   ├── filter.c            biquad highpass/lowpass
│   ├── filter.h
│   ├── power_mgmt.c        ADC, sleep, wake, charge detect
│   ├── power_mgmt.h
│   ├── safety.c            playback validation, emergency stop
│   ├── safety.h
│   ├── sd_logger.c         FAT32, WAV write, auto-delete
│   ├── sd_logger.h
│   └── config.h            compile-time constants
├── CMakeLists.txt
└── sdkconfig.defaults
```

## 4. Configuration Constants (`config.h`)

```c
// Audio
#define SAMPLE_RATE_HZ          44100
#define SAMPLE_RATE_BLE_HZ      22050
#define I2S_DMA_BUF_COUNT       8
#define I2S_DMA_BUF_LEN         1024
#define RING_BUF_SIZE           (512 * 1024)  // 512KB in PSRAM

// Filter
#define HIGHPASS_FREQ_HZ        2000
#define LOWPASS_FREQ_HZ         16000
#define FILTER_Q                0.707  // Butterworth

// BLE
#define BLE_DEVICE_NAME_PREFIX  "KonomiTori"
#define BLE_CONN_INTERVAL_MIN   12    // 15ms
#define BLE_CONN_INTERVAL_MAX   12    // 15ms
#define BLE_MTU                 247
#define BLE_AUDIO_PKT_SIZE      244

// Safety
#define PLAYBACK_FREQ_MIN       2000
#define PLAYBACK_FREQ_MAX       30000
#define PLAYBACK_AMP_MAX        38    // out of 255
#define PLAYBACK_DUR_MAX_MS     5000

// Power
#define BATTERY_LOW_MV          3300
#define BATTERY_CRITICAL_MV     3000
#define SLEEP_TIMEOUT_SEC       600   // 10 minutes
#define DEEP_SLEEP_WAKE_SEC     30
#define SOLAR_WAKE_MV           4000

// Storage
#define SD_LOW_MB               10
#define SD_AUTO_DELETE_COUNT     5     // delete 5 oldest when low
#define WAV_BITS_PER_SAMPLE     16
```

## 5. State Machine (`main.c`)

```c
typedef enum {
    STATE_BOOT,
    STATE_LISTEN,
    STATE_ACTIVE,
    STATE_SLEEP,
    STATE_DEEP_SLEEP,
    STATE_CHARGE,
    STATE_CALIBRATE,
    STATE_ERROR
} system_state_t;

// Transition table
// STATE_BOOT      → STATE_LISTEN         (init complete)
// STATE_LISTEN    → STATE_ACTIVE         (sound > threshold)
// STATE_LISTEN    → STATE_SLEEP          (timeout, no sound)
// STATE_ACTIVE    → STATE_LISTEN         (1min quiet)
// STATE_ACTIVE    → STATE_CALIBRATE      (BLE calibrate cmd)
// STATE_SLEEP     → STATE_LISTEN         (RTC wake / sound wake)
// STATE_SLEEP     → STATE_DEEP_SLEEP     (battery < 3.0V)
// STATE_DEEP_SLEEP→ STATE_BOOT           (solar > 4.0V)
// STATE_CHARGE    → STATE_LISTEN         (charge complete)
// STATE_CALIBRATE → STATE_ACTIVE         (calibration done)
// ANY             → STATE_ERROR          (unrecoverable fault)
// STATE_ERROR     → STATE_BOOT           (watchdog reset)
```

### Main Loop

```c
void app_main(void) {
    // 1. Init peripherals
    audio_capture_init();
    audio_output_init();
    ble_server_init();
    power_mgmt_init();
    sd_logger_init();
    safety_init();

    system_state_t state = STATE_BOOT;

    while (1) {
        switch (state) {
            case STATE_BOOT:
                // LED blink, self-test, transition to LISTEN
                state = STATE_LISTEN;
                break;

            case STATE_LISTEN:
                // Low-power: mics on, check energy every 100ms
                // If energy > threshold → ACTIVE
                // If timeout → SLEEP
                break;

            case STATE_ACTIVE:
                // Full pipeline: capture → filter → beamform →
                //   compress → BLE stream + SD log
                // Process BLE commands (playback, config)
                // If 1min quiet → LISTEN
                break;

            case STATE_SLEEP:
                // RTC wake timer, GPIO wake on loud sound
                // esp_light_sleep_start()
                break;

            case STATE_DEEP_SLEEP:
                // esp_deep_sleep_start()
                // Only solar voltage can wake
                break;

            case STATE_CALIBRATE:
                // Sweep frequencies, measure mic response
                // Store calibration to NVS
                break;

            case STATE_CHARGE:
                // Reduced operation while charging
                break;

            case STATE_ERROR:
                // Log error, attempt recovery, watchdog reset
                break;
        }

        // Always: check battery, watchdog feed
        power_mgmt_check();
        esp_task_wdt_reset();
        vTaskDelay(pdMS_TO_TICKS(10));
    }
}
```

## 6. Audio Capture (`audio_capture.c`)

### I2S Configuration

```c
i2s_config_t i2s_config = {
    .mode = I2S_MODE_MASTER | I2S_MODE_RX,
    .sample_rate = SAMPLE_RATE_HZ,
    .bits_per_sample = I2S_BITS_PER_SAMPLE_32BIT,  // INMP441 is 24-bit in 32-bit frame
    .channel_format = I2S_CHANNEL_FMT_RIGHT_LEFT,   // 2 mics per bus
    .communication_format = I2S_COMM_FORMAT_STAND_I2S,
    .intr_alloc_flags = ESP_INTR_FLAG_LEVEL1,
    .dma_buf_count = I2S_DMA_BUF_COUNT,
    .dma_buf_len = I2S_DMA_BUF_LEN,
    .use_apll = true,   // accurate clock for 44.1kHz
    .tx_desc_auto_clear = false,
    .fixed_mclk = 0
};
```

### Ring Buffer (PSRAM)

```c
// Allocated in PSRAM for large buffer
static int16_t *ring_buffer;  // heap_caps_malloc(RING_BUF_SIZE, MALLOC_CAP_SPIRAM)
static volatile uint32_t write_pos = 0;
static volatile uint32_t read_pos = 0;

// DMA ISR fills ring buffer continuously
// BLE task reads from ring buffer, compresses, sends
// SD task reads from ring buffer, writes WAV
```

## 7. Beamformer (`beamformer.c`)

```c
// Delay-and-sum beamforming
// Mic spacing: 25mm
// Speed of sound: 343 m/s
// Max delay between mics: 25mm / 343m/s = 72.9μs = 3.2 samples @ 44.1kHz

#define MIC_SPACING_M       0.025f
#define SPEED_OF_SOUND      343.0f
#define MAX_DELAY_SAMPLES   4  // ceil(3.2)

typedef struct {
    int16_t delay_samples[4];  // per-mic delay (integer samples)
    float weights[4];           // per-mic gain (for null steering)
} beam_config_t;

// Forward beam (toward open air / birds):
//   M1 (front): 0 delay, weight 1.0
//   M2 (right): 1 delay, weight 0.8
//   M4 (left):  1 delay, weight 0.8
//   M3 (back):  3 delay, weight 0.3 (noise reference, subtracted)

int16_t beamform(int16_t m1, int16_t m2, int16_t m3, int16_t m4,
                 beam_config_t *cfg) {
    // Apply delays from delay line, sum with weights
    // Subtract noise reference (M3) for rear rejection
    return (int16_t)(
        m1_delayed * cfg->weights[0] +
        m2_delayed * cfg->weights[1] -
        m3_delayed * cfg->weights[2] +  // subtracted
        m4_delayed * cfg->weights[3]
    );
}
```

## 8. BLE Server (`ble_server.c`)

```c
// GATT service definition
static const uint8_t service_uuid[16] = {
    0x01, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x69, 0x72, 0x6f, 0x74, 0x69, 0x6d,
    0x6f, 0x6e, 0x6f, 0x4b
    // "Konomitori" + 0x000001 in LE byte order
};

// Audio streaming task (FreeRTOS, pinned to core 1)
void ble_audio_stream_task(void *param) {
    uint8_t packet[BLE_AUDIO_PKT_SIZE];
    uint8_t seq = 0;

    while (1) {
        if (!ble_is_connected() || !ble_is_streaming()) {
            vTaskDelay(pdMS_TO_TICKS(100));
            continue;
        }

        // Read 242 samples from ring buffer
        int16_t samples[242];
        ring_buffer_read(samples, 242);

        // Encode header
        packet[0] = seq++;
        packet[1] = 0x00;  // flags: 22kHz, μ-law, beamformed

        // μ-law compress
        for (int i = 0; i < 242; i++) {
            packet[2 + i] = linear_to_ulaw(samples[i]);
        }

        // Send notification
        esp_ble_gatts_send_indicate(gatts_if, conn_id,
            audio_char_handle, BLE_AUDIO_PKT_SIZE, packet, false);

        // Pace to match sample rate
        vTaskDelay(pdMS_TO_TICKS(11));  // ~91 packets/sec
    }
}
```

## 9. Safety Module (`safety.c`)

```c
// Hardware-enforced safety — cannot be bypassed by BLE commands

static bool playback_enabled = true;
static uint32_t playback_count = 0;
static uint32_t last_playback_ms = 0;

#define COOLDOWN_MS         2000    // min 2s between playbacks
#define MAX_PLAYBACKS_HOUR  30      // max 30 playbacks per hour
#define EMERGENCY_STOP_PIN  GPIO9   // AMP_SD — pull low to kill speaker

bool safety_validate_playback(uint16_t freq, uint16_t dur, uint8_t *amp) {
    // Rule 1: frequency bounds
    if (freq < PLAYBACK_FREQ_MIN || freq > PLAYBACK_FREQ_MAX) {
        return false;
    }

    // Rule 2: duration limit
    if (dur > PLAYBACK_DUR_MAX_MS) {
        return false;
    }

    // Rule 3: amplitude hard clamp
    if (*amp > PLAYBACK_AMP_MAX) {
        *amp = PLAYBACK_AMP_MAX;
    }

    // Rule 4: cooldown between playbacks
    uint32_t now = esp_timer_get_time() / 1000;
    if ((now - last_playback_ms) < COOLDOWN_MS) {
        return false;
    }

    // Rule 5: hourly rate limit
    if (playback_count >= MAX_PLAYBACKS_HOUR) {
        return false;
    }

    // Rule 6: playback enabled flag (set false on alarm detection)
    if (!playback_enabled) {
        return false;
    }

    last_playback_ms = now;
    playback_count++;
    return true;
}

void safety_emergency_stop(void) {
    // Immediately disable amplifier at hardware level
    gpio_set_level(EMERGENCY_STOP_PIN, 0);
    playback_enabled = false;
    ESP_LOGW("SAFETY", "EMERGENCY STOP — amplifier disabled");
}

void safety_on_alarm_detected(void) {
    // Called when browser classifier reports alarm behavior
    safety_emergency_stop();
    // Re-enable after 5 minutes of no alarms
}
```

## 10. Filter (`filter.c`)

```c
// Second-order biquad IIR filter (Direct Form II Transposed)

typedef struct {
    float b0, b1, b2;  // numerator coefficients
    float a1, a2;       // denominator coefficients
    float z1, z2;       // state variables
} biquad_t;

// Butterworth highpass at 2kHz, fs=44100
void filter_init_highpass(biquad_t *f, float freq, float fs) {
    float w0 = 2.0f * M_PI * freq / fs;
    float alpha = sinf(w0) / (2.0f * FILTER_Q);

    float a0 = 1.0f + alpha;
    f->b0 = ((1.0f + cosf(w0)) / 2.0f) / a0;
    f->b1 = -(1.0f + cosf(w0)) / a0;
    f->b2 = ((1.0f + cosf(w0)) / 2.0f) / a0;
    f->a1 = (-2.0f * cosf(w0)) / a0;
    f->a2 = (1.0f - alpha) / a0;
    f->z1 = f->z2 = 0.0f;
}

// Butterworth lowpass at 16kHz, fs=44100
void filter_init_lowpass(biquad_t *f, float freq, float fs) {
    float w0 = 2.0f * M_PI * freq / fs;
    float alpha = sinf(w0) / (2.0f * FILTER_Q);

    float a0 = 1.0f + alpha;
    f->b0 = ((1.0f - cosf(w0)) / 2.0f) / a0;
    f->b1 = (1.0f - cosf(w0)) / a0;
    f->b2 = ((1.0f - cosf(w0)) / 2.0f) / a0;
    f->a1 = (-2.0f * cosf(w0)) / a0;
    f->a2 = (1.0f - alpha) / a0;
    f->z1 = f->z2 = 0.0f;
}

float filter_process(biquad_t *f, float in) {
    float out = f->b0 * in + f->z1;
    f->z1 = f->b1 * in - f->a1 * out + f->z2;
    f->z2 = f->b2 * in - f->a2 * out;
    return out;
}
```

## 11. SD Logger (`sd_logger.c`)

```c
// WAV file format for recordings

typedef struct __attribute__((packed)) {
    char     riff[4];        // "RIFF"
    uint32_t file_size;      // file size - 8
    char     wave[4];        // "WAVE"
    char     fmt[4];         // "fmt "
    uint32_t fmt_size;       // 16
    uint16_t audio_format;   // 1 = PCM
    uint16_t num_channels;   // 1 = mono
    uint32_t sample_rate;    // 44100
    uint32_t byte_rate;      // 88200
    uint16_t block_align;    // 2
    uint16_t bits_per_sample;// 16
    char     data[4];        // "data"
    uint32_t data_size;      // num_samples × 2
} wav_header_t;

// File naming: /sdcard/rec/YYYYMMDD_HHMMSS.wav
// Auto-delete oldest files when free space < SD_LOW_MB
```

## 12. μ-law Compression (`compress.c`)

```c
// ITU-T G.711 μ-law encoding
// 16-bit linear → 8-bit μ-law
// ~48dB dynamic range (sufficient for bird vocalizations)
// 2:1 compression ratio

#define MULAW_BIAS 0x84
#define MULAW_MAX  0x7FFF

uint8_t linear_to_ulaw(int16_t sample) {
    int sign = (sample >> 8) & 0x80;
    if (sign) sample = -sample;
    if (sample > MULAW_MAX) sample = MULAW_MAX;
    sample += MULAW_BIAS;

    int exponent = 7;
    for (int mask = 0x4000; !(sample & mask) && exponent > 0;
         exponent--, mask >>= 1);

    int mantissa = (sample >> (exponent + 3)) & 0x0F;
    uint8_t ulaw = ~(sign | (exponent << 4) | mantissa);
    return ulaw;
}

int16_t ulaw_to_linear(uint8_t ulaw) {
    ulaw = ~ulaw;
    int sign = ulaw & 0x80;
    int exponent = (ulaw >> 4) & 0x07;
    int mantissa = ulaw & 0x0F;
    int sample = ((mantissa << 3) + MULAW_BIAS) << exponent;
    sample -= MULAW_BIAS;
    return (int16_t)(sign ? -sample : sample);
}
```

## 13. FreeRTOS Task Allocation

```
TASK                  CORE   PRIORITY   STACK    NOTES
──────────────────────────────────────────────────────────
main_state_machine    0      5          4KB      state transitions
audio_capture_isr     0      24         —        I2S DMA interrupt
audio_process         0      10         8KB      filter + beamform
ble_audio_stream      1      8          4KB      compress + send
ble_command_handler   1      6          4KB      playback + config
sd_logger             1      3          8KB      WAV write (slow)
power_monitor         0      2          2KB      ADC + sleep logic
watchdog              0      1          1KB      feed WDT every 5s
```

## 14. Memory Budget

```
REGION          TOTAL    USED     FREE     PURPOSE
──────────────────────────────────────────────────────
IRAM            128KB    64KB     64KB     hot code paths
DRAM            512KB    128KB    384KB    stack, heap, static
PSRAM           8MB      512KB    7.5MB   ring buffer, WAV cache
Flash           16MB     2MB      14MB    firmware + NVS + FAT
```

## 15. Build & Flash

```sh
# Setup
. $IDF_PATH/export.sh

# Build
idf.py set-target esp32s3
idf.py build

# Flash via USB-C (native USB, no external UART needed)
idf.py -p /dev/ttyACM0 flash

# Monitor serial output
idf.py -p /dev/ttyACM0 monitor

# Combined
idf.py -p /dev/ttyACM0 flash monitor
```
