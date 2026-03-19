# engineering/

Hardware engineering documentation for the Konomi Tori Smart Feeder.

## <docs>

```
DOC                  TITLE                          SCOPE
──────────────────────────────────────────────────────────────────
URS-001              User Requirements Spec         what it must do
TECH-SPEC-001        Technical Specification         how it works (system-level)
ARCH-001             System Architecture             module boundaries + data flow
WIRING-001           Wiring Schematics               every pin, every wire
FW-001               Firmware Specification           ESP32-S3 code architecture
MECH-001             Mechanical Design                enclosure, mounting, thermal
SAFETY-001           Safety & Compliance              acoustic safety, wildlife law, EMC
BOM-001              Bill of Materials                $55 BOM, sourcing, volume pricing
TEST-001             Test Plan                        73 tests across 9 categories
```

## <trace>

```
                    URS-001
                   (the WHY)
                      │
          ┌───────────┼───────────┐
          ▼           ▼           ▼
    TECH-SPEC    SAFETY-001   MECH-001
    (the WHAT)   (the LIMITS) (the SHAPE)
          │           │           │
     ┌────┴────┐      │           │
     ▼         ▼      │           │
  ARCH-001  FW-001    │           │
  (modules) (code)    │           │
     │         │      │           │
     ▼         ▼      ▼           ▼
  WIRING-001        BOM-001    TEST-001
  (the WIRES)      (the COST) (the PROOF)
```

## <summary>

```
MCU:        ESP32-S3-WROOM-1, 240MHz, BLE 5.0, 8MB PSRAM
Mics:       4× INMP441 MEMS, I2S, 44.1kHz, beamformed
Speaker:    piezo 2-30kHz + MAX98357A Class D @ 3dB gain
Power:      LiPo 2000mAh + 5V/1W solar, 32hr battery life
Storage:    MicroSD FAT32, WAV 16-bit
Enclosure:  PETG 3D-printed, IP54, 80mm diameter
Safety:     7 rules, 9 enforcement layers, dual-gated playback
BOM:        $55 single unit, $24 at 1000 qty
Tests:      73 test cases, 5 critical safety tests
```

## <files>

| doc | file |
|-----|------|
| [URS-001](URS-001-user-requirements.md) | User Requirements Specification |
| [TECH-SPEC-001](TECH-SPEC-001-system-design.md) | Technical Specification |
| [ARCH-001](ARCH-001-architecture.md) | System Architecture |
| [WIRING-001](WIRING-001-schematics.md) | Wiring Schematics |
| [FW-001](FW-001-firmware.md) | Firmware Specification |
| [MECH-001](MECH-001-mechanical.md) | Mechanical Design |
| [SAFETY-001](SAFETY-001-compliance.md) | Safety & Compliance |
| [BOM-001](BOM-001-materials.md) | Bill of Materials |
| [TEST-001](TEST-001-test-plan.md) | Test Plan |
