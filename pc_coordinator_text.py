"""
BeeTwin PC Coordinator - Text Format Parser
Router'lardan LoRa E32 ile TEXT veri alır ve backend'e gönderir
"""

import serial
import serial.tools.list_ports
import requests
from datetime import datetime
import time
import re

# Configuration
BACKEND_URL = 'http://localhost:5000/api/lora/data'

# Router data collection - Dinamik yapı (artık manuel router'lar için)
# Cache sistemi artık sadece gelen verileri geçici tutmak için kullanılacak
router_data_cache = {}

def add_router_to_cache(router_id, sensor_id=None):
    """Yeni router'ı cache'e ekle"""
    if router_id not in router_data_cache:
        router_data_cache[router_id] = {
            'sensor_id': sensor_id,
            'data': {},
            'last_update': None
        }
        print(f"📝 Router {router_id} cache'e eklendi (Sensor ID: {sensor_id})")

# Bu fonksiyon silindi - send_to_backend içindeki update_router_cache kullanılacak

def find_serial_port():
    """Mevcut COM portlarını tara ve LoRa modülünü bul"""
    ports = serial.tools.list_ports.comports()
    
    print("🔍 COM Port Taraması:")
    for i, port in enumerate(ports, 1):
        print(f"  {i}. {port.device} - {port.description}")
        
    if not ports:
        print("❌ Hiç COM port bulunamadı!")
        print("💡 LoRa E32 modülünüzün bilgisayara bağlı olduğundan emin olun")
        return None
    
    # Manuel port seçimi
    while True:
        try:
            choice = input(f"\nHangi portu kullanmak istiyorsunuz? (1-{len(ports)}): ")
            port_index = int(choice) - 1
            if 0 <= port_index < len(ports):
                selected_port = ports[port_index].device
                print(f"📡 Seçilen: {selected_port} - {ports[port_index].description}")
                return selected_port
            else:
                print(f"❌ Geçersiz seçim. 1-{len(ports)} arası bir sayı girin.")
        except ValueError:
            print("❌ Geçersiz giriş. Lütfen bir sayı girin.")
        except KeyboardInterrupt:
            print("\n❌ İptal edildi.")
            return None

def parse_text_data(line):
    """Text formatındaki veriyi parse et: RID:107; SID:1013; WT: 25.83"""
    try:
        # Eğer mesajda "RID:" var ise, RID:'dan başlayan kısmı al
        if 'RID:' in line and 'SID:' in line:
            # "📡 Gönderildi: RID:110; SID:1009; HC: 59.69" → "RID:110; SID:1009; HC: 59.69"
            rid_start = line.find('RID:')
            if rid_start != -1:
                data_line = line[rid_start:]  # "RID:110; SID:1009; HC: 59.69"
            else:
                data_line = line
            
            parts = data_line.strip().split(';')
            
            # RID kısmını parse et
            rid_part = parts[0].strip()  # "RID:110"
            router_id = rid_part.split(':')[1].strip()  # "110"
            
            # SID kısmını parse et  
            sid_part = parts[1].strip()  # " SID:1009"
            sensor_id = sid_part.split(':')[1].strip()  # "1009"
            
            # Data kısmını parse et
            data_part = parts[2].strip()  # " HC: 59.69"
            data_split = data_part.split(':')
            data_key = data_split[0].strip()  # "HC"
            data_value = float(data_split[1].strip())  # 59.69
            
            print(f"🔍 Parse Success: Router={router_id}, Sensor={sensor_id}, {data_key}={data_value}")
            
            return {
                'router': router_id,
                'sensor': sensor_id,
                'data_key': data_key,
                'data_value': data_value
            }
    except Exception as e:
        print(f"❌ Text parse hatası: {e}")
        print(f"   Line: {line}")
        print(f"   Parts: {parts if 'parts' in locals() else 'N/A'}")
    return None

