# hw/

Phase 3 hardware interface — Web Bluetooth to ESP32-S3 bird feeder.

## <arch>

```
Browser ←──BLE──→ ESP32-S3 ←──I2S──→ MEMS mic ×4
                       ↕                    (INMP441, 44.1kHz)
                    SD card
                       ↕
                  piezo tweeter ←── MAX98357A Class D amp
                  (2-30kHz)
                       ↕
                  solar + LiPo
```

## <ble-protocol>

Service UUID: `4b6f6e6f-6d69-746f-7269-000000000001`

| characteristic | UUID suffix | direction | format |
|----------------|-------------|-----------|--------|
| audio stream | `...0010` | feeder→browser | notify, Uint8Array |
| playback cmd | `...0020` | browser→feeder | write, 8 bytes |
| status | `...0030` | feeder→browser | read, 9 bytes |
| calibrate | `...0040` | browser→feeder | write, UTF-8 string |

Playback command format (8 bytes LE):
```
offset  type    field
0       u16     frequency Hz
2       u16     duration ms
4       u8      amplitude 0-255
5       u8      flags (0=once)
6-7     u16     reserved
```

Status response (9 bytes):
```
offset  type    field
0       u16     battery mV
2       u16     solar mV
4       i8      temperature °C
5       u16     SD free MB
7       u8      recording (0/1)
8       u8      mic count
```

## <safety>

Playback is safety-gated in `playback.js`:

```
ALLOWED    contact, feeding
BLOCKED    alarm, courtship, territory, chase, chick_begging
VOLUME     capped at 0.15 gain (~60dB SPL natural level)
CONFIRM    user must approve before any emission
SILENCE    auto-stop if alarm behavior detected
NESTING    no playback during nesting season without expert
```

## <files>

| file | purpose |
|------|---------|
| `ble.js` | Web Bluetooth scan, connect, read/write characteristics |
| `playback.js` | tone generation with safety gate, browser + BLE output |
| `calibrate.js` | frequency sweep for mic/speaker response testing |
