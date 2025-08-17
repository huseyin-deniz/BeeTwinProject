/*
 * BeeTwin Unified Arduino Coordinator - CLEAN VERSION
 * Router 107 (BME280), Router 108 (MICS-4514) 
 * 2 router'dan veri alır ve PC Coordinator'a text format gönderir
 */

#include "LoRa_E32.h"
#include <SoftwareSerial.h>

SoftwareSerial mySerial(10, 11); // RX, TX

/*
   Pinler     Arduino Nano    Lora E32 433T20d
               11              3 (TX)
               10              4 (RX)
*/

LoRa_E32 e32ttl(&mySerial);

// Test sinyali için
struct Signal {
  char type[15] = "INTALA LAB";
  byte temp[4];
} data;

// Gelen veri için payload struct
struct Payload {
  char router[4];
  char sensor[5];
  char dataKey[4];
  float dataValue;
} payload;

// Router bilgileri
struct RouterInfo {
  String id;
  String name;
  String sensorType;
  bool isActive;
  unsigned long lastSeen;
};

// Router kayıtları (sadece çalışan 2 router)
RouterInfo routers[2] = {
  {"107", "BME280-Router", "Environment", false, 0},
  {"108", "MICS-Router", "AirQuality", false, 0}
};

void setup() {
  Serial.begin(9600);
  e32ttl.begin();
  delay(500);
  
  // LoRa E32 configuration - Original working config
  ResponseStructContainer c;
  c = e32ttl.getConfiguration();
  Configuration configuration = *(Configuration*) c.data;
  
  configuration.ADDL = 34;       // Coordinator address (CORRECT!)
  configuration.ADDH = 0;        // 
  configuration.CHAN = 23;       // Channel = 23
  configuration.OPTION.fixedTransmission = FT_TRANSPARENT_TRANSMISSION;
  configuration.OPTION.wirelessWakeupTime = WAKE_UP_250;
  configuration.OPTION.fec = FEC_1_ON;
  configuration.OPTION.ioDriveMode = IO_D_MODE_PUSH_PULLS_PULL_UPS;
  configuration.OPTION.transmissionPower = POWER_20;
  
  // Write configuration
  e32ttl.setConfiguration(configuration, WRITE_CFG_PWR_DWN_SAVE);
  c.close();
  
  Serial.println("🎯 BeeTwin Coordinator - CLEAN VERSION");
  Serial.println("📡 LoRa Configuration: Address=34, Channel=23");
  Serial.println("📡 Active Routers:");
  Serial.println("   • Router 107 (BME280) - Sıcaklık, Nem, Basınç");
  Serial.println("   • Router 108 (MICS-4514) - CO, NO2 Gazları");
  Serial.println("👂 Listening for data...");
  Serial.println();
}

void loop() {
  // Gelen mesajları okuma
  if (e32ttl.available() > 1) {
    ResponseStructContainer rsc = e32ttl.receiveMessage(sizeof(Payload));
    
    if (rsc.status.code == 1) { // Başarılı mesaj alındı
      Payload receivedData = *(Payload*) rsc.data;

      // Router ID'sini temizle
      String routerId = String(receivedData.router);
      routerId.trim();
      
      // Sensor ID'sini temizle
      String sensorId = String(receivedData.sensor);
      sensorId.trim();
      
      // Data key'ini temizle
      String dataKey = String(receivedData.dataKey);
      dataKey.trim();
      
      // Data value
      float dataValue = receivedData.dataValue;

      // Router'ı güncelle
      updateRouterStatus(routerId);

      // Backend ile uyumlu format (PC Coordinator bekliyor)
      String formattedData = "RID:" + routerId + "; SID:" + sensorId + "; " + dataKey + ": " + String(dataValue, 2);
      
      // Router tipine göre mesaj formatı
      String routerName = getRouterName(routerId);
      
      // Coordinator ekranında göster
      Serial.print("📥 " + routerName + " Verisi: ");
      Serial.println(formattedData);
      
      // Backend'e gönderebilmek için hazır format
      Serial.print("🔄 Backend Format: ");
      Serial.println(formattedData);

      // Debug bilgisi
      Serial.println("   Router: " + routerId + " | Sensor: " + sensorId + " | " + dataKey + " = " + String(dataValue, 2));
      Serial.println();
    }
    
    rsc.close();
  }

  // Periyodik durum raporu (her 30 saniyede)
  static unsigned long lastStatusReport = 0;
  if (millis() - lastStatusReport > 30000) {
    printSystemStatus();
    lastStatusReport = millis();
  }
  
  delay(100); // CPU'yu rahatlatmak için
}

void updateRouterStatus(String routerId) {
  for (int i = 0; i < 2; i++) {
    if (routers[i].id == routerId) {
      routers[i].isActive = true;
      routers[i].lastSeen = millis();
      break;
    }
  }
}

String getRouterName(String routerId) {
  for (int i = 0; i < 2; i++) {
    if (routers[i].id == routerId) {
      return routers[i].name;
    }
  }
  return "Unknown Router";
}

void printSystemStatus() {
  Serial.println("📊 === SYSTEM STATUS REPORT ===");
  
  int activeCount = 0;
  for (int i = 0; i < 2; i++) {
    Serial.print("Router " + routers[i].id + " (" + routers[i].sensorType + "): ");
    
    unsigned long timeSinceLastSeen = millis() - routers[i].lastSeen;
    
    if (routers[i].isActive && timeSinceLastSeen < 60000) { // 1 dakikadan az
      Serial.println("🟢 ACTIVE");
      activeCount++;
    } else if (routers[i].isActive && timeSinceLastSeen < 300000) { // 5 dakikadan az
      Serial.println("🟡 WARNING (Last seen: " + String(timeSinceLastSeen/1000) + "s ago)");
    } else {
      Serial.println("🔴 OFFLINE");
    }
  }
  
  Serial.println("Active Routers: " + String(activeCount) + "/2");
  Serial.println("System Uptime: " + String(millis()/1000) + " seconds");
  Serial.println("================================");
  Serial.println();
}