def parse_binary_payload(data):
    """Router 110 için binary payload parse et (Arduino struct Payload formatı)"""
    try:
        import struct
        
        # Arduino Payload struct'ı: 
        # char router[4], char sensor[5], char dataKey[4], float dataValue
        # Toplam: 4 + 5 + 4 + 4 = 17 byte
        if len(data) >= 17:
            # Struct formatı: 4s 5s 4s f (s=string, f=float)
            router_bytes, sensor_bytes, key_bytes, value = struct.unpack('4s5s4sf', data[:17])
            
            # Null karakterleri temizle
            router_id = router_bytes.decode('ascii').rstrip('\x00')
            sensor_id = sensor_bytes.decode('ascii').rstrip('\x00')
            data_key = key_bytes.decode('ascii').rstrip('\x00')
            
            print(f"🔍 Binary Parse: Router={router_id}, Sensor={sensor_id}, Key={data_key}, Value={value:.2f}")
            
            return {
                'router': router_id,
                'sensor': sensor_id, 
                'data_key': data_key,
                'data_value': value
            }
    except Exception as e:
        print(f"❌ Binary parse hatası: {e}")
        print(f"   Data length: {len(data)} bytes")
    return None

def update_router_cache(payload):
    """Router verisini cache'e ekle ve güncel durumu göster - Dinamik yapı"""
    router_id = payload['router']
    data_key = payload['data_key']
    value = payload['data_value']
    
    # Cache'i güncelle - router yoksa oluştur
    if router_id not in router_data_cache:
        router_data_cache[router_id] = {'last_update': None}
    
    # Data key mapping - Router-specific mapping
    cache_mapping = {
        # Router 107 (BME280)
        'WT': 'temperature',
        'PR': 'pressure', 
        'AL': 'altitude',
        'WH': 'humidity',
        # Router 108 (MICS-4514)
        'CO': 'co',
        'NO': 'no',
        # Router 109 (HX711 Load Cell) - WC = Weight!
        'WC': 'weight',        # 🎯 Router 109: WC → weight (Dashboard için)
        # Router 110 (MQ-2 Gaz Sensörü)
        'HC': 'hydrogen',      # H2 - Hidrojen
        'LC': 'lpg',          # LPG - Sıvılaştırılmış Petrol Gazı  
        'CC': 'carbon_monoxide', # CO - Karbon Monoksit
        'AC': 'alcohol',      # Alkol
        'PC': 'propane',      # Propan
        # Generic mappings
        'WG': 'weight',
        'VB': 'vibration',
        'SD': 'sound',
        'LT': 'light',
        'UV': 'uv',
        'PH': 'ph',
        'MS': 'moisture'
    }
    
    cache_key = cache_mapping.get(data_key, data_key.lower())
    router_data_cache[router_id][cache_key] = value
    router_data_cache[router_id]['last_update'] = datetime.now()
    
    # Güncel durumu göster
    print(f"📥 Router {router_id}: {data_key} = {value:.2f} → {cache_key}")

