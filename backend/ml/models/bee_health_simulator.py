import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingRegressor
from sklearn.preprocessing import StandardScaler
import joblib
import json
import os
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings('ignore')

class BeeColonyHealthSimulator:
    def __init__(self, model_path='health_models/'):
        self.model_path = model_path
        self.health_model = None
        self.activity_model = None
        self.scaler = StandardScaler()
        
        # Kovan sağlık parametreleri
        self.optimal_ranges = {
            'temperature': {'min': 34, 'max': 36, 'critical_low': 25, 'critical_high': 40},
            'humidity': {'min': 45, 'max': 65, 'critical_low': 30, 'critical_high': 80},
            'weight': {'stable_change': 0.5, 'critical_loss': 2.0, 'honey_gain': 1.0},
            'pressure': {'min': 1000, 'max': 1025, 'critical_low': 990, 'critical_high': 1035}
        }
        
        # Sağlık skorları
        self.health_categories = {
            'excellent': {'score': 90, 'color': '🟢', 'desc': 'Mükemmel durumda'},
            'good': {'score': 75, 'color': '🟡', 'desc': 'İyi durumda'},
            'warning': {'score': 50, 'color': '🟠', 'desc': 'Dikkat gerekli'},
            'critical': {'score': 25, 'color': '🔴', 'desc': 'Kritik durum'},
            'emergency': {'score': 10, 'color': '🆘', 'desc': 'Acil müdahale'}
        }
        
        # Aktivite seviyeleri
        self.activity_levels = {
            'very_high': {'score': 95, 'desc': 'Çok yüksek aktivite'},
            'high': {'score': 80, 'desc': 'Yüksek aktivite'},
            'normal': {'score': 60, 'desc': 'Normal aktivite'},
            'low': {'score': 40, 'desc': 'Düşük aktivite'},
            'very_low': {'score': 20, 'desc': 'Çok düşük aktivite'}
        }
        
        # Modelleri yükle (varsa)
        self.load_models()
    
    def calculate_environmental_score(self, sensor_data):
        """Çevresel koşullar skorunu hesapla"""
        scores = {}
        
        # Sıcaklık skoru
        temp = sensor_data.get('temperature', 25)
        if self.optimal_ranges['temperature']['min'] <= temp <= self.optimal_ranges['temperature']['max']:
            scores['temperature'] = 100
        elif temp < self.optimal_ranges['temperature']['critical_low'] or temp > self.optimal_ranges['temperature']['critical_high']:
            scores['temperature'] = 0
        else:
            # Doğrusal azalma
            if temp < self.optimal_ranges['temperature']['min']:
                scores['temperature'] = max(0, 100 * (temp - self.optimal_ranges['temperature']['critical_low']) / 
                                          (self.optimal_ranges['temperature']['min'] - self.optimal_ranges['temperature']['critical_low']))
            else:
                scores['temperature'] = max(0, 100 * (self.optimal_ranges['temperature']['critical_high'] - temp) / 
                                          (self.optimal_ranges['temperature']['critical_high'] - self.optimal_ranges['temperature']['max']))
        
        # Nem skoru
        humidity = sensor_data.get('humidity', 50)
        if self.optimal_ranges['humidity']['min'] <= humidity <= self.optimal_ranges['humidity']['max']:
            scores['humidity'] = 100
        elif humidity < self.optimal_ranges['humidity']['critical_low'] or humidity > self.optimal_ranges['humidity']['critical_high']:
            scores['humidity'] = 0
        else:
            if humidity < self.optimal_ranges['humidity']['min']:
                scores['humidity'] = max(0, 100 * (humidity - self.optimal_ranges['humidity']['critical_low']) / 
                                       (self.optimal_ranges['humidity']['min'] - self.optimal_ranges['humidity']['critical_low']))
            else:
                scores['humidity'] = max(0, 100 * (self.optimal_ranges['humidity']['critical_high'] - humidity) / 
                                       (self.optimal_ranges['humidity']['critical_high'] - self.optimal_ranges['humidity']['max']))
        
        # Basınç skoru
        pressure = sensor_data.get('pressure', 1013)
        if self.optimal_ranges['pressure']['min'] <= pressure <= self.optimal_ranges['pressure']['max']:
            scores['pressure'] = 100
        else:
            scores['pressure'] = max(0, 50)  # Basınç daha az kritik
        
        return scores
    
    def calculate_weight_trend_score(self, weight_history):
        """Ağırlık trend skorunu hesapla"""
        if len(weight_history) < 7:  # En az 1 haftalık veri
            return 50  # Neutral skor
        
        # Son haftalık trend
        recent_weights = weight_history[-7:]
        weight_change = recent_weights[-1] - recent_weights[0]
        daily_change = weight_change / 7
        
        if daily_change > self.optimal_ranges['weight']['honey_gain']:
            return 100  # Bal kazanımı - mükemmel
        elif daily_change > 0:
            return 80   # Pozitif artış
        elif abs(daily_change) <= self.optimal_ranges['weight']['stable_change']:
            return 70   # Stabil
        elif abs(daily_change) <= self.optimal_ranges['weight']['critical_loss']:
            return 40   # Hafif kayıp
        else:
            return 10   # Kritik kayıp
    
    def detect_gas_anomalies(self, sensor_data):
        """Gaz seviye anomalilerini tespit et"""
        gas_score = 100
        alerts = []
        
        # CO seviyesi
        co_level = sensor_data.get('co', 0)
        if co_level > 50:
            gas_score -= 30
            alerts.append(f"🌫️ Yüksek CO seviyesi: {co_level}")
        
        # Hidrojen seviyesi
        hydrogen = sensor_data.get('hydrogen', 0)
        if hydrogen > 5:
            gas_score -= 20
            alerts.append(f"💨 Yüksek hidrojen: {hydrogen}")
        
        # LPG seviyesi
        lpg = sensor_data.get('lpg', 0)
        if lpg > 3:
            gas_score -= 25
            alerts.append(f"⛽ LPG tespit edildi: {lpg}")
        
        return max(0, gas_score), alerts
    
    def calculate_bee_activity_score(self, sensor_data, historical_data=None):
        """Arı aktivite skorunu hesapla"""
        activity_indicators = {}
        
        # Sıcaklık değişimi (arı aktivitesi göstergesi)
        temp = sensor_data.get('temperature', 25)
        if historical_data and len(historical_data) > 6:
            temp_variance = np.var(historical_data['temperature'].tail(6))
            if temp_variance > 2:
                activity_indicators['temperature_variance'] = 80  # Yüksek aktivite
            elif temp_variance > 0.5:
                activity_indicators['temperature_variance'] = 60  # Normal
            else:
                activity_indicators['temperature_variance'] = 30  # Düşük
        else:
            activity_indicators['temperature_variance'] = 50
        
        # Nem değişimi
        humidity = sensor_data.get('humidity', 50)
        if historical_data and len(historical_data) > 6:
            humidity_variance = np.var(historical_data['humidity'].tail(6))
            if humidity_variance > 5:
                activity_indicators['humidity_variance'] = 70
            else:
                activity_indicators['humidity_variance'] = 50
        else:
            activity_indicators['humidity_variance'] = 50
        
        # Ağırlık değişimi (arıların giriş-çıkışı)
        if historical_data and len(historical_data) > 12:
            weight_changes = historical_data['weight'].diff().tail(12)
            weight_activity = np.sum(np.abs(weight_changes))
            if weight_activity > 1.0:
                activity_indicators['weight_activity'] = 85
            elif weight_activity > 0.3:
                activity_indicators['weight_activity'] = 65
            else:
                activity_indicators['weight_activity'] = 35
        else:
            activity_indicators['weight_activity'] = 50
        
        # Ortalama aktivite skoru
        activity_score = np.mean(list(activity_indicators.values()))
        
        return activity_score, activity_indicators
    
    def generate_health_report(self, current_data, historical_data=None):
        """Kapsamlı sağlık raporu oluştur"""
        report = {
            'timestamp': datetime.now().isoformat(),
            'overall_health': {},
            'environmental': {},
            'weight_trend': {},
            'gas_analysis': {},
            'activity_analysis': {},
            'recommendations': [],
            'alerts': []
        }
        
        # Çevresel skorlar
        env_scores = self.calculate_environmental_score(current_data)
        report['environmental'] = env_scores
        
        # Ağırlık trendi
        if historical_data is not None and 'weight' in historical_data.columns:
            weight_score = self.calculate_weight_trend_score(historical_data['weight'].values)
            report['weight_trend'] = {
                'score': weight_score,
                'current_weight': current_data.get('weight', 0),
                'trend': 'positive' if weight_score > 70 else 'negative' if weight_score < 40 else 'stable'
            }
        else:
            report['weight_trend'] = {'score': 50, 'trend': 'unknown'}
        
        # Gaz analizi
        gas_score, gas_alerts = self.detect_gas_anomalies(current_data)
        report['gas_analysis'] = {'score': gas_score, 'alerts': gas_alerts}
        report['alerts'].extend(gas_alerts)
        
        # Aktivite analizi
        activity_score, activity_indicators = self.calculate_bee_activity_score(current_data, historical_data)
        report['activity_analysis'] = {
            'score': activity_score,
            'indicators': activity_indicators,
            'level': self.get_activity_level(activity_score)
        }
        
        # Genel sağlık skoru
        overall_score = np.mean([
            np.mean(list(env_scores.values())),
            report['weight_trend']['score'],
            gas_score,
            activity_score
        ])
        
        health_category = self.get_health_category(overall_score)
        report['overall_health'] = {
            'score': round(overall_score, 1),
            'category': health_category,
            'status': self.health_categories[health_category]
        }
        
        # Öneriler oluştur
        report['recommendations'] = self.generate_recommendations(report)
        
        return report
    
    def get_health_category(self, score):
        """Skor bazında sağlık kategorisi belirle"""
        if score >= 85:
            return 'excellent'
        elif score >= 70:
            return 'good'
        elif score >= 50:
            return 'warning'
        elif score >= 30:
            return 'critical'
        else:
            return 'emergency'
    
    def get_activity_level(self, score):
        """Aktivite seviyesini belirle"""
        if score >= 85:
            return 'very_high'
        elif score >= 70:
            return 'high'
        elif score >= 50:
            return 'normal'
        elif score >= 35:
            return 'low'
        else:
            return 'very_low'
    
    def generate_recommendations(self, report):
        """Duruma göre öneriler oluştur"""
        recommendations = []
        
        # Sıcaklık önerileri
        if report['environmental']['temperature'] < 50:
            recommendations.append("🌡️ Kovan sıcaklığı optimal aralık dışında. Yalıtım kontrolü yapın.")
        
        # Nem önerileri
        if report['environmental']['humidity'] < 50:
            recommendations.append("💧 Nem seviyesi kritik. Havalandırma sistemini kontrol edin.")
        
        # Ağırlık önerileri
        if report['weight_trend']['score'] < 40:
            recommendations.append("⚖️ Kovan ağırlığı azalıyor. Beslenme durumunu kontrol edin.")
        
        # Aktivite önerileri
        if report['activity_analysis']['score'] < 40:
            recommendations.append("🐝 Arı aktivitesi düşük. Kraliçe ve koloni sağlığını kontrol edin.")
        
        # Gaz uyarıları
        if report['gas_analysis']['score'] < 80:
            recommendations.append("🌫️ Hava kalitesi sorunları tespit edildi. Çevre koşullarını kontrol edin.")
        
        return recommendations
    
    def save_models(self):
        """Modelleri kaydet"""
        try:
            models = {
                'health_model': self.health_model,
                'activity_model': self.activity_model,
                'scaler': self.scaler,
                'optimal_ranges': self.optimal_ranges
            }
            joblib.dump(models, f'{self.model_path}/health_simulator.joblib')
            print("✅ Health simulation models saved")
        except Exception as e:
            print(f"❌ Error saving health models: {e}")
    
    def load_models(self):
        """Modelleri yükle"""
        try:
            if os.path.exists(f'{self.model_path}/health_simulator.joblib'):
                models = joblib.load(f'{self.model_path}/health_simulator.joblib')
                self.health_model = models.get('health_model')
                self.activity_model = models.get('activity_model')
                self.scaler = models.get('scaler', StandardScaler())
                print("✅ Health simulation models loaded")
        except Exception as e:
            print(f"❌ Error loading health models: {e}")

# Kullanım örneği
if __name__ == "__main__":
    # Test verisi
    current_sensor_data = {
        'temperature': 35.5,
        'humidity': 58,
        'weight': 15.2,
        'pressure': 1013,
        'co': 45,
        'hydrogen': 2.1,
        'lpg': 1.2
    }
    
    # Geçmiş veri simülasyonu
    dates = pd.date_range('2025-09-20', periods=168, freq='h')  # 1 hafta
    historical_data = pd.DataFrame({
        'temperature': 35 + 2 * np.sin(np.arange(168) * 2 * np.pi / 24) + np.random.normal(0, 0.5, 168),
        'humidity': 55 + 5 * np.sin(np.arange(168) * 2 * np.pi / 24) + np.random.normal(0, 2, 168),
        'weight': 15 + np.cumsum(np.random.normal(0.01, 0.1, 168))
    }, index=dates)
    
    # Health Simulator
    health_sim = BeeColonyHealthSimulator()
    
    # Sağlık raporu oluştur
    health_report = health_sim.generate_health_report(current_sensor_data, historical_data)
    
    # Raporu yazdır
    print("🐝 BEE COLONY HEALTH REPORT")
    print("=" * 50)
    print(f"Overall Health: {health_report['overall_health']['status']['color']} "
          f"{health_report['overall_health']['score']}/100 - {health_report['overall_health']['status']['desc']}")
    print(f"Activity Level: {health_report['activity_analysis']['level']} ({health_report['activity_analysis']['score']:.1f})")
    print(f"Weight Trend: {health_report['weight_trend']['trend']} ({health_report['weight_trend']['score']})")
    
    print("\n📋 RECOMMENDATIONS:")
    for i, rec in enumerate(health_report['recommendations'], 1):
        print(f"{i}. {rec}")
    
    if health_report['alerts']:
        print("\n⚠️ ALERTS:")
        for alert in health_report['alerts']:
            print(f"• {alert}")