import React, { useState, useEffect } from 'react';
import ApiService from '../services/api';

/**
 * Kovan Router Tanımlama Sistemi
 * Her kovan için 4 router tanımlar ve yönetir
 */
const MultiRouterHiveForm = ({ apiaries, setApiaries, userId }) => {
    const [selectedApiaryIndex, setSelectedApiaryIndex] = useState(null);
    const [selectedHiveIndex, setSelectedHiveIndex] = useState(null);
    const [loading, setLoading] = useState(false);
    const [allRouters, setAllRouters] = useState([]);
    const [showAddRouter, setShowAddRouter] = useState(false);
    const [newRouter, setNewRouter] = useState({
        routerId: '',
        sensorId: '',
        sensorType: 'BMP280',
        description: ''
    });
    const [message, setMessage] = useState('');
    const [token, setToken] = useState(localStorage.getItem('token'));

    // Token'ı periyodik olarak kontrol et (registration tamamlandığında mevcut olacak)
    useEffect(() => {
        const checkToken = () => {
            const currentToken = localStorage.getItem('token');
            if (currentToken && currentToken !== token) {
                console.log('🔑 Token updated, refreshing component');
                setToken(currentToken);
            }
        };

        // İlk token kontrolü
        checkToken();

        // Her 1 saniyede token kontrolü (registration sırasında)
        const tokenCheck = setInterval(checkToken, 1000);

        return () => clearInterval(tokenCheck);
    }, [token]);

    // Tüm router'ları yükle
    const loadAllRouters = async () => {
        console.log('🔄 Loading all routers...');

        try {
            const response = await fetch('/api/routers', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    setAllRouters(result.data || []);
                    console.log('✅ All routers loaded:', result.data?.length || 0);
                }
            }
        } catch (error) {
            console.error('❌ Error loading all routers:', error);
        }
    };

    // Yeni router ekle
    const addNewRouter = async () => {
        if (!newRouter.routerId || !newRouter.sensorId) {
            setMessage('❌ Router ID ve Sensor ID gereklidir!');
            return;
        }

        if (!token) {
            setMessage('⏳ Kayıt işlemi tamamlanıyor, lütfen bekleyin...');
            return;
        }

        console.log('➕ Yeni router ekliyorum:', newRouter);
        console.log('🔑 Token mevcut:', !!token);
        console.log('🏠 Selected apiary ID:', apiaries[selectedApiaryIndex]._id);
        setLoading(true);

        try {
            const selectedApiaryId = apiaries[selectedApiaryIndex]._id;

            const requestData = {
                routerId: newRouter.routerId,
                apiaryId: selectedApiaryId,
                sensors: [{
                    sensorId: newRouter.sensorId,
                    sensorType: newRouter.sensorType,
                    isActive: true
                }],
                description: newRouter.description,
                isActive: true
            };

            console.log('📤 Request data:', requestData);

            const response = await fetch('/api/routers', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            });

            console.log('📡 Response status:', response.status);
            console.log('📡 Response ok:', response.ok);

            const result = await response.json();
            console.log('📋 Response result:', result);

            if (response.ok && result.success) {
                setMessage(`✅ Router ${newRouter.routerId} başarıyla eklendi!`);
                // Formu temizle
                setNewRouter({
                    routerId: '',
                    sensorId: '',
                    sensorType: 'BMP280',
                    description: ''
                });
                setShowAddRouter(false);
                await loadAllRouters(); // Router listesini yenile
            } else {
                setMessage('❌ Router eklenemedi: ' + (result.message || 'Bilinmeyen hata'));
            }
        } catch (error) {
            console.error('❌ Router ekleme hatası:', error);
            setMessage('❌ Router ekleme hatası: ' + error.message);
        } finally {
            setLoading(false);
            setTimeout(() => setMessage(''), 5000);
        }
    };

    // Router sil
    const deleteRouter = async (routerId) => {
        console.log(`🗑️ Router ${routerId}'ı siliyorum...`);
        setLoading(true);

        try {
            const response = await fetch(`/api/routers/${routerId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const result = await response.json();

            if (response.ok && result.success) {
                setMessage(`✅ Router ${routerId} başarıyla silindi!`);
                await loadAllRouters();
            } else {
                setMessage('❌ Router silinemedi: ' + (result.message || 'Bilinmeyen hata'));
            }
        } catch (error) {
            console.error('❌ Router silme hatası:', error);
            setMessage('❌ Router silme hatası: ' + error.message);
        } finally {
            setLoading(false);
            setTimeout(() => setMessage(''), 5000);
        }
    };

    // Komponent yüklendiğinde verileri çek
    useEffect(() => {
        loadAllRouters();
    }, []);

    return (
        <div className="space-y-6">
            {/* Debug Bilgisi */}
            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-2 rounded text-xs">
                <strong>Durum:</strong> Arılık: {apiaries.length}, Router: {allRouters.length},
                Seçili: {selectedApiaryIndex !== null ? apiaries[selectedApiaryIndex].name : 'Yok'} → {selectedHiveIndex !== null ? apiaries[selectedApiaryIndex]?.hives[selectedHiveIndex]?.name : 'Yok'}
            </div>

            {/* Header */}
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2">
                    🔧 Kovan Router Tanımlama Sistemi
                </h3>
                <p className="text-blue-700 dark:text-blue-300 text-sm">
                    Her kovan için 4 adet router tanımlayın. Her router kendine özel Router ID ve Sensor ID'ye sahiptir.
                </p>
            </div>

            {/* Mesaj */}
            {message && (
                <div className={`p-3 rounded-lg ${message.includes('✅')
                    ? 'bg-green-50 text-green-800 border border-green-300'
                    : 'bg-red-50 text-red-800 border border-red-300'
                    }`}>
                    {message}
                </div>
            )}

            {/* Adım 1: Arılık Seçimi */}
            <div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                    📍 Adım 1: Arılık Seçin
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {apiaries.map((apiary, index) => (
                        <div
                            key={index}
                            onClick={() => {
                                setSelectedApiaryIndex(index);
                                setSelectedHiveIndex(null);
                            }}
                            className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${selectedApiaryIndex === index
                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
                                }`}
                        >
                            <div className="flex items-center space-x-3">
                                <span className="text-2xl">🏠</span>
                                <div>
                                    <h5 className="font-semibold text-gray-900 dark:text-gray-100">
                                        {apiary.name}
                                    </h5>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        {apiary.hives?.length || apiary.hiveCount || 0} Kovan
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Adım 2: Kovan Seçimi */}
            {selectedApiaryIndex !== null && (
                <div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-4">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                        🏠 Adım 2: {apiaries[selectedApiaryIndex].name} - Kovan Seçin
                    </h4>

                    {apiaries[selectedApiaryIndex].hives?.length === 0 ? (
                        <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                            <p>Bu arılıkta henüz kovan eklenmemiş</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {apiaries[selectedApiaryIndex].hives?.map((hive, index) => (
                                <div
                                    key={index}
                                    onClick={() => setSelectedHiveIndex(index)}
                                    className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${selectedHiveIndex === index
                                        ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                                        : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
                                        }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-3">
                                            <span className="text-xl">🏠</span>
                                            <div>
                                                <h6 className="font-medium text-gray-900 dark:text-gray-100">
                                                    {hive.name}
                                                </h6>
                                            </div>
                                        </div>
                                        <span className={`text-xs px-2 py-1 rounded ${allRouters.filter(r => r.apiaryId === apiaries[selectedApiaryIndex]._id).length >= 4
                                            ? 'bg-green-100 text-green-700'
                                            : 'bg-yellow-100 text-yellow-700'
                                            }`}>
                                            {allRouters.filter(r => r.apiaryId === apiaries[selectedApiaryIndex]._id).length}/4
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Adım 3: Kovan Router Tanımlama */}
            {selectedApiaryIndex !== null && selectedHiveIndex !== null && (
                <div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                            ⚙️ Adım 3: {apiaries[selectedApiaryIndex].hives[selectedHiveIndex].name} - Router Tanımlama
                        </h4>
                    </div>

                    <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded">
                        <h5 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">📋 Gereksinimler:</h5>
                        <p className="text-sm text-blue-700 dark:text-blue-300">
                            Bu kovan için 4 adet router tanımlanmalıdır. Her router farklı Router ID ve Sensor ID'ye sahip olmalıdır.
                        </p>
                    </div>

                    {/* Mevcut Router'lar */}
                    <div className="mb-6">
                        <h5 className="text-md font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center">
                            📡 Bu Kovanın Router'ları
                            <span className="ml-2 text-xs bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded">
                                {allRouters.filter(r => r.apiaryId === apiaries[selectedApiaryIndex]?._id).length}/4 Router
                            </span>
                        </h5>

                        {allRouters.filter(r => r.apiaryId === apiaries[selectedApiaryIndex]?._id).length === 0 ? (
                            <div className="text-center text-gray-500 dark:text-gray-400 py-8 bg-gray-50 dark:bg-gray-700 rounded border-2 border-dashed">
                                <p className="text-lg mb-2">🔧 Bu Kovan İçin Router Tanımlanmamış</p>
                                <p className="text-sm">Bu kovan için 4 adet router eklemeniz gerekiyor.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {allRouters
                                    .filter(r => r.apiaryId === apiaries[selectedApiaryIndex]?._id)
                                    .map((router, index) => (
                                        <div key={router._id || index} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 bg-gray-50 dark:bg-gray-700">
                                            <div className="flex items-center justify-between mb-3">
                                                <h6 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center">
                                                    🔌 Router {router.routerId}
                                                    <span className="ml-2 text-xs bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200 px-2 py-1 rounded">
                                                        #{index + 1}/4
                                                    </span>
                                                </h6>
                                                <button
                                                    onClick={() => {
                                                        if (window.confirm(`Router ${router.routerId}'ı silmek istediğinizden emin misiniz?`)) {
                                                            deleteRouter(router.routerId);
                                                        }
                                                    }}
                                                    disabled={loading}
                                                    className="px-2 py-1 bg-red-500 hover:bg-red-600 text-white text-xs rounded transition-colors disabled:opacity-50"
                                                >
                                                    🗑️ Sil
                                                </button>
                                            </div>

                                            <div className="space-y-2">
                                                {router.sensors?.map((sensor, sIndex) => (
                                                    <div key={sIndex} className="bg-white dark:bg-gray-600 p-3 rounded border">
                                                        <div className="flex items-center justify-between">
                                                            <div>
                                                                <span className="font-mono text-blue-600 dark:text-blue-400 font-semibold">
                                                                    Sensor ID: {sensor.sensorId}
                                                                </span>
                                                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                                    Tip: {sensor.sensorType}
                                                                </div>
                                                                {router.description && (
                                                                    <div className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                                                                        {router.description}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <span className={`text-xs px-2 py-1 rounded ${router.isActive
                                                                ? 'bg-green-100 text-green-700'
                                                                : 'bg-red-100 text-red-700'
                                                                }`}>
                                                                {router.isActive ? '🟢' : '🔴'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        )}
                    </div>

                    {/* Yeni Router Ekleme */}
                    {allRouters.filter(r => r.apiaryId === apiaries[selectedApiaryIndex]?._id).length < 4 && (
                        <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 mb-6">
                            <div className="flex items-center justify-between mb-4">
                                <h5 className="text-md font-semibold text-gray-900 dark:text-gray-100">
                                    ➕ Yeni Router Ekle
                                </h5>
                                <button
                                    onClick={() => setShowAddRouter(!showAddRouter)}
                                    className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded transition-colors"
                                >
                                    {showAddRouter ? '❌ İptal' : '➕ Router Ekle'}
                                </button>
                            </div>

                            {showAddRouter && (
                                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                Router ID <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={newRouter.routerId}
                                                onChange={(e) => setNewRouter({ ...newRouter, routerId: e.target.value })}
                                                placeholder="örn: 111"
                                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                Sensor ID <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={newRouter.sensorId}
                                                onChange={(e) => setNewRouter({ ...newRouter, sensorId: e.target.value })}
                                                placeholder="örn: 1111"
                                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                Sensor Tipi
                                            </label>
                                            <select
                                                value={newRouter.sensorType}
                                                onChange={(e) => setNewRouter({ ...newRouter, sensorType: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                            >
                                                <option value="BMP280">BMP280 (Basınç/Sıcaklık)</option>
                                                <option value="DHT22">DHT22 (Nem/Sıcaklık)</option>
                                                <option value="DS18B20">DS18B20 (Sıcaklık)</option>
                                                <option value="MQ2">MQ2 (Gaz Sensörü)</option>
                                                <option value="HX711">HX711 (Ağırlık Sensörü) ⚖️</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                Açıklama (İsteğe Bağlı)
                                            </label>
                                            <input
                                                type="text"
                                                value={newRouter.description}
                                                onChange={(e) => setNewRouter({ ...newRouter, description: e.target.value })}
                                                placeholder="örn: Kovan dış sıcaklık sensörü"
                                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-3">
                                        <button
                                            onClick={addNewRouter}
                                            disabled={loading || !newRouter.routerId || !newRouter.sensorId}
                                            className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {loading ? '⏳ Ekleniyor...' : '✅ Router Ekle'}
                                        </button>
                                        <span className="text-xs text-gray-500 dark:text-gray-400">
                                            Kalan: {4 - allRouters.filter(r => r.apiaryId === apiaries[selectedApiaryIndex]?._id).length} router
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Tamamlanma Durumu */}
                    {allRouters.filter(r => r.apiaryId === apiaries[selectedApiaryIndex]?._id).length === 4 && (
                        <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-300 dark:border-green-600 rounded-lg text-center">
                            <h6 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                                🎉 Tebrikler! Bu Kovan İçin 4 Router Tanımlandı
                            </h6>
                            <p className="text-sm text-green-700 dark:text-green-300">
                                Bu kovan artık tam donanımlı ve veri toplamaya hazır.
                            </p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default MultiRouterHiveForm;