def send_to_backend(payload):
    """Gelen veriyi anında backend'e uygun formatta gönder"""
    router_id = payload['router']
    sensor_id = payload['sensor']
    data_key = payload['data_key']
    value = payload['data_value']
    device_id = f"BT{router_id}"
    
    # Router cache'ini güncelle
    update_router_cache(payload)
    
    # 🔥 ROUTER 110 ÖZEL İŞLEMİ: Multi-gas sensör için batch gönderim
    if router_id == '110':
        # MQ2 multi-gas sensör için 5 gaz değerinin toplanmasını bekle
        mq2_gases = ['hydrogen', 'lpg', 'carbon_monoxide', 'alcohol', 'propane']
        current_cache = router_data_cache.get(router_id, {})
        
        # Kaç gaz değeri toplandı?
        collected_gases = {k: v for k, v in current_cache.items() if k in mq2_gases and v is not None}
        
        print(f"🔥 Router 110 MQ2 Status: {len(collected_gases)}/5 gases collected")
        print(f"   Collected: {list(collected_gases.keys())}")
        
        # Eğer 5 gaz da toplandıysa, tek batch POST gönder
        if len(collected_gases) >= 5:
            print(f"✅ Router 110: All 5 gases ready, sending batch POST...")
            
            api_data = {
                "deviceId": device_id,
                "routerId": router_id,
                "sensorId": sensor_id,
                "batteryLevel": 85,
                "signalStrength": -65,
                "timestamp": datetime.now().isoformat(),
                "sensorData": collected_gases  # 🔥 Tüm gazları tek seferde gönder
            }
            
            print(f"📤 Router 110 Batch POST: {collected_gases}")
            
            try:
                response = requests.post(
                    BACKEND_URL, 
                    json=api_data, 
                    headers={'Content-Type': 'application/json'},
                    timeout=10
                )
                
                if response.status_code == 200:
                    print(f"✅ Router 110 batch verisi backend'e başarıyla gönderildi!")
                    # Cache'i temizle
                    for gas in mq2_gases:
                        if gas in router_data_cache[router_id]:
                            router_data_cache[router_id][gas] = None
                else:
                    print(f"⚠️ Router 110 Backend hata: HTTP {response.status_code}")
                    
            except Exception as e:
                print(f"❌ Router 110 Backend gönderim hatası: {e}")
                
            return  # Batch gönderim yaptık, normal gönderime gerek yok
        else:
            print(f"⏳ Router 110: Waiting for more gases... ({len(collected_gases)}/5)")
            return  # Henüz tüm gazlar toplanmadı, bekle
    
    # Backend API formatı - Router ve Sensor ID ayrı ayrı gönder
    api_data = {
        "deviceId": device_id,
        "routerId": router_id,      # ⭐ Router ID ayrı
        "sensorId": sensor_id,      # ⭐ Sensor ID ayrı  
        "batteryLevel": 85,
        "signalStrength": -65,
        "timestamp": datetime.now().isoformat(),
        "sensorData": {}
    }
    
    # Dinamik veri mapping - Router-specific mapping ile tutarlı
    data_mapping = {
        # Router 107 (BME280) - Çevresel sensörler
        "WT": "temperature",    # Weather Temperature
        "WH": "humidity",       # Weather Humidity
        "PR": "pressure",       # Pressure (Router 107 için!)
        "AL": "altitude",       # Altitude
        
        # Router 108 (MICS-4514) - Gaz sensörleri  
        "CO": "co",            # Carbon Monoxide
        "NO": "no2",           # Nitrogen Dioxide
        "GS": "gas_level",
        "LPG": "lpg_level",
        
        # Router 109 (HX711 Load Cell) - Ağırlık sensörü
        "WC": "weight",         # Weight Cell - Router 109 HX711 Load Cell
        "WG": "weight",
        
        # Router 110 (MQ-2) - Multi-gas sensörü
        "HC": "hydrogen",       # Hydrogen
        "LC": "lpg",           # LPG
        "CC": "carbon_monoxide", # Carbon Monoxide  
        "AC": "alcohol",       # Alcohol
        "PC": "propane",       # Propane (Router 110 için!)
        
        # Diğer sensörler
        "VB": "vibration",
        "SD": "sound",
        
        # Işık sensörleri
        "LT": "light",
        "UV": "uv",
        
        # Toprak sensörleri
        "PH": "ph",
        "MS": "moisture"
    }
    
    # Veri anahtarını backend parametresine çevir
    backend_key = data_mapping.get(data_key, data_key.lower())
    api_data["sensorData"][backend_key] = value
    
    print(f"📤 Backend'e gönderiliyor: {device_id} (R:{router_id}/S:{sensor_id}) - {data_key} → {backend_key} = {value}")
    
    # Backend'e gönder
    try:
        print(f"📤 Backend'e gönderiliyor: {device_id} (R:{router_id}/S:{sensor_id}) - {data_key}")
        print(f"🔍 API Data: {api_data}")  # Debug için API data'yı göster
        response = requests.post(
            BACKEND_URL, 
            json=api_data, 
            headers={'Content-Type': 'application/json'},
            timeout=10
        )
        
        if response.status_code == 200:
            print(f"✅ {device_id} {data_key} verisi backend'e başarıyla gönderildi!")
        else:
            print(f"⚠️ Backend hata: HTTP {response.status_code}")
            print(f"   Response: {response.text}")
            print(f"   Sent Data: {api_data}")  # Hata durumunda gönderilen veriyi göster
            
    except requests.exceptions.Timeout:
        print(f"⏰ Backend timeout: {device_id} {data_key}")
    except requests.exceptions.ConnectionError:
        print(f"🔌 Backend bağlantı hatası: {device_id} {data_key}")
    except Exception as e:
        print(f"❌ Backend gönderim hatası: {e}")

