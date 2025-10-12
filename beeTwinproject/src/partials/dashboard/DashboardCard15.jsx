import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

/**
 * DashboardCard15 - Router 110 Kapsamlı İzleme Merkezi
 * 
 * Bu bileşen, dijital ikiz temelli akıllı arı kovanı izleme sisteminin 
 * Router 110 cihazının tüm sensör verilerini ve sistem durumunu izleyen merkezi kontrol paneli.
 * 
 * Özellikler:
 * - MQ2 Gaz Sensörü: Yanıcı gaz ölçümleri ve güvenlik alarmları
 * - Sistem Durumu: Router bağlantı durumu ve performans metrikleri
 * - Veri Kalitesi: Sinyal gücü, veri aktarım oranları
 * - Güvenlik İzleme: Kritik seviye uyarı sistemi
 * - Gerçek Zamanlı Grafik: Trend analizi ve geçmiş veriler
 * 
 * Akademik Katkı: Dijital ikiz sisteminin "Router-seviyesi izleme" 
 * ve "çok-parametreli güvenlik monitoring" işlevinin bütünleşik bileşeni.
 */

function DashboardCard15() {
    const { user, hives } = useAuth();

    // Router 110 çoklu gaz sensörü state'i
    const [router110Data, setRouter110Data] = useState({
        // Çoklu Gaz Sensörleri
        gases: {
            hydrogen: 0,      // HC - Hidrojen
            lpg: 0,          // LC - LPG
            carbon_monoxide: 0, // CC - Karbon Monoksit
            alcohol: 0,      // AC - Alkol
            propane: 0       // PC - Propan
        },
        // Router sistem durumu
        system: {
            connectionStatus: "disconnected",
            signalStrength: 0,
            batteryLevel: 0,
            lastSeen: null
        },
        // Genel durum
        lastUpdate: null,
        isOnline: false,
        // Güvenlik durumu
        safetyStatus: "Safe",
        alertLevel: "Normal"
    });

    const [loading, setLoading] = useState(true);

    // API'den Router 110 verilerini çek
    useEffect(() => {
        if (!user?.id || !hives?.length) {
            console.log("DashboardCard15 - User veya hives yok, bekleniyor...");
            return;
        }

        // Router 110 ID'sini doğrudan ayarla (ekran görüntüsünde kayıtlı)
        const router110Id = "110";

        const fetchRouter110Data = async () => {
            try {
                setLoading(true);
                console.log("DashboardCard15 - Router 110 verisi çekiliyor...");
                console.log("DashboardCard15 - User bilgisi:", {
                    userId: user?.id,
                    userEmail: user?.email,
                    hivesCount: hives?.length || 0
                });

                const token = localStorage.getItem('token');
                console.log("DashboardCard15 - Token kontrol:", {
                    tokenExists: !!token,
                    tokenLength: token ? token.length : 0,
                    tokenStart: token ? token.substring(0, 20) + '...' : 'null'
                });

                if (!token) {
                    console.error("DashboardCard15 - Token bulunamadı");
                    setLoading(false);
                    return;
                }

                const response = await fetch(`http://localhost:5000/api/sensors/router/${router110Id}/latest`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                console.log("DashboardCard15 - API Response Status:", response.status);
                console.log("DashboardCard15 - API Response Headers:", response.headers);

                if (response.ok) {
                    const result = await response.json();
                    console.log("DashboardCard15 - API Başarılı Response:", result);

                    if (result.success && result.data) {
                        // Router 110'dan gelen gerçek gaz verileri
                        // 🔧 FIX: 0 değerleri falsy olduğu için explicit null/undefined kontrolü yapıyoruz
                        const hydrogen = result.data.hydrogen !== undefined && result.data.hydrogen !== null ? result.data.hydrogen : 0;
                        const lpg = result.data.lpg !== undefined && result.data.lpg !== null ? result.data.lpg : 0;
                        const carbon_monoxide = result.data.carbon_monoxide !== undefined && result.data.carbon_monoxide !== null ? result.data.carbon_monoxide : 0;
                        const alcohol = result.data.alcohol !== undefined && result.data.alcohol !== null ? result.data.alcohol : 0;
                        const propane = result.data.propane !== undefined && result.data.propane !== null ? result.data.propane : 0;

                        // Sistem bilgileri
                        const signalStrength = result.data.rssi || result.data.signal_strength || -70;
                        const batteryLevel = result.data.battery || result.data.batteryLevel || 85;

                        console.log("DashboardCard15 - Çıkarılan gaz değerleri:", {
                            hydrogen, lpg, carbon_monoxide, alcohol, propane,
                            signalStrength, batteryLevel
                        });

                        // En yüksek gaz seviyesini bul (güvenlik için)
                        const maxGasLevel = Math.max(hydrogen, lpg, carbon_monoxide, alcohol, propane);

                        // Güvenlik durumu belirleme (karbon monoksit özellikle tehlikeli)
                        const getSafetyStatus = () => {
                            if (carbon_monoxide > 50 || maxGasLevel > 100) return "Critical";
                            if (carbon_monoxide > 20 || maxGasLevel > 50) return "Warning";
                            if (maxGasLevel > 0) return "Safe";
                            return "No Data";
                        };

                        const getAlertLevel = () => {
                            if (carbon_monoxide > 50 || maxGasLevel > 100) return "Critical";
                            if (carbon_monoxide > 20 || maxGasLevel > 50) return "Warning";
                            return "Normal";
                        };

                        // Bağlantı durumu
                        const getConnectionStatus = () => {
                            const now = new Date();
                            const lastUpdate = new Date(result.data.timestamp || result.data.created_at || new Date());
                            const timeDiff = (now - lastUpdate) / 1000 / 60; // dakika

                            if (timeDiff <= 2) return "live";
                            if (timeDiff <= 10) return "recent";
                            if (timeDiff <= 30) return "delayed";
                            return "offline";
                        };

                        setRouter110Data({
                            gases: {
                                hydrogen,
                                lpg,
                                carbon_monoxide,
                                alcohol,
                                propane
                            },
                            system: {
                                connectionStatus: getConnectionStatus(),
                                signalStrength: Math.abs(signalStrength),
                                batteryLevel,
                                lastSeen: result.data.timestamp || result.data.created_at || new Date().toISOString()
                            },
                            lastUpdate: result.data.timestamp || result.data.created_at || new Date().toISOString(),
                            isOnline: getConnectionStatus() === "live" || getConnectionStatus() === "recent",
                            safetyStatus: getSafetyStatus(),
                            alertLevel: getAlertLevel()
                        });
                    } else {
                        console.log("DashboardCard15 - API'den veri yok veya başarısız");
                    }
                } else {
                    const errorResult = await response.text();
                    console.error("DashboardCard15 - API Hatası:", {
                        status: response.status,
                        statusText: response.statusText,
                        body: errorResult
                    });
                }

                setLoading(false);
            } catch (error) {
                console.error("DashboardCard15 - Fetch Error:", error);
                setLoading(false);
            }
        };

        fetchRouter110Data();

        // Her 30 saniyede bir yenile
        const interval = setInterval(fetchRouter110Data, 30000);
        return () => clearInterval(interval);

    }, [user, hives]);

    return (
        <div className="col-span-full bg-white dark:bg-gray-800 shadow-lg rounded-xl border border-gray-200 dark:border-gray-700">
            {/* Header - Router 110 Başlık */}
            <header className="px-5 py-4 border-b border-gray-100 dark:border-gray-700/60">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                            🔥 Router 110 - Çoklu Gaz Sensörü
                        </h2>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                            HC • LC • CC • AC • PC Gaz İzleme
                        </div>
                    </div>

                    {/* Online durumu */}
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${router110Data.isOnline ?
                        'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                        'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                        }`}>
                        {router110Data.isOnline ? '🟢 Online' : '🔴 Offline'}
                    </div>
                </div>
            </header>

            <div className="p-5">
                {/* Kritik Uyarı */}
                {router110Data.alertLevel !== 'Normal' && (
                    <div className={`p-3 rounded-lg border mb-4 ${router110Data.alertLevel === 'Critical' ?
                        'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' :
                        'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
                        }`}>
                        <div className="flex items-start space-x-2">
                            <span className={router110Data.alertLevel === 'Critical' ? 'text-red-500' : 'text-amber-500'}>
                                {router110Data.alertLevel === 'Critical' ? '🚨' : '⚠️'}
                            </span>
                            <div>
                                <div className={`text-sm font-medium ${router110Data.alertLevel === 'Critical' ?
                                    'text-red-800 dark:text-red-200' : 'text-amber-800 dark:text-amber-200'
                                    }`}>
                                    {router110Data.alertLevel === 'Critical' ?
                                        'KRİTİK: Yüksek gaz seviyesi tespit edildi!' :
                                        'UYARI: Gaz seviyeleri normalin üzerinde'
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Gaz Seviyeleri Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
                    {/* Hidrojen (HC) */}
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 text-center">
                        <div className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-1">HC</div>
                        <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
                            {loading ? '--' : router110Data.gases.hydrogen.toFixed(2)}
                        </div>
                        <div className="text-xs text-blue-500 dark:text-blue-400">Hidrojen</div>
                    </div>

                    {/* LPG (LC) */}
                    <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-3 text-center">
                        <div className="text-xs font-medium text-orange-600 dark:text-orange-400 mb-1">LC</div>
                        <div className="text-lg font-bold text-orange-700 dark:text-orange-300">
                            {loading ? '--' : router110Data.gases.lpg.toFixed(2)}
                        </div>
                        <div className="text-xs text-orange-500 dark:text-orange-400">LPG</div>
                    </div>

                    {/* Karbon Monoksit (CC) - En tehlikelisi */}
                    <div className={`rounded-lg p-3 text-center ${router110Data.gases.carbon_monoxide > 50 ? 'bg-red-50 dark:bg-red-900/20' :
                        router110Data.gases.carbon_monoxide > 20 ? 'bg-amber-50 dark:bg-amber-900/20' :
                            'bg-green-50 dark:bg-green-900/20'
                        }`}>
                        <div className={`text-xs font-medium mb-1 ${router110Data.gases.carbon_monoxide > 50 ? 'text-red-600 dark:text-red-400' :
                            router110Data.gases.carbon_monoxide > 20 ? 'text-amber-600 dark:text-amber-400' :
                                'text-green-600 dark:text-green-400'
                            }`}>CC</div>
                        <div className={`text-lg font-bold ${router110Data.gases.carbon_monoxide > 50 ? 'text-red-700 dark:text-red-300' :
                            router110Data.gases.carbon_monoxide > 20 ? 'text-amber-700 dark:text-amber-300' :
                                'text-green-700 dark:text-green-300'
                            }`}>
                            {loading ? '--' : router110Data.gases.carbon_monoxide.toFixed(2)}
                        </div>
                        <div className={`text-xs ${router110Data.gases.carbon_monoxide > 50 ? 'text-red-500 dark:text-red-400' :
                            router110Data.gases.carbon_monoxide > 20 ? 'text-amber-500 dark:text-amber-400' :
                                'text-green-500 dark:text-green-400'
                            }`}>CO</div>
                    </div>

                    {/* Alkol (AC) */}
                    <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-3 text-center">
                        <div className="text-xs font-medium text-purple-600 dark:text-purple-400 mb-1">AC</div>
                        <div className="text-lg font-bold text-purple-700 dark:text-purple-300">
                            {loading ? '--' : router110Data.gases.alcohol.toFixed(2)}
                        </div>
                        <div className="text-xs text-purple-500 dark:text-purple-400">Alkol</div>
                    </div>

                    {/* Propan (PC) */}
                    <div className="bg-teal-50 dark:bg-teal-900/20 rounded-lg p-3 text-center">
                        <div className="text-xs font-medium text-teal-600 dark:text-teal-400 mb-1">PC</div>
                        <div className="text-lg font-bold text-teal-700 dark:text-teal-300">
                            {loading ? '--' : router110Data.gases.propane.toFixed(2)}
                        </div>
                        <div className="text-xs text-teal-500 dark:text-teal-400">Propan</div>
                    </div>
                </div>

                {/* Genel Güvenlik Durumu */}
                <div className="text-center mb-4">
                    <div className={`inline-flex items-center px-3 py-2 rounded-full text-sm font-medium ${router110Data.safetyStatus === 'Safe' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                        router110Data.safetyStatus === 'Warning' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200' :
                            router110Data.safetyStatus === 'Critical' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                                'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                        }`}>
                        {router110Data.safetyStatus === 'Safe' ? '✅ Güvenli Seviyeler' :
                            router110Data.safetyStatus === 'Warning' ? '⚠️ Dikkat Gerekli' :
                                router110Data.safetyStatus === 'Critical' ? '🚨 Kritik Durum' : '📡 Veri Bekleniyor'}
                    </div>
                </div>

                {/* Sistem Bilgileri */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 text-center">
                        <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Son Görülme</div>
                        <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                            {router110Data.system.lastSeen ?
                                new Date(router110Data.system.lastSeen).toLocaleTimeString('tr-TR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    second: '2-digit'
                                }) :
                                'Bilinmiyor'
                            }
                        </div>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 text-center">
                        <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Batarya</div>
                        <div className={`text-sm font-medium ${router110Data.system.batteryLevel > 50 ? 'text-green-600' :
                            router110Data.system.batteryLevel > 20 ? 'text-amber-600' :
                                'text-red-600'
                            }`}>
                            {router110Data.system.batteryLevel || 0}%
                        </div>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 text-center">
                        <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Sinyal</div>
                        <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                            {router110Data.system.signalStrength} dBm
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default DashboardCard15;
