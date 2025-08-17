#include <HX711.h>
#include <SoftwareSerial.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include "LoRa_E32.h"

// HX711 pin tanımları
#define DT_PIN  4  // HX711 DT
#define SCK_PIN 5  // HX711 SCK

// Kalibrasyon katsayısı - FINAL PERFECT ayar (500g=1kg → 0.5kg için)
#define CALIBRATION_FACTOR 8800.0  // FINAL Perfect calibration (500g = 0.50kg, 1kg = 1.00kg)

// ID bilgileri - Router ID: 109, Sensor ID: 1010, Address: 66, Channel: 23
#define ROUTER_ID "109"
#define SENSOR_ID "1010"
#define SEND_INTERVAL 600000UL // 10 dakika

// Nesne oluşturma
HX711 scale;
LiquidCrystal_I2C lcd(0x27, 20, 4);
SoftwareSerial mySerial(10, 11); // RX, TX
LoRa_E32 e32ttl(&mySerial);

// Zaman kontrolü ve filtreleme
unsigned long lastSendTime = 0;
float lastStableWeight = 0.0;
unsigned long stabilityStartTime = 0;
unsigned long lastTareTime = 0;
const float STABILITY_THRESHOLD = 0.015; // 15g hassasiyet (daha sıkı)
const unsigned long STABILITY_TIME = 10000; // 10 saniye kararlı olmalı
const float ZERO_THRESHOLD = 0.03; // 30g altındaysa sıfır kabul et
const float RETARE_THRESHOLD = 0.05; // 50g altına düşerse otomatik re-tare (hassaslaştırıldı)
const unsigned long RETARE_INTERVAL = 180000UL; // 3 dakikada bir re-tare kontrolü (hızlandırıldı)

// Moving Average Filter
#define FILTER_SIZE 5
float weightHistory[FILTER_SIZE];
int filterIndex = 0;

// Payload struct
struct Payload {
  char router[4];
  char sensor[5];
  char dataKey[4];
  float dataValue;
};

void sendData(const char* key, float value) {
  // Gelişmiş filtreleme: küçük değerleri sıfırla
  if (abs(value) < ZERO_THRESHOLD) {
    value = 0.0; // 30g altındaki değerleri sıfır say
  }
  
  // Çok küçük değişiklikleri filtrele
  if (abs(value - lastStableWeight) < 0.008) {
    value = lastStableWeight; // Değişiklik çok küçükse eski değeri koru
  }
  
  Payload payload;
  strncpy(payload.router, ROUTER_ID, sizeof(payload.router));
  strncpy(payload.sensor, SENSOR_ID, sizeof(payload.sensor));
  strncpy(payload.dataKey, key, sizeof(payload.dataKey));
  payload.dataValue = value;

  // Address: 66, Channel: 23 kullanarak gönder
  ResponseStatus rs = e32ttl.sendFixedMessage(0, 66, 23, &payload, sizeof(Payload));
  if (rs.code != 1) {
    Serial.print("LoRa send failed: ");
    Serial.println(rs.getResponseDescription());
  } else {
    Serial.print("Data sent successfully! Value: ");
    Serial.print(value, 3);
    Serial.println(" kg");
  }
}

void setup() {
  Serial.begin(9600);
  Serial.println("Load Sensor Router 109 - Sensor 1010 Starting...");
  Serial.println("===== AUTOMATIC LOAD CELL SYSTEM =====");
  Serial.println("Ready to measure any weight automatically");
  Serial.println("======================================");
  
  lcd.init();
  lcd.backlight();
  e32ttl.begin();

  // HX711 başlatma ve kalibrasyon
  scale.begin(DT_PIN, SCK_PIN);
  scale.set_scale(CALIBRATION_FACTOR);  // Kalibrasyon değeri
  
  Serial.println("İlk sıfırlama yapılıyor...");
  scale.tare(); // İlk sıfırlama
  delay(2000);   // 2 saniye bekle
  
  Serial.println("İkinci sıfırlama yapılıyor...");
  scale.tare(); // İkinci sıfırlama (emin olmak için)
  delay(1000);

  Serial.println("HX711 hazır. Tartı sıfırlandı.");
  
  // Test ölçümü
  float testWeight = scale.get_units(5);
  Serial.print("Test ölçümü: ");
  Serial.print(testWeight, 3);
  Serial.println(" kg");
  lcd.setCursor(0, 0);
  lcd.print("Router: 109");
  lcd.setCursor(0, 1);
  lcd.print("Sensor: 1010");
  lcd.setCursor(0, 2);
  lcd.print("Auto Load Cell");
  lcd.setCursor(0, 3);
  lcd.print("Ready to weigh");
  delay(3000);
  lcd.clear();

  lastSendTime = millis(); // ilk zaman
  lastTareTime = millis(); // ilk tare zamanı
  
  // Moving average filter başlatma
  for (int i = 0; i < FILTER_SIZE; i++) {
    weightHistory[i] = 0.0;
  }
}

void loop() {
  unsigned long currentMillis = millis();

  // Sürekli ağırlık okuma ve gösterme - daha fazla örnekleme
  float rawWeight = scale.get_units(10); // Ortalama 10 okuma al (daha stabil)
  
  // Moving Average Filter uygula
  weightHistory[filterIndex] = rawWeight;
  filterIndex = (filterIndex + 1) % FILTER_SIZE;
  
  float weight = 0;
  for (int i = 0; i < FILTER_SIZE; i++) {
    weight += weightHistory[i];
  }
  weight /= FILTER_SIZE; // Son 5 ölçümün ortalaması
  
  // Otomatik Re-Tare: Eğer negatif değer çok büyükse ve uzun süre geçmişse
  if (weight < -RETARE_THRESHOLD && (currentMillis - lastTareTime) > RETARE_INTERVAL) {
    Serial.println("AUTO RE-TARE: Negative drift detected, re-zeroing...");
    scale.tare();
    lastTareTime = currentMillis;
    delay(1000);
    // Filter'i sıfırla
    for (int i = 0; i < FILTER_SIZE; i++) {
      weightHistory[i] = 0.0;
    }
    weight = scale.get_units(10); // Yeniden oku
    Serial.print("After re-tare: ");
    Serial.print(weight, 3);
    Serial.println(" kg");
  }
  
  // Gelişmiş filtreleme: küçük değerleri sıfırla
  if (abs(weight) < ZERO_THRESHOLD) {
    weight = 0.0;
  }
  
  // DEBUG: Ham değerleri de göster
  long rawValue = scale.read();
  
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("R109-S1010");
  lcd.setCursor(0, 1);
  lcd.print("Agirlik: ");
  lcd.print(weight, 2);
  lcd.print("kg");
  
  Serial.print("Weight: ");
  Serial.print(weight, 3);
  Serial.print(" kg | Raw: ");
  Serial.print(rawWeight, 3);
  Serial.print(" | Avg of ");
  Serial.print(FILTER_SIZE);
  Serial.print(" | Stable: ");
  Serial.print(abs(weight) < ZERO_THRESHOLD ? "YES" : "NO");
  Serial.print(" | Drift: ");
  Serial.println(weight < -0.05 ? "HIGH" : "OK");

  // Stabilite kontrolü ve gönderim
  bool isStable = abs(weight - lastStableWeight) < STABILITY_THRESHOLD;
  
  if (!isStable) {
    stabilityStartTime = currentMillis;
    lastStableWeight = weight;
  }
  
  // LCD'de stabilite durumu göster
  lcd.setCursor(0, 2);
  if (isStable && (currentMillis - stabilityStartTime) > STABILITY_TIME) {
    lcd.print("STABLE - Ready");
  } else {
    lcd.print("Stabilizing...");
  }

  // 10 dakikada bir veri gönder
  if (currentMillis - lastSendTime >= SEND_INTERVAL) {
    lastSendTime = currentMillis;

    Serial.println("Sending data via LoRa...");
    lcd.setCursor(0, 3);
    lcd.print("Sending data...");
    
    sendData("WT", weight);  // Data key: WT = Weight
    
    delay(2000);
  }

  delay(1000); // 1 saniye bekle
}