def check_backend_connection():
    """Backend sunucusunun çalışıp çalışmadığını kontrol et"""
    try:
        response = requests.get('http://localhost:5000/api/health', timeout=5)
        if response.status_code == 200:
            print("✅ Backend sunucusu çalışıyor")
            return True
    except:
        pass
    
    print("❌ Backend sunucusuna erişilemiyor")
    print("💡 Backend'i başlatmak için: cd backend && npm start")
    return False

def main():
    """Ana coordinator fonksiyonu - Text format veri işleme"""
    print("🐝 BeeTwin PC Coordinator - Text Format")
    print("=" * 70)
    print("📡 Router'lardan text format veri alır ve backend'e gönderir")
    print("📝 Format: RID:107; SID:1013; WT: 25.83")
    print("🔧 Improved Hardware Matching - Unique Router/Sensor IDs")
    print("=" * 70)
    
    # Backend bağlantısını kontrol et
    print("\n🔍 Backend sunucu kontrolü...")
    backend_available = check_backend_connection()
    
    if not backend_available:
        choice = input("\nBackend çalışmıyor. Devam etmek istiyor musunuz? (y/n): ")
        if choice.lower() != 'y':
            return
    
    # Serial port bul ve bağlan
    print("\n🔌 Serial bağlantısı kuruluyor...")
    port = find_serial_port()
    if not port:
        return
    
    try:
        ser = serial.Serial(port, 9600, timeout=1)
        time.sleep(2)
        print(f"✅ Serial porta başarıyla bağlanıldı: {port}")
        print("\n👂 Text verilerini dinlemeye başlıyor...")
        print("💡 Çıkmak için Ctrl+C tuşlayın\n")
        
        packet_count = 0
        
        while True:
            try:
                if ser.in_waiting > 0:
                    try:
                        # Try to read as text first
                        line = ser.readline().decode('utf-8', errors='ignore').strip()
                        
                        if line:
                            print(f"📝 Text: {line}")
                            
                            # "Coordinator ready..." mesajını atla
                            if "Coordinator ready" in line:
                                continue
                                
                            # Text veriyi parse et
                            payload = parse_text_data(line)
                            if payload:
                                packet_count += 1
                                print(f"📦 Paket #{packet_count} - {datetime.now().strftime('%H:%M:%S')}")
                                
                                # Cache'i güncelle
                                update_router_cache(payload)
                                
                                # Backend'e gönder (Improved hardware matching ile)
                                send_to_backend(payload)
                                
                                print("-" * 60)
                                
                    except UnicodeDecodeError:
                        # If text decode fails, try binary
                        try:
                            binary_data = ser.read(ser.in_waiting)
                            print(f"📦 Binary data received: {len(binary_data)} bytes")
                            
                            # Parse binary payload
                            payload = parse_binary_payload(binary_data)
                            if payload:
                                packet_count += 1
                                print(f"📦 Binary Paket #{packet_count} - {datetime.now().strftime('%H:%M:%S')}")
                                
                                # Cache'i güncelle
                                update_router_cache(payload)
                                
                                # Backend'e gönder
                                send_to_backend(payload)
                                
                                print("-" * 60)
                        except Exception as binary_error:
                            print(f"❌ Binary parse error: {binary_error}")
                    
                    except Exception as text_error:
                        print(f"❌ Text parse error: {text_error}")
                
                time.sleep(0.1)
                
            except KeyboardInterrupt:
                print("\n\n🛑 Coordinator durduruluyor...")
                break
            except Exception as e:
                print(f"❌ Hata: {e}")
                time.sleep(1)
                
    except serial.SerialException as e:
        print(f"❌ Serial port hatası: {e}")
    except Exception as e:
        print(f"❌ Beklenmeyen hata: {e}")
    finally:
        if 'ser' in locals() and ser.is_open:
            ser.close()
        print("👋 Coordinator kapatıldı!")

if __name__ == "__main__":
    main()
