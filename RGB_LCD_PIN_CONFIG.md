# 🖥️ BeeTwin Raspberry Pi + RGB LCD Hat Pin Konfigürasyonu

## 📌 Pin Çakışması Problemi ve Çözümü

RGB LCD Hat'ler Raspberry Pi'nın birçok GPIO pinini kullandığı için E32 LoRa modülü ile çakışma olabilir. İşte uyumlu pin konfigürasyonu:

## 🔌 Pin Mapping Tablosu

### RGB LCD Hat Tipik Pin Kullanımı:
| Pin No | GPIO | Fonksiyon | LCD Hat Kullanımı |
|--------|------|-----------|------------------|
| 3      | GPIO 2  | SDA (I2C)    | ✅ I2C Data |
| 5      | GPIO 3  | SCL (I2C)    | ✅ I2C Clock |
| 7      | GPIO 4  | GPIO         | ✅ LCD RS |
| 11     | GPIO 17 | GPIO         | ✅ LCD Enable |
| 13     | GPIO 27 | GPIO         | ✅ LCD D4 |
| 15     | GPIO 22 | GPIO         | ✅ LCD D5 |
| 19     | GPIO 10 | SPI MOSI     | ⚠️ LCD D6 (SPI çakışması) |
| 21     | GPIO 9  | SPI MISO     | ⚠️ LCD D7 (SPI çakışması) |
| 36     | GPIO 16 | GPIO         | ✅ RGB Red |
| 38     | GPIO 20 | GPIO         | ✅ RGB Green |
| 40     | GPIO 21 | GPIO         | ✅ RGB Blue |

### E32 LoRa İçin Güvenli Pinler:
| Pin No | GPIO | Fonksiyon | E32 Bağlantısı |
|--------|------|-----------|----------------|
| 8      | GPIO 14 | UART TX   | ✅ E32 RXD |
| 10     | GPIO 15 | UART RX   | ✅ E32 TXD |
| 29     | GPIO 5  | GPIO      | ✅ E32 M0 |
| 31     | GPIO 6  | GPIO      | ✅ E32 M1 |
| 33     | GPIO 13 | GPIO      | ✅ E32 AUX |

## 🛠️ RGB LCD Hat Modelleri ve Uyumluluk

### 1. Adafruit RGB LCD Pi Plate Kit
```python
# I2C kullanır - en uyumlu seçenek
# Pinler: SDA (GPIO 2), SCL (GPIO 3)
# Buttons: GPIO 4, 17, 27, 22, 23, 24
```

### 2. 16x2 RGB LCD Hat with I2C Backpack
```python
# Sadece I2C pinleri kullanır
# En az çakışma
# Pinler: SDA (GPIO 2), SCL (GPIO 3)
```

### 3. Pimoroni Display HAT Mini
```python
# SPI kullanır - UART ile çakışmaz
# Pinler: SPI pins + GPIO 24, 25
```

## 📋 Kurulum Talimatları

### Raspberry Pi Konfigürasyonu:

1. **I2C ve UART'ı Etkinleştir:**
```bash
sudo raspi-config
# 3 Interface Options
# I2C -> Enable
# Serial -> Enable serial port, Disable serial console
sudo reboot
```

2. **Python Kütüphaneleri:**
```bash
# Adafruit LCD için
pip3 install adafruit-circuitpython-character-lcd
pip3 install adafruit-blinka

# I2C LCD için (alternatif)
pip3 install RPLCD
pip3 install smbus2

# RPi.GPIO
pip3 install RPi.GPIO
```

3. **I2C Cihazları Kontrol Et:**
```bash
sudo i2cdetect -y 1
# LCD genellikle 0x27 veya 0x3F adresinde görünür
```

## 🔧 Hardware Bağlantı Şemaları

### Seçenek 1: I2C RGB LCD + E32 LoRa
```
RGB LCD Hat (I2C)    Raspberry Pi    E32 LoRa Module
─────────────────    ─────────────    ───────────────
VCC                  3.3V (Pin 1)    VCC
GND                  GND (Pin 6)     GND
SDA                  GPIO 2 (Pin 3)  
SCL                  GPIO 3 (Pin 5)  
                     GPIO 5 (Pin 29) M0
                     GPIO 6 (Pin 31) M1
                     GPIO 13(Pin 33) AUX
                     GPIO 14(Pin 8)  RXD
                     GPIO 15(Pin 10) TXD
```

### Seçenek 2: Paralel LCD + E32 LoRa (Çakışma Riski)
```
⚠️ Bu konfigürasyonda bazı pinler çakışabilir!
GPIO 10, 9 hem LCD hem SPI için kullanılıyor.
```

## 🖥️ LCD Display Ekranları

Coordinator LCD'de gösterilecek bilgiler:

### Ekran 1: Ana Durum
```
BeeTwin Coord.
Status: RUNNING
```

### Ekran 2: Ağ Durumu  
```
Network Status
Backend: OK
```

### Ekran 3: İstatistikler
```
Routers: 4
Packets: 1234
```

### Ekran 4: Son Veri
```
R107 WT
25.62°C
```

### Ekran 5: Hata Durumu
```
ERROR: LoRa
Config Failed
```

## 💡 RGB Backlight Kodları

```python
# Durum renklendir
LCD_COLORS = {
    'OK': [0, 100, 0],      # Yeşil
    'WARNING': [100, 100, 0], # Sarı  
    'ERROR': [100, 0, 0],    # Kırmızı
    'INFO': [0, 0, 100],     # Mavi
    'STARTUP': [50, 0, 100]  # Mor
}
```

## 🔍 Troubleshooting

### 1. LCD Görünmüyor:
```bash
# I2C adresini kontrol et
sudo i2cdetect -y 1

# I2C bus'ı aktifleştir
sudo raspi-config # Interface -> I2C -> Enable
```

### 2. E32 LoRa Çalışmıyor:
```bash
# UART aktif mi kontrol et
ls -la /dev/serial*

# Config.txt kontrolü
cat /boot/config.txt | grep uart
# enable_uart=1 olmalı
```

### 3. Pin Çakışması:
```bash
# Hangi pinlerin kullanıldığını göster
gpio readall

# Process listesi
sudo lsof /dev/gpiomem
```

## 📦 Önerilen RGB LCD Hat Modelleri

### En Uyumlu (I2C Tabanlı):
1. **Adafruit RGB Positive 16x2 LCD+Keypad Kit** - I2C backpack ile
2. **Waveshare RGB LCD Hat** - I2C interface
3. **Generic 16x2 I2C LCD with RGB backlight**

### Dikkat Edilmesi Gerekenler:
❌ **GPIO parallel bağlantılı LCD'ler** - çok pin kullanır
❌ **SPI LCD'ler** - UART ile çakışabilir  
✅ **I2C LCD'ler** - sadece 2 pin kullanır
✅ **Built-in RGB backlight**

## 🚀 Hızlı Test

RGB LCD + E32 koordinasyonunu test etmek için:

```bash
# LCD test
python3 -c "
import time
from RPLCD.i2c import CharLCD
lcd = CharLCD('PCF8574', 0x27)
lcd.write_string('BeeTwin Test')
time.sleep(3)
lcd.close()
"

# E32 UART test  
python3 -c "
import serial
ser = serial.Serial('/dev/serial0', 9600, timeout=1)
print('UART Ready:', ser.is_open)
ser.close()
"
```

---

Bu konfigürasyonla RGB LCD Hat ve E32 LoRa modülü çakışmadan çalışacak! 🎯