/*
BeeTwin Router 4 - MQ-2 Gaz Sensörü - Lightweight Version  
Router ID: 110, Sensor ID: 1009
LoRa_E32 Library + Binary Payload (RAM Optimized)
*/

#include <SoftwareSerial.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include "LoRa_E32.h"

#define MQ2_PIN                A2
#define ROUTER_ID              "110"
#define SENSOR_ID              "1009"
#define SEND_INTERVAL          600000UL  // 10 dakika (Router1&2 ile uyumlu)

LiquidCrystal_I2C lcd(0x27, 20, 4);
SoftwareSerial mySerial(10, 11); // RX, TX
LoRa_E32 e32ttl(&mySerial);

unsigned long lastSendTime = 0;
float R0 = 10000.0; // Sabit R0 değeri (kalibrasyondan sonra)

// Lightweight MQ-2 calculation function
float calculateGasPPM(int sensorValue, float A, float B) {
  float voltage = sensorValue * (5.0 / 1023.0);
  if(voltage <= 0.1) voltage = 0.1;
  
  float sensorResistance = (5.0 - voltage) / voltage * 1000;
  float ratio = sensorResistance / R0;
  
  if(ratio <= 0) ratio = 0.1;
  float ppm = pow((ratio / A), (1.0 / B));
  
  if(ppm < 0) ppm = 0;
  if(ppm > 1000) ppm = 1000;
  
  return ppm;
}

void sendData(const char* key, float value) {
  struct Payload {
    char router[4];
    char sensor[5];
    char dataKey[4];
    float dataValue;
  } payload;
  
  strncpy(payload.router, ROUTER_ID, sizeof(payload.router));
  strncpy(payload.sensor, SENSOR_ID, sizeof(payload.sensor));
  strncpy(payload.dataKey, key, sizeof(payload.dataKey));
  payload.dataValue = value;

  Serial.print("🚀 Sending to Coordinator Address=0x00, Channel=23: ");
  Serial.print("Router=");
  Serial.print(payload.router);
  Serial.print(", Sensor=");
  Serial.print(payload.sensor);
  Serial.print(", Key=");
  Serial.print(payload.dataKey);
  Serial.print(", Value=");
  Serial.println(payload.dataValue);

  // Router 4 FIXED mode! (Send to Coordinator address 0x22, Channel=23)
  ResponseStatus rs = e32ttl.sendFixedMessage(0, 34, 23, &payload, sizeof(payload));
  
  // Debug: Response status detayı
  Serial.print("🔍 LoRa Response: Code=");
  Serial.print(rs.code);
  Serial.print(", Description=");
  Serial.println(rs.getResponseDescription());
  
  if (rs.code != 1) {
    Serial.print("❌ Send failed for ");
    Serial.print(key);
    Serial.print(": ");
    Serial.println(rs.getResponseDescription());
  } else {
    Serial.print("✅ Sent: Router=110, Sensor=1009, ");
    Serial.print(key);
    Serial.print("=");
    Serial.println(value, 2);
  }
  Serial.println("---");
}

