import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow.keras.models import Sequential, load_model
from tensorflow.keras.layers import LSTM, Dense, Dropout
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import mean_absolute_error, mean_squared_error
import joblib
import json
import os
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings('ignore')

class LSTMTimeSeriesPredictor:
    def __init__(self, model_path='lstm_models/'):
        self.model_path = model_path
        self.models = {}
        self.scalers = {}
        self.sequence_length = 24  # 24 saatlik geçmiş
        self.prediction_horizon = 6  # 6 saat gelecek
        
        # Sensör tipleri
        self.sensor_types = ['temperature', 'humidity', 'weight', 'pressure', 'co', 'hydrogen']
        
        # Model dizinini oluştur
        os.makedirs(model_path, exist_ok=True)
        
        # Varsa modelleri yükle
        self.load_models()
    
    def create_lstm_model(self, input_shape):
        """LSTM modeli oluştur"""
        model = Sequential([
            LSTM(50, return_sequences=True, input_shape=input_shape),
            Dropout(0.2),
            LSTM(50, return_sequences=False),
            Dropout(0.2),
            Dense(25),
            Dense(self.prediction_horizon)
        ])
        
        model.compile(
            optimizer='adam',
            loss='mse',
            metrics=['mae']
        )
        
        return model
    
    def prepare_sequences(self, data, target_column):
        """Zaman serisi verilerini LSTM için hazırla"""
        if len(data) < self.sequence_length + self.prediction_horizon:
            return None, None
        
        # Veriyi normalize et
        scaler = MinMaxScaler()
        scaled_data = scaler.fit_transform(data[[target_column]])
        
        X, y = [], []
        
        for i in range(len(scaled_data) - self.sequence_length - self.prediction_horizon + 1):
            # Giriş: son 24 saat
            X.append(scaled_data[i:(i + self.sequence_length), 0])
            # Çıkış: sonraki 6 saat
            y.append(scaled_data[(i + self.sequence_length):(i + self.sequence_length + self.prediction_horizon), 0])
        
        return np.array(X), np.array(y), scaler
    
    def train_sensor_model(self, data, sensor_type):
        """Belirli bir sensör için model eğit"""
        print(f"🧠 Training LSTM model for {sensor_type}...")
        
        # Veriyi hazırla
        X, y, scaler = self.prepare_sequences(data, sensor_type)
        
        if X is None:
            print(f"❌ Not enough data for {sensor_type}")
            return False
        
        # Train/validation split
        split_idx = int(len(X) * 0.8)
        X_train, X_val = X[:split_idx], X[split_idx:]
        y_train, y_val = y[:split_idx], y[split_idx:]
        
        # Reshape for LSTM
        X_train = X_train.reshape((X_train.shape[0], X_train.shape[1], 1))
        X_val = X_val.reshape((X_val.shape[0], X_val.shape[1], 1))
        
        # Model oluştur
        model = self.create_lstm_model((self.sequence_length, 1))
        
        # Early stopping
        early_stopping = tf.keras.callbacks.EarlyStopping(
            monitor='val_loss',
            patience=10,
            restore_best_weights=True
        )
        
        # Eğit
        history = model.fit(
            X_train, y_train,
            epochs=50,
            batch_size=32,
            validation_data=(X_val, y_val),
            callbacks=[early_stopping],
            verbose=0
        )
        
        # Performans değerlendir
        val_pred = model.predict(X_val, verbose=0)
        mae = mean_absolute_error(y_val.flatten(), val_pred.flatten())
        
        print(f"✅ {sensor_type} model trained - MAE: {mae:.4f}")
        
        # Kaydet
        self.models[sensor_type] = model
        self.scalers[sensor_type] = scaler
        
        return True
    
    def predict_future(self, recent_data, sensor_type, hours_ahead=6):
        """Gelecek değerleri tahmin et"""
        if sensor_type not in self.models:
            return None
        
        model = self.models[sensor_type]
        scaler = self.scalers[sensor_type]
        
        # Son 24 saatlik veriyi al
        if len(recent_data) < self.sequence_length:
            return None
        
        last_sequence = recent_data[sensor_type].tail(self.sequence_length).values
        last_sequence_scaled = scaler.transform(last_sequence.reshape(-1, 1))
        
        # Tahmin yap
        X_pred = last_sequence_scaled.reshape(1, self.sequence_length, 1)
        prediction_scaled = model.predict(X_pred, verbose=0)
        
        # Normalize'dan çıkar
        prediction = scaler.inverse_transform(prediction_scaled.reshape(-1, 1))
        
        # Zaman damgalarını oluştur
        last_time = recent_data.index[-1]
        future_times = [last_time + timedelta(hours=i+1) for i in range(hours_ahead)]
        
        return {
            'timestamps': future_times,
            'predictions': prediction.flatten()[:hours_ahead],
            'sensor_type': sensor_type,
            'confidence': self.calculate_confidence(recent_data, sensor_type)
        }
    
    def calculate_confidence(self, recent_data, sensor_type):
        """Tahmin güvenilirliğini hesapla"""
        if len(recent_data) < 48:  # 48 saatlik minimum veri
            return 0.3
        
        # Son 48 saatlik değişkenliği hesapla
        values = recent_data[sensor_type].tail(48).values
        variance = np.var(values)
        mean_val = np.mean(values)
        
        # Coefficient of variation
        cv = variance / (mean_val + 1e-8)
        
        # Confidence score (düşük varyasyon = yüksek güven)
        confidence = max(0.1, min(0.95, 1 / (1 + cv)))
        
        return confidence
    
    def train_all_models(self, sensor_data):
        """Tüm sensörler için modelleri eğit"""
        print("🚀 Starting LSTM training for all sensors...")
        
        trained_count = 0
        for sensor_type in self.sensor_types:
            if sensor_type in sensor_data.columns:
                if self.train_sensor_model(sensor_data, sensor_type):
                    trained_count += 1
        
        print(f"✅ Training complete: {trained_count}/{len(self.sensor_types)} models trained")
        
        # Modelleri kaydet
        self.save_models()
        
        return trained_count > 0
    
    def save_models(self):
        """Modelleri kaydet"""
        try:
            for sensor_type, model in self.models.items():
                model_file = os.path.join(self.model_path, f'lstm_{sensor_type}.h5')
                model.save(model_file)
                
                # Scaler'ı kaydet
                scaler_file = os.path.join(self.model_path, f'scaler_{sensor_type}.joblib')
                joblib.dump(self.scalers[sensor_type], scaler_file)
            
            print("✅ LSTM models saved successfully")
        except Exception as e:
            print(f"❌ Error saving models: {e}")
    
    def load_models(self):
        """Kaydedilmiş modelleri yükle"""
        try:
            for sensor_type in self.sensor_types:
                model_file = os.path.join(self.model_path, f'lstm_{sensor_type}.h5')
                scaler_file = os.path.join(self.model_path, f'scaler_{sensor_type}.joblib')
                
                if os.path.exists(model_file) and os.path.exists(scaler_file):
                    self.models[sensor_type] = load_model(model_file)
                    self.scalers[sensor_type] = joblib.load(scaler_file)
            
            if self.models:
                print(f"✅ Loaded {len(self.models)} LSTM models")
        except Exception as e:
            print(f"❌ Error loading models: {e}")
    
    def get_batch_predictions(self, recent_data, hours_ahead=6):
        """Tüm sensörler için toplu tahmin"""
        predictions = {}
        
        for sensor_type in self.sensor_types:
            if sensor_type in self.models and sensor_type in recent_data.columns:
                pred = self.predict_future(recent_data, sensor_type, hours_ahead)
                if pred:
                    predictions[sensor_type] = pred
        
        return predictions

# Kullanım örneği
if __name__ == "__main__":
    # Test verisi oluştur
    dates = pd.date_range('2025-01-01', periods=1000, freq='h')
    test_data = pd.DataFrame({
        'temperature': 20 + 5 * np.sin(np.arange(1000) * 2 * np.pi / 24) + np.random.normal(0, 1, 1000),
        'humidity': 50 + 10 * np.sin(np.arange(1000) * 2 * np.pi / 24 + 1) + np.random.normal(0, 2, 1000),
        'weight': 10 + np.cumsum(np.random.normal(0, 0.1, 1000))
    }, index=dates)
    
    # LSTM Predictor oluştur ve eğit
    lstm_predictor = LSTMTimeSeriesPredictor()
    lstm_predictor.train_all_models(test_data)
    
    # Tahmin yap
    recent_data = test_data.tail(48)  # Son 48 saat
    predictions = lstm_predictor.get_batch_predictions(recent_data)
    
    print("🔮 LSTM Predictions:")
    for sensor, pred in predictions.items():
        print(f"{sensor}: {pred['predictions'][0]:.2f} (confidence: {pred['confidence']:.2f})")