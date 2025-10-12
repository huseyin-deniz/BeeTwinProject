# Arduino Coordinator Pin Configuration
## E32 LoRa Module Connection

Arduino coordinator'ınız E32 LoRa modülü kullanıyorsa, pin bağlantıları şu şekilde olmalıdır:

### Arduino Uno/Nano Pin Bağlantıları:
```
E32 Module    Arduino Pin
---------     -----------
VCC      →    3.3V or 5V
GND      →    GND
RXD      →    D2 (SoftwareSerial)
TXD      →    D3 (SoftwareSerial)
AUX      →    D4
M0       →    D5
M1       →    D6
```

### Arduino Code Example:
```cpp
#include <SoftwareSerial.h>

SoftwareSerial e32Serial(2, 3); // RX, TX

void setup() {
  Serial.begin(9600);        // PC communication
  e32Serial.begin(9600);     // E32 communication
  
  // E32 configuration pins
  pinMode(4, INPUT);   // AUX
  pinMode(5, OUTPUT);  // M0
  pinMode(6, OUTPUT);  // M1
  
  // Normal mode
  digitalWrite(5, LOW);   // M0 = 0
  digitalWrite(6, LOW);   // M1 = 0
}

void loop() {
  // Read from E32 and forward to PC
  if (e32Serial.available()) {
    String data = e32Serial.readString();
    Serial.print(data);
  }
}
```

### Mevcut Coordinator Kontrolü:
Eğer mevcut Arduino coordinator'ınızda farklı pin konfigürasyonu varsa:

1. Arduino IDE'de kodu açın
2. Pin tanımlarını kontrol edin (pinMode, SoftwareSerial vb.)
3. Fiziksel bağlantıları kontrol edin
4. Serial.begin() hızını not alın (9600, 115200 vb.)

### Serial Communication Settings:
- **Baud Rate**: Genellikle 9600 (Arduino kodunda Serial.begin() değerine bakın)
- **Data Format**: Text tabanlı ("RID:107; SID:1013; WT: 25.83")
- **Line Ending**: \n veya \r\n

### USB Connection:
Arduino coordinator Raspberry Pi'ye USB ile bağlandığında:
- `/dev/ttyUSB0` veya `/dev/ttyACM0` olarak görünür
- Bridge script otomatik olarak doğru portu bulur
- Arduino'nun power LED'i yanmalı
- TX/RX LED'leri veri akışında yanıp sönmeli

### Troubleshooting:
1. **Arduino görünmüyor**: USB kablosunu kontrol edin
2. **Veri gelmiyor**: Baud rate'i kontrol edin
3. **Permission denied**: `sudo usermod -a -G dialout pi` komutunu çalıştırın
4. **Garbled data**: Serial bağlantı hızı uyumsuzluğu