void setup() {
  Serial.begin(9600);
  Serial.println("🚀 BeeTwin Router 4 (Lightweight) Başlatılıyor...");
  
  lcd.init();
  lcd.backlight();
  e32ttl.begin();

  // LoRa E32 Configuration - FIXED mode for sendFixedMessage
  ResponseStructContainer c;
  c = e32ttl.getConfiguration();
  Configuration configuration = *(Configuration*) c.data;
  
  configuration.ADDL = 0x3A;    // Router4 address - 58 (decimal) = 0x3A (hex)
  configuration.ADDH = 0x00;    // High address
  configuration.CHAN = 23;      // Channel = 23
  configuration.OPTION.fixedTransmission = FT_FIXED_TRANSMISSION;  // FIXED mode!
  configuration.OPTION.wirelessWakeupTime = WAKE_UP_250;
  configuration.OPTION.fec = FEC_1_ON;
  configuration.OPTION.ioDriveMode = IO_D_MODE_PUSH_PULLS_PULL_UPS;
  configuration.OPTION.transmissionPower = POWER_20;
  
  e32ttl.setConfiguration(configuration, WRITE_CFG_PWR_DWN_SAVE);
  c.close();
  
  Serial.println("📡 LoRa Config: FIXED mode, Send to Coordinator Address=34, Channel=23");
  
  // LoRa test - configuration okuma
  ResponseStructContainer c2 = e32ttl.getConfiguration();
  Configuration currentConfig = *(Configuration*) c2.data;
  Serial.print("🔧 Current Config: ADDL=0x");
  Serial.print(currentConfig.ADDL, HEX);
  Serial.print(", ADDH=0x");
  Serial.print(currentConfig.ADDH, HEX);
  Serial.print(", CHAN=");
  Serial.println(currentConfig.CHAN);
  c2.close();

  // Başlangıç Ekranı
  lcd.setCursor(0, 0);
  lcd.print("BeeTwin Router 4");
  lcd.setCursor(0, 1);
  lcd.print("ID:110 SEN:1009");
  lcd.setCursor(0, 2);
  lcd.print("MQ-2 Gaz Sensoru");
  lcd.setCursor(0, 3);
  lcd.print("Isiniyor...");

  // Basit MQ-2 ısınma
  Serial.println("🔥 MQ-2 sensörü ısınıyor...");
  for(int i = 10; i > 0; i--) {
    lcd.setCursor(12, 3);
    lcd.print(i);
    lcd.print("s ");
    delay(1000);
  }

  // Basit R0 kalibrasyonu
  Serial.print("🔧 R0 Calibrating");
  float totalR0 = 0;
  for(int i = 0; i < 5; i++) {
    int sensorValue = analogRead(MQ2_PIN);
    float voltage = sensorValue * (5.0 / 1023.0);
    float resistance = (5.0 - voltage) / voltage * 1000;
    totalR0 += resistance / 9.83; // RatioMQ2CleanAir
    Serial.print(".");
    delay(200);
  }
  R0 = totalR0 / 5.0;
  Serial.println(" done!");
  Serial.print("✅ R0 Calibrated: ");
  Serial.println(R0);

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("ROUTER 4 - MQ2 GAS");
  lcd.setCursor(0, 1);
  lcd.print("Sistem Hazir!");
  delay(2000);

  Serial.println("✅ Router 4 Ready! First send in 10 seconds...");
  lastSendTime = millis() + 5000; // 5 saniye gecikme ekle
}

void loop() {
  unsigned long currentMillis = millis();

  // LCD'de geriye sayım göster
  unsigned long timeRemaining = SEND_INTERVAL - (currentMillis - lastSendTime);
  if (timeRemaining > SEND_INTERVAL) timeRemaining = 0;
  
  lcd.setCursor(0, 1);
  lcd.print("Next: ");
  lcd.print(timeRemaining / 1000);
  lcd.print(" sec    ");

  if (currentMillis - lastSendTime >= SEND_INTERVAL) {
    lastSendTime = currentMillis;

    Serial.println("\n🔍 MQ-2 Gaz Verileri Okunuyor ve Gönderiliyor...");
    lcd.setCursor(0, 0);
    lcd.print("GONDERIM YAPILIYOR..");

    int sensorValue = analogRead(MQ2_PIN);

    // H2 - Hidrojen
    float h2 = calculateGasPPM(sensorValue, 987.99, -2.162);
    lcd.setCursor(0, 2);
    lcd.print("H2:");
    lcd.print(h2, 1);
    Serial.print("  H2: ");
    Serial.print(h2, 2);
    Serial.println(" ppm");
    sendData("HC", h2);
    delay(500);

    // LPG
    float lpg = calculateGasPPM(sensorValue, 574.25, -2.222);
    lcd.setCursor(10, 2);
    lcd.print("LPG:");
    lcd.print(lpg, 1);
    Serial.print("  LPG: ");
    Serial.print(lpg, 2);
    Serial.println(" ppm");
    sendData("LC", lpg);
    delay(500);

    // CO - Karbon Monoksit  
    float co = calculateGasPPM(sensorValue, 36974, -3.109);
    lcd.setCursor(0, 3);
    lcd.print("CO:");
    lcd.print(co, 1);
    Serial.print("  CO: ");
    Serial.print(co, 2);
    Serial.println(" ppm");
    sendData("CC", co);
    delay(500);

    // Alcohol
    float alc = calculateGasPPM(sensorValue, 3616.1, -2.675);
    lcd.setCursor(8, 3);
    lcd.print("Al:");
    lcd.print(alc, 1);
    Serial.print("  Alcohol: ");
    Serial.print(alc, 2);
    Serial.println(" ppm");
    sendData("AC", alc);
    delay(500);

    // Propane
    float pro = calculateGasPPM(sensorValue, 658.71, -2.168);
    lcd.setCursor(16, 3);
    lcd.print("P:");
    lcd.print(pro, 1);
    Serial.print("  Propane: ");
    Serial.print(pro, 2);
    Serial.println(" ppm");
    sendData("PC", pro);
    delay(500);

    lcd.setCursor(0, 0);
    lcd.print("ROUTER 4 - MQ2 GAS ");
    Serial.println("✅ Tüm gaz verileri gönderildi! Sonraki gönderim: 10 saniye sonra");
    delay(2000);
  }

  delay(1000);
}
