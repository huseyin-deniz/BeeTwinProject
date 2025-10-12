import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import LineChart from '../../charts/LineChart01';
import { chartAreaGradient } from '../../charts/ChartjsConfig';

/**
 * DashboardCard05 - Load Cell Sensör Durumu (HX711)
 * 
 * Router 109'dan HX711 load cell sensöründen gelen ağırlık verilerini gösterir.
 * Gerçek zamanlı ağırlık ölçümleri ve trend analizleri.
 * 
 * Özellikler:
 * - Router 109 HX711 sensör verileri
 * - Gerçek zamanlı ağırlık gösterimi
 * - Bağlantı durumu takibi
 * - Ağırlık trend analizi
 * 
 * Veri Kaynağı: Backend /api/sensors/router/109/latest endpoint'i
 */
function DashboardCard05() {
  const { user } = useAuth();

  const [loadCellData, setLoadCellData] = useState({
    weight: null,
    isStable: false,
    lastUpdate: null,
    connectionStatus: 'disconnected',
    dataAge: null,
    isRealTime: false,
    batteryLevel: null,
    signalStrength: null
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);

  // Router 109'dan load cell verilerini çek
  useEffect(() => {
    const fetchLoadCellData = async () => {
      if (!user) return;

      try {
        setLoading(true);
        setError(null);

        console.log('🔄 DashboardCard05 - Router 109 load cell verisi alınıyor...');

        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:5000/api/sensors/router/109/latest', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            const data = result.data;
            console.log('⚖️ Router 109 Load Cell Data:', data);

            // 🎯 DINAMIK BAĞLANTI KONTROLÜ
            let connectionStatus = 'disconnected';
            let dataAge = null;
            let isRealTime = false;

            if (data.timestamp) {
              const dataTime = new Date(data.timestamp);
              const now = new Date();
              const ageMinutes = Math.round((now - dataTime) / 1000 / 60);
              dataAge = ageMinutes;

              if (ageMinutes <= 2) {
                connectionStatus = 'live';
                isRealTime = true;
              } else if (ageMinutes <= 15) {
                connectionStatus = 'recent';
                isRealTime = false;
              } else if (ageMinutes <= 60) {
                connectionStatus = 'old';
                isRealTime = false;
              } else {
                connectionStatus = 'very_old';
                isRealTime = false;
              }

              console.log(`⚖️ Router 109 veri yaşı: ${ageMinutes} dakika (${connectionStatus})`);
            }

            // DEBUG: API'den gelen veriyi incele
            console.log('🔍 DashboardCard05 - Router 109 API Response:', data);
            console.log('🔍 Available fields:', Object.keys(data));

            // Ağırlık verisi - Router 109'dan gelen WC → weight mapping'i
            // 🔧 FIX: 0 değeri falsy olduğu için explicit null/undefined kontrolü yapıyoruz
            let weight = null;
            if (data.weight !== undefined && data.weight !== null) {
              weight = data.weight;
            } else if (data.WC !== undefined && data.WC !== null) {
              weight = data.WC;
            } else if (data.wc !== undefined && data.wc !== null) {
              weight = data.wc;
            } else if (data.mapped?.weight !== undefined && data.mapped?.weight !== null) {
              weight = data.mapped.weight;
            }

            setLoadCellData({
              weight: weight,
              isStable: weight !== null && Math.abs(weight) < 0.1 ? true : false, // 100g altındaysa stabil
              lastUpdate: data.timestamp,
              connectionStatus: connectionStatus,
              dataAge: dataAge,
              isRealTime: isRealTime,
              batteryLevel: data.batteryLevel || null,
              signalStrength: data.signalStrength || null,
              source: data.source || 'router_109'
            });

            setError(null);
          } else {
            console.log('⚠️ Router 109 verisi bulunamadı:', result);
            setError('Router 109 load cell verisi bulunamadı');
          }
        } else {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
      } catch (error) {
        console.error('❌ Router 109 load cell veri hatası:', error);
        setError(`Router 109 bağlantı hatası: ${error.message}`);

        // Hata durumunda bağlantı yok olarak işaretle
        setLoadCellData(prev => ({
          ...prev,
          connectionStatus: 'disconnected',
          isRealTime: false
        }));
      } finally {
        setLoading(false);
      }
    };

    // İlk yükleme
    fetchLoadCellData();

    // Her 10 saniyede bir güncelle (load cell için daha sık)
    const interval = setInterval(fetchLoadCellData, 10000);

    return () => clearInterval(interval);
  }, [user]);

  // Zamansal veri çekme (trend analizi için)
  useEffect(() => {
    const fetchHistoricalData = async () => {
      if (!user) return;

      try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:5000/api/sensors/router/109/history?hours=72&limit=20', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data.readings) {
            console.log('📊 Router 109 zamansal ağırlık veri:', result.data.readings.length, 'kayıt');
            setHistoricalData(result.data.readings);
          }
        }
      } catch (error) {
        console.error('❌ Router 109 zamansal veri çekme hatası:', error);
      }
    };

    if (!loading && loadCellData.connectionStatus !== 'disconnected') {
      fetchHistoricalData();
    }
  }, [user, loading, loadCellData.connectionStatus]);

  // Ağırlık durumu analizi
  const getWeightStatus = (weight) => {
    if (weight === null) return { status: 'unknown', color: 'text-gray-400', text: 'Bilinmiyor' };
    if (Math.abs(weight) < 0.05) return { status: 'zero', color: 'text-blue-500', text: 'Sıfır' };
    if (weight > 0) return { status: 'positive', color: 'text-green-500', text: 'Artış' };
    return { status: 'negative', color: 'text-red-500', text: 'Azalış' };
  };

  const weightStatus = getWeightStatus(loadCellData.weight);

  // Zaman formatı
  const formatTime = (timestamp) => {
    if (!timestamp) return '--:--';
    return new Date(timestamp).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="flex flex-col col-span-full bg-white dark:bg-gray-800 shadow-xs rounded-xl">
      <div className="px-5 pt-5">
        <header className="flex justify-between items-start mb-2">
          {/* Icon */}
          <div className="flex items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mr-3 ${loadCellData.connectionStatus === 'live' ? 'bg-green-500/10' :
              loadCellData.connectionStatus === 'recent' ? 'bg-blue-500/10' :
                loadCellData.connectionStatus === 'old' ? 'bg-yellow-500/10' : 'bg-red-500/10'
              }`}>
              <span className={`text-2xl ${loadCellData.connectionStatus === 'live' ? 'text-green-600 dark:text-green-400' :
                loadCellData.connectionStatus === 'recent' ? 'text-blue-600 dark:text-blue-400' :
                  loadCellData.connectionStatus === 'old' ? 'text-yellow-600 dark:text-yellow-400' :
                    'text-red-600 dark:text-red-400'
                }`}>⚖️</span>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-1">
                Load Cell Sensör
              </h2>
              <div className="flex items-center gap-2">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  HX711 Ağırlık Sensörü (Router 109)
                </p>

                {/* Bağlantı Durumu */}
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${loadCellData.connectionStatus === 'live' ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' :
                  loadCellData.connectionStatus === 'recent' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400' :
                    loadCellData.connectionStatus === 'old' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400' :
                      'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                  }`}>
                  {loadCellData.connectionStatus === 'live' ? '🟢 Canlı' :
                    loadCellData.connectionStatus === 'recent' ? '🔵 Yakın' :
                      loadCellData.connectionStatus === 'old' ? '🟡 Eski' :
                        '🔴 Bağlı Değil'}
                </span>

                {/* Veri Yaşı */}
                {loadCellData.dataAge !== null && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {loadCellData.dataAge} dk önce
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Status indicator */}
          <div className="flex items-center">
            <div className={`w-3 h-3 rounded-full ${loadCellData.connectionStatus === 'live' ? 'bg-green-500 animate-pulse' :
              loadCellData.connectionStatus === 'recent' ? 'bg-blue-500' :
                loadCellData.connectionStatus === 'old' ? 'bg-yellow-500' : 'bg-red-500 animate-pulse'
              }`}></div>
            <span className={`text-xs ml-2 ${loadCellData.connectionStatus === 'live' ? 'text-green-600 dark:text-green-400' :
              loadCellData.connectionStatus === 'recent' ? 'text-blue-600 dark:text-blue-400' :
                loadCellData.connectionStatus === 'old' ? 'text-yellow-600 dark:text-yellow-400' :
                  'text-red-600 dark:text-red-400'
              }`}>
              {loadCellData.connectionStatus === 'live' ? 'Gerçek Zamanlı' :
                loadCellData.connectionStatus === 'recent' ? 'Son Veri' :
                  loadCellData.connectionStatus === 'old' ? 'Eski Veri' : 'Bağlantı Yok'}
            </span>
          </div>
        </header>

        {/* Loading ve Error Durumu */}
        {loading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
            <span className="ml-3 text-gray-600 dark:text-gray-400">Load cell verileri yükleniyor...</span>
          </div>
        )}

        {error && !loading && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
            <div className="flex items-center">
              <div className="text-red-600 dark:text-red-400 mr-2 text-lg">⚠️</div>
              <div>
                <h3 className="text-red-800 dark:text-red-200 font-medium text-sm">
                  Load Cell Bağlantı Sorunu
                </h3>
                <p className="text-red-700 dark:text-red-300 text-xs">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Ana Veri Görünümü */}
        {!loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sol Taraf - Ağırlık Değeri */}
            <div className="space-y-4">
              {/* Ana Ağırlık Göstergesi */}
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-6 text-center">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                  Mevcut Ağırlık
                </div>
                <div className={`text-3xl font-bold ${weightStatus.color}`}>
                  {loadCellData.weight !== null ? `${loadCellData.weight.toFixed(2)} kg` : '-- kg'}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Durum: {weightStatus.text}
                </div>
              </div>

              {/* Stabilite Durumu */}
              <div className={`p-3 rounded-lg ${loadCellData.isStable
                ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                : 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800'
                }`}>
                <div className="flex items-center">
                  <span className="text-lg mr-2">
                    {loadCellData.isStable ? '✅' : '⏳'}
                  </span>
                  <div>
                    <div className={`text-sm font-medium ${loadCellData.isStable
                      ? 'text-green-800 dark:text-green-200'
                      : 'text-yellow-800 dark:text-yellow-200'
                      }`}>
                      {loadCellData.isStable ? 'Ölçüm Stabil' : 'Ölçüm Değişiyor'}
                    </div>
                    <div className={`text-xs ${loadCellData.isStable
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-yellow-600 dark:text-yellow-400'
                      }`}>
                      {loadCellData.isStable
                        ? 'Ağırlık değeri kararlı'
                        : 'Ağırlık değişimi devam ediyor'
                      }
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sağ Taraf - Sistem Bilgileri */}
            <div className="space-y-4">
              {/* Sistem Durumu */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h3 className="text-blue-800 dark:text-blue-200 font-medium text-sm mb-3">
                  📊 Sistem Bilgileri
                </h3>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-blue-700 dark:text-blue-300">Router:</span>
                    <span className="text-blue-800 dark:text-blue-200 font-mono">BT109</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700 dark:text-blue-300">Sensör ID:</span>
                    <span className="text-blue-800 dark:text-blue-200 font-mono">1010</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700 dark:text-blue-300">Son Güncelleme:</span>
                    <span className="text-blue-800 dark:text-blue-200">
                      {formatTime(loadCellData.lastUpdate)}
                    </span>
                  </div>
                  {loadCellData.batteryLevel && (
                    <div className="flex justify-between">
                      <span className="text-blue-700 dark:text-blue-300">Batarya:</span>
                      <span className="text-blue-800 dark:text-blue-200">%{loadCellData.batteryLevel}</span>
                    </div>
                  )}
                  {loadCellData.signalStrength && (
                    <div className="flex justify-between">
                      <span className="text-blue-700 dark:text-blue-300">Sinyal:</span>
                      <span className="text-blue-800 dark:text-blue-200">{loadCellData.signalStrength} dBm</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Trend Bilgisi */}
              {historicalData.length > 0 && (
                <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
                  <h3 className="text-purple-800 dark:text-purple-200 font-medium text-sm mb-2">
                    📈 Son Ölçümler
                  </h3>
                  <div className="text-xs text-purple-700 dark:text-purple-300">
                    {historicalData.slice(-3).map((reading, index) => (
                      <div key={index} className="flex justify-between py-1">
                        <span>{new Date(reading.timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="font-mono">{reading.WT?.toFixed(2) || reading.weight?.toFixed(2) || '--'} kg</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Teknik Detaylar */}
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
            <span>HX711 24-bit ADC Load Cell Amplifier</span>
            <span className="font-mono">Router 109 - Sensor 1010</span>
          </div>
          <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400 mt-1">
            <span>Otomatik güncelleme</span>
            <span>10 saniye</span>
          </div>
        </div>
      </div>

      {/* Weight Trend Chart */}
      <div className="px-5 pb-5">
        <div className="mb-2">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            📊 Router 109 zamansal ağırlık veri: {historicalData.length} kayıt
          </h3>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            72 saatlik ağırlık trendi
          </div>
        </div>
        <div className="h-64 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-2">
          {historicalData.length > 0 ? (
            <LineChart data={{
              labels: historicalData.slice(-10).map(d => new Date(d.timestamp).toLocaleDateString('tr-TR', {
                day: '2-digit',
                month: '2-digit'
              })),
              datasets: [{
                label: 'Router 109 Ağırlık (kg)',
                data: historicalData.slice(-10).map(d => d.weight || 0),
                borderColor: '#8b5cf6',
                backgroundColor: function (context) {
                  const chart = context.chart;
                  const { ctx, chartArea } = chart;
                  if (!chartArea) return null;
                  return chartAreaGradient(ctx, chartArea, [
                    { stop: 0, color: 'rgba(139, 92, 246, 0)' },
                    { stop: 1, color: 'rgba(139, 92, 246, 0.2)' }
                  ]);
                },
                borderWidth: 2,
                tension: 0.4,
                pointRadius: 3,
                pointHoverRadius: 6,
                pointBackgroundColor: '#8b5cf6',
                fill: true,
              }]
            }}
              width={800}
              height={280}
              customOptions={{
                scales: {
                  y: {
                    display: true,
                    beginAtZero: false,
                    min: Math.min(...historicalData.slice(-10).map(d => d.weight || 0).filter(v => v !== null)) - 1,
                    max: Math.max(...historicalData.slice(-10).map(d => d.weight || 0).filter(v => v !== null)) + 1,
                    ticks: {
                      display: true,
                      stepSize: 0.5,
                      callback: function (value) {
                        return value.toFixed(1) + ' kg';
                      },
                      font: {
                        size: 14
                      }
                    },
                    grid: {
                      display: true,
                      color: '#e5e7eb',
                      drawBorder: true
                    }
                  },
                  x: {
                    display: true,
                    type: 'category',
                    ticks: {
                      maxTicksLimit: 10,
                      font: {
                        size: 12
                      }
                    },
                    grid: {
                      display: true,
                      color: '#f3f4f6'
                    }
                  }
                },
                plugins: {
                  tooltip: {
                    enabled: true,
                    callbacks: {
                      label: function (context) {
                        return `Ağırlık: ${context.parsed.y.toFixed(1)} kg`;
                      },
                      title: function (context) {
                        return `Tarih: ${context[0].label}`;
                      }
                    }
                  },
                  legend: {
                    display: false
                  }
                },
                responsive: true,
                maintainAspectRatio: false
              }}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <div className="text-lg mb-1">⚖️</div>
                <div className="text-xs">Ağırlık verisi yükleniyor...</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DashboardCard05;
