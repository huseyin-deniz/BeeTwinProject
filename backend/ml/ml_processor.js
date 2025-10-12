/**
 * 🤖 BEETWIN ML PROCESSOR 
 * AI Tahminleri ve Makine Öğrenmesi Merkezi
 * 
 * Bu sistem şu özellikleri sunar:
 * - LSTM Zamansal Tahminler (6-24 saat önceden)
 * - Kovan Sağlık Simülasyonu ve Analizi
 * - Anomaly Detection (ML tabanlı)
 * - Trend Predictions ve İstatistiksel Analiz
 */

const path = require('path');
const { spawn, execSync } = require('child_process');

class MLProcessor {
    constructor() {
        this.isInitialized = false;
        this.models = {};
        this.SensorReading = null;
        this.lstmPredictor = null;
        this.healthSimulator = null;

        this.initialize();
    }

    async initialize() {
        try {
            console.log('🤖 BeeTwin ML Processor başlatılıyor...');

            // MongoDB Model'ları yükle
            this.SensorReading = require('../models/SensorReading');

            // Python ML modelleri yükle
            await this.loadPythonModels();

            this.isInitialized = true;
            console.log('✅ ML Processor başarıyla başlatıldı');

        } catch (error) {
            console.error('❌ ML Processor başlatma hatası:', error);
            this.isInitialized = false;
        }
    }

    async loadPythonModels() {
        try {
            // LSTM Predictor
            this.lstmPredictor = {
                modelPath: path.join(__dirname, 'models', 'lstm_predictor.py'),
                loaded: true
            };

            // Health Simulator  
            this.healthSimulator = {
                modelPath: path.join(__dirname, 'models', 'bee_health_simulator.py'),
                loaded: true
            };

            console.log('🎯 Python ML modelleri yüklendi');

        } catch (error) {
            console.error('❌ Python model yükleme hatası:', error);
            throw error;
        }
    }

    // LSTM Predictions - Ana AI Tahmin Sistemi
    async getLSTMPredictions({ sensorReadings, routerId, hoursAhead = 6 }) {
        try {
            console.log(`🧠 LSTM tahminleri başlatılıyor - Router: ${routerId}, Hours: ${hoursAhead}`);

            if (!this.lstmPredictor || sensorReadings.length < 48) {
                throw new Error('LSTM için minimum 48 saatlik veri gerekli');
            }

            // Python LSTM script çalıştır
            const pythonScript = this.lstmPredictor.modelPath;

            // Veriyi geçici dosyaya yaz
            const fs = require('fs');
            const tempDataPath = path.join(__dirname, 'temp_lstm_data.json');

            const lstmInput = {
                sensorReadings: sensorReadings,
                routerId: routerId,
                hoursAhead: hoursAhead,
                timestamp: new Date().toISOString()
            };

            fs.writeFileSync(tempDataPath, JSON.stringify(lstmInput, null, 2));

            // Python LSTM predictor çalıştır
            const command = `python "${pythonScript}" "${tempDataPath}"`;
            const result = execSync(command, {
                timeout: 60000, // 1 dakika timeout
                encoding: 'utf8',
                maxBuffer: 1024 * 1024 // 1MB buffer
            });

            // Temp dosyayı temizle
            fs.unlinkSync(tempDataPath);

            const predictions = JSON.parse(result);
            console.log('✅ LSTM tahminleri başarılı');

            return predictions;

        } catch (error) {
            console.error('❌ LSTM prediction error:', error);
            return {
                error: true,
                message: 'LSTM prediction failed',
                predictions: null,
                fallback: this._generateFallbackPredictions(sensorReadings, hoursAhead)
            };
        }
    }

    // Bee Health Analysis - Kovan Sağlık Simülasyonu
    async getBeeHealthAnalysis({ sensorReadings, routerId }) {
        try {
            console.log(`🐝 Kovan sağlık analizi başlatılıyor - Router: ${routerId}`);

            if (!this.healthSimulator || sensorReadings.length === 0) {
                throw new Error('Health analysis için veri gerekli');
            }

            // Python Health Simulator çalıştır
            const pythonScript = this.healthSimulator.modelPath;

            // Veriyi geçici dosyaya yaz
            const fs = require('fs');
            const tempDataPath = path.join(__dirname, 'temp_health_data.json');

            const healthInput = {
                sensorReadings: sensorReadings,
                routerId: routerId,
                analysisType: 'comprehensive',
                timestamp: new Date().toISOString()
            };

            fs.writeFileSync(tempDataPath, JSON.stringify(healthInput, null, 2));

            // Python health analyzer çalıştır
            const command = `python "${pythonScript}" "${tempDataPath}"`;
            const result = execSync(command, {
                timeout: 45000, // 45 saniye timeout
                encoding: 'utf8',
                maxBuffer: 1024 * 1024
            });

            // Temp dosyayı temizle
            fs.unlinkSync(tempDataPath);

            const healthAnalysis = JSON.parse(result);
            console.log('✅ Kovan sağlık analizi tamamlandı');

            return healthAnalysis;

        } catch (error) {
            console.error('❌ Bee health analysis error:', error);
            return {
                error: true,
                message: 'Bee health analysis failed',
                details: error.message
            };
        }
    }

    // Legacy trend predictions
    async getLegacyTrendPredictions({ sensorReadings, routerId }) {
        try {
            const { execSync } = require('child_process');
            const fs = require('fs');
            const path = require('path');

            // Verileri temp file'a yaz
            const tempDataPath = path.join(__dirname, 'temp_trend_data.json');
            fs.writeFileSync(tempDataPath, JSON.stringify(sensorReadings));

            // Python trend predictor çalıştır
            const pythonScript = path.join(__dirname, 'models', 'trend_predictor.py');
            const command = `python "${pythonScript}" "${tempDataPath}"`;

            const result = execSync(command, {
                timeout: 30000,
                encoding: 'utf8'
            });

            // Temp file'ı temizle
            fs.unlinkSync(tempDataPath);

            return JSON.parse(result);

        } catch (error) {
            console.error('❌ Legacy trend predictions error:', error);
            return {
                error: true,
                message: 'Legacy trend predictions failed',
                trends: []
            };
        }
    }

    // Historical data çekme
    async getHistoricalData(routerId, days = 30) {
        try {
            const endDate = new Date();
            const startDate = new Date(endDate - days * 24 * 60 * 60 * 1000);

            const sensorReadings = await this.SensorReading.find({
                routerId: routerId,
                timestamp: { $gte: startDate, $lte: endDate }
            }).sort({ timestamp: 1 });

            return sensorReadings;

        } catch (error) {
            console.error('❌ Historical data error:', error);
            return [];
        }
    }

    // Trend predictions
    async predictTrends({ historicalData, forecastDays = 7 }) {
        try {
            if (historicalData.length < 5) {
                throw new Error('Insufficient data for trend prediction');
            }

            // Basit trend analizi
            const latest = historicalData.slice(-5);
            const older = historicalData.slice(-10, -5);

            const trends = {};

            // Sıcaklık trendi
            if (latest.length > 0 && older.length > 0) {
                const latestAvgTemp = latest.reduce((sum, reading) =>
                    sum + (reading.temperature || 0), 0) / latest.length;
                const olderAvgTemp = older.reduce((sum, reading) =>
                    sum + (reading.temperature || 0), 0) / older.length;

                trends.temperature = {
                    current: latestAvgTemp,
                    direction: latestAvgTemp > olderAvgTemp ? 'increasing' : 'decreasing',
                    change: Math.abs(latestAvgTemp - olderAvgTemp),
                    forecast: this._generateSimpleForecast(latestAvgTemp, olderAvgTemp, forecastDays)
                };
            }

            // Nem trendi
            if (latest.length > 0 && older.length > 0) {
                const latestAvgHum = latest.reduce((sum, reading) =>
                    sum + (reading.humidity || 0), 0) / latest.length;
                const olderAvgHum = older.reduce((sum, reading) =>
                    sum + (reading.humidity || 0), 0) / older.length;

                trends.humidity = {
                    current: latestAvgHum,
                    direction: latestAvgHum > olderAvgHum ? 'increasing' : 'decreasing',
                    change: Math.abs(latestAvgHum - olderAvgHum),
                    forecast: this._generateSimpleForecast(latestAvgHum, olderAvgHum, forecastDays)
                };
            }

            return {
                trends: trends,
                confidence: 0.7,
                forecastDays: forecastDays,
                basedOnDataPoints: historicalData.length
            };

        } catch (error) {
            console.error('❌ Trend prediction error:', error);
            return {
                error: true,
                message: 'Trend prediction failed',
                trends: {}
            };
        }
    }

    // İstatistik hesaplama
    async calculateStatistics({ sensorData, historicalData }) {
        try {
            const stats = {
                current: {},
                historical: {},
                analysis: {}
            };

            // Mevcut değerler
            if (sensorData) {
                stats.current = {
                    temperature: sensorData.temperature || null,
                    humidity: sensorData.humidity || null,
                    weight: sensorData.weight || null,
                    batteryLevel: sensorData.batteryLevel || null,
                    timestamp: sensorData.timestamp || null
                };
            }

            // Tarihsel analiz
            if (historicalData && historicalData.length > 0) {
                const temperatures = historicalData.map(d => d.temperature).filter(t => t != null);
                const humidities = historicalData.map(d => d.humidity).filter(h => h != null);
                const weights = historicalData.map(d => d.weight).filter(w => w != null);

                stats.historical = {
                    temperature: this._calculateBasicStats(temperatures),
                    humidity: this._calculateBasicStats(humidities),
                    weight: this._calculateBasicStats(weights),
                    dataPoints: historicalData.length
                };
            }

            // Analiz
            stats.analysis = {
                dataQuality: historicalData ? (historicalData.length > 100 ? 'good' : 'limited') : 'none',
                lastUpdate: sensorData?.timestamp || null,
                generatedAt: new Date().toISOString()
            };

            return stats;

        } catch (error) {
            console.error('❌ Statistics calculation error:', error);
            return {
                error: true,
                message: 'Statistics calculation failed'
            };
        }
    }

    // Python environment kontrolü
    async checkPythonEnvironment() {
        try {
            const { execSync } = require('child_process');

            // Python version kontrolü
            const pythonVersion = execSync('python --version', {
                encoding: 'utf8',
                timeout: 5000
            }).trim();

            // Gerekli kütüphaneler kontrolü
            const requiredPackages = ['numpy', 'pandas', 'scikit-learn', 'tensorflow'];
            const installedPackages = {};

            for (const pkg of requiredPackages) {
                try {
                    execSync(`python -c "import ${pkg}"`, {
                        encoding: 'utf8',
                        timeout: 5000
                    });
                    installedPackages[pkg] = true;
                } catch (error) {
                    installedPackages[pkg] = false;
                }
            }

            return {
                available: true,
                version: pythonVersion,
                packages: installedPackages
            };

        } catch (error) {
            return {
                available: false,
                error: error.message
            };
        }
    }

    // Sistema durumu kontrolü
    async getMLStatus() {
        return {
            initialized: this.isInitialized,
            modelsLoaded: {
                lstmPredictor: !!this.lstmPredictor,
                healthSimulator: !!this.healthSimulator,
                anomalyDetector: this.isInitialized,
                trendPredictor: this.isInitialized
            },
            timestamp: new Date().toISOString()
        };
    }

    // Helper methods
    _generateSimpleForecast(current, previous, days) {
        const dailyChange = (current - previous) / 5; // 5 günlük değişim
        const forecast = [];

        for (let i = 1; i <= days; i++) {
            forecast.push({
                day: i,
                value: current + (dailyChange * i),
                confidence: Math.max(0.9 - (i * 0.1), 0.3)
            });
        }

        return forecast;
    }

    _calculateBasicStats(values) {
        if (values.length === 0) return null;

        const sorted = values.sort((a, b) => a - b);
        const sum = values.reduce((a, b) => a + b, 0);

        return {
            min: sorted[0],
            max: sorted[sorted.length - 1],
            average: sum / values.length,
            median: sorted[Math.floor(sorted.length / 2)],
            count: values.length
        };
    }

    _generateFallbackPredictions(sensorReadings, hoursAhead) {
        // Basit fallback tahminler
        const latest = sensorReadings[sensorReadings.length - 1];
        const predictions = [];

        for (let i = 1; i <= hoursAhead; i++) {
            predictions.push({
                hour: i,
                temperature: latest.temperature + (Math.random() - 0.5) * 2,
                humidity: latest.humidity + (Math.random() - 0.5) * 5,
                confidence: 0.3
            });
        }

        return {
            fallback: true,
            predictions: predictions
        };
    }
}

// Singleton pattern
let mlProcessorInstance = null;

function getMLProcessor() {
    if (!mlProcessorInstance) {
        mlProcessorInstance = new MLProcessor();
    }
    return mlProcessorInstance;
}

module.exports = getMLProcessor();