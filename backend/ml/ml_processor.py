"""
BeeTwin ML Processor - AI Tahminleme ve Kovan Sağlık Analizi
MongoDB verilerini kullanarak LSTM tahminleri ve sağlık analizleri yapar
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from models.lstm_predictor import LSTMTimeSeriesPredictor
from models.bee_health_simulator import BeeColonyHealthSimulator
from models.trend_predictor import TrendPredictor
from models.anomaly_detector import AnomalyDetector
import json

class BeeTwinMLProcessor:
    def __init__(self):
        self.lstm_predictor = LSTMTimeSeriesPredictor()
        self.health_simulator = BeeColonyHealthSimulator()
        self.trend_predictor = TrendPredictor()
        self.anomaly_detector = AnomalyDetector()
        
        print("🧠 BeeTwin ML Processor initialized")
    
    def process_sensor_data(self, sensor_readings, router_id=None):
        """Sensör verilerini ML ile işle"""
        try:
            # Veriyi DataFrame'e çevir
            df = self.prepare_dataframe(sensor_readings)
            
            if df.empty:
                return {'error': 'No valid data provided'}
            
            # Router filtresi
            if router_id:
                df = df[df['routerId'] == str(router_id)]
            
            # Son veri
            latest_data = df.iloc[-1].to_dict() if not df.empty else {}
            
            # ML analizleri
            results = {
                'timestamp': datetime.now().isoformat(),
                'router_id': router_id,
                'data_points': len(df),
                'predictions': {},
                'health_analysis': {},
                'anomalies': {},
                'trends': {}
            }
            
            # 1. LSTM Tahminleri (yeterli veri varsa)
            if len(df) >= 48:  # En az 48 saatlik veri
                predictions = self.lstm_predictor.get_batch_predictions(df, hours_ahead=6)
                results['predictions'] = self.format_predictions(predictions)
            
            # 2. Kovan Sağlık Analizi
            if latest_data:
                health_report = self.health_simulator.generate_health_report(latest_data, df)
                results['health_analysis'] = health_report
            
            # 3. Anomali Tespiti
            if len(df) >= 10:
                anomaly_result = self.anomaly_detector.detect_anomalies(latest_data, df.to_dict('records'))
                results['anomalies'] = anomaly_result
            
            # 4. Trend Analizi
            if len(df) >= 24:
                trend_result = self.trend_predictor.predict_trends(df.to_dict('records'))
                results['trends'] = trend_result
            
            return results
            
        except Exception as e:
            return {'error': f'ML processing failed: {str(e)}'}
    
    def prepare_dataframe(self, sensor_readings):
        """Sensör verilerini DataFrame'e çevir"""
        try:
            # MongoDB verisini normalize et
            processed_data = []
            
            for reading in sensor_readings:
                if 'sensorData' in reading and 'timestamp' in reading:
                    row = {
                        'timestamp': pd.to_datetime(reading['timestamp']),
                        'routerId': reading.get('routerId', ''),
                        'sensorId': reading.get('sensorId', ''),
                        'batteryLevel': reading.get('batteryLevel', 0),
                        'signalStrength': reading.get('signalStrength', 0)
                    }
                    
                    # Sensor data'yı flat structure'a çevir
                    sensor_data = reading['sensorData']
                    for key, value in sensor_data.items():
                        if isinstance(value, (int, float)):
                            row[key] = value
                    
                    processed_data.append(row)
            
            if not processed_data:
                return pd.DataFrame()
            
            df = pd.DataFrame(processed_data)
            df = df.sort_values('timestamp')
            df = df.set_index('timestamp')
            
            return df
            
        except Exception as e:
            print(f"❌ DataFrame preparation error: {e}")
            return pd.DataFrame()
    
    def format_predictions(self, predictions):
        """LSTM tahminlerini format'la"""
        formatted = {}
        
        for sensor_type, pred_data in predictions.items():
            formatted[sensor_type] = {
                'next_6_hours': [float(p) for p in pred_data['predictions']],
                'timestamps': [t.isoformat() for t in pred_data['timestamps']],
                'confidence': float(pred_data['confidence']),
                'trend_direction': self.get_trend_direction(pred_data['predictions'])
            }
        
        return formatted
    
    def get_trend_direction(self, predictions):
        """Trend yönünü belirle"""
        if len(predictions) < 2:
            return 'stable'
        
        first_half = np.mean(predictions[:len(predictions)//2])
        second_half = np.mean(predictions[len(predictions)//2:])
        
        if second_half > first_half * 1.02:
            return 'increasing'
        elif second_half < first_half * 0.98:
            return 'decreasing'
        else:
            return 'stable'
    
    def get_router_analysis(self, router_id, days_back=7):
        """Belirli router için kapsamlı analiz"""
        # Bu fonksiyon MongoDB'den veri çekecek
        # Şimdilik placeholder
        return {
            'router_id': router_id,
            'analysis_period': f'{days_back} days',
            'status': 'Analysis requires database connection'
        }
    
    def train_models_with_historical_data(self, historical_data):
        """Geçmiş verilerle modelleri eğit"""
        try:
            df = self.prepare_dataframe(historical_data)
            
            if len(df) < 100:
                return {'error': 'Insufficient data for training (minimum 100 records)'}
            
            results = {}
            
            # LSTM modellerini eğit
            if len(df) >= 168:  # 1 haftalık minimum veri
                lstm_trained = self.lstm_predictor.train_all_models(df)
                results['lstm_training'] = 'success' if lstm_trained else 'failed'
            
            # Trend predictor'ı eğit
            trend_trained = self.trend_predictor.train_models(df.to_dict('records'))
            results['trend_training'] = 'success' if trend_trained else 'failed'
            
            # Anomaly detector'ı eğit
            anomaly_trained = self.anomaly_detector.train_model(df.to_dict('records'))
            results['anomaly_training'] = 'success' if anomaly_trained else 'failed'
            
            results['training_data_points'] = len(df)
            results['training_timestamp'] = datetime.now().isoformat()
            
            return results
            
        except Exception as e:
            return {'error': f'Training failed: {str(e)}'}
    
    def get_ml_status(self):
        """ML sisteminin durumunu kontrol et"""
        return {
            'lstm_models': len(self.lstm_predictor.models),
            'health_simulator': 'ready',
            'trend_predictor': 'ready' if self.trend_predictor.is_trained else 'needs_training',
            'anomaly_detector': 'ready' if self.anomaly_detector.is_trained else 'needs_training',
            'timestamp': datetime.now().isoformat()
        }

# CLI kullanımı için
if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='BeeTwin ML Processor')
    parser.add_argument('--action', choices=['status', 'analyze', 'train'], default='status')
    parser.add_argument('--router-id', type=str, help='Router ID for analysis')
    parser.add_argument('--data-file', type=str, help='JSON file with sensor data')
    
    args = parser.parse_args()
    
    ml_processor = BeeTwinMLProcessor()
    
    if args.action == 'status':
        status = ml_processor.get_ml_status()
        print(json.dumps(status, indent=2))
    
    elif args.action == 'analyze' and args.data_file:
        try:
            with open(args.data_file, 'r') as f:
                data = json.load(f)
            
            result = ml_processor.process_sensor_data(data, args.router_id)
            print(json.dumps(result, indent=2))
        except Exception as e:
            print(f"Error: {e}")
    
    elif args.action == 'train' and args.data_file:
        try:
            with open(args.data_file, 'r') as f:
                data = json.load(f)
            
            result = ml_processor.train_models_with_historical_data(data)
            print(json.dumps(result, indent=2))
        except Exception as e:
            print(f"Error: {e}")
    
    else:
        print("Usage: python ml_processor.py --action [status|analyze|train] [--router-id ID] [--data-file FILE]")