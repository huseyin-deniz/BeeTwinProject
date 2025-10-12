import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import Header from '../../partials/Header';
import Sidebar from '../../partials/Sidebar';

function HiveInspection() {
    const { user, apiaries } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Form state
    const [selectedApiary, setSelectedApiary] = useState('');
    const [selectedHive, setSelectedHive] = useState('');
    const [hives, setHives] = useState([]);
    const [inspectionForm, setInspectionForm] = useState({
        date: new Date().toISOString().split('T')[0],
        queenPresent: true,
        population: 'medium',
        broodPattern: 'good',
        temperament: 'calm',
        actions: [],
        notes: '',
        weather: 'sunny'
    });

    // History state
    const [inspectionHistory, setInspectionHistory] = useState([]);
    const [loading, setLoading] = useState(false);

    // Arılık seçildiğinde kovanları getir
    useEffect(() => {
        if (selectedApiary) {
            setSelectedHive(''); // Kovan seçimini sıfırla
            setInspectionHistory([]); // Geçmişi temizle
            fetchHives(selectedApiary);
        }
    }, [selectedApiary]);

    // Kovan seçildiğinde geçmiş kayıtları getir
    useEffect(() => {
        if (selectedHive) {
            fetchInspectionHistory(selectedHive);
        }
    }, [selectedHive]);

    const fetchHives = async (apiaryId) => {
        try {
            const response = await fetch(`/api/apiaries/${apiaryId}/hives`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                setHives(data.hives || []); // 🔧 Backend'ten gelen yapıya uygun düzeltme
            } else {
                setHives([]); // Hata durumunda boş array
            }
        } catch (error) {
            console.error('Kovan listesi alınamadı:', error);
            setHives([]); // Hata durumunda boş array
        }
    };

    const fetchInspectionHistory = async (hiveId) => {
        try {
            const response = await fetch(`/api/hives/${hiveId}/inspections`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                setInspectionHistory(data.inspections || []);
            }
        } catch (error) {
            console.error('Muayene geçmişi alınamadı:', error);
            setInspectionHistory([]);
        }
    };

    const handleInputChange = (field, value) => {
        setInspectionForm(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleActionToggle = (action) => {
        setInspectionForm(prev => ({
            ...prev,
            actions: prev.actions.includes(action)
                ? prev.actions.filter(a => a !== action)
                : [...prev.actions, action]
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedHive) {
            alert('Lütfen bir kovan seçin');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`/api/hives/${selectedHive}/inspections`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(inspectionForm)
            });

            if (response.ok) {
                const result = await response.json();
                alert('Muayene kaydı başarıyla eklendi!');

                // Form'u resetle
                setInspectionForm({
                    date: new Date().toISOString().split('T')[0],
                    queenPresent: true,
                    population: 'medium',
                    broodPattern: 'good',
                    temperament: 'calm',
                    actions: [],
                    notes: '',
                    weather: 'sunny'
                });

                // Geçmişi yenile
                fetchInspectionHistory(selectedHive);
            } else {
                const error = await response.json();
                alert('Hata: ' + error.message);
            }
        } catch (error) {
            console.error('Muayene kaydı hatası:', error);
            alert('Kayıt sırasında hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex h-screen overflow-hidden">
            <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

            <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
                <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

                <main>
                    <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">

                        {/* Page Header */}
                        <div className="sm:flex sm:justify-between sm:items-center mb-8">
                            <div className="mb-4 sm:mb-0">
                                <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">
                                    🔍 Kovan Muayene & Bakım Kayıtları
                                </h1>
                                <p className="text-gray-600 dark:text-gray-400">
                                    Kovanlarınızın muayene ve bakım kayıtlarını basit şekilde tutun
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">

                            {/* Sol Taraf - Yeni Kayıt Formu */}
                            <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-6">
                                <div className="mb-6">
                                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">
                                        📝 Yeni Muayene Kaydı
                                    </h2>
                                    <p className="text-gray-600 dark:text-gray-400">
                                        Kovan muayenenizi kaydedin
                                    </p>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-4">

                                    {/* Arılık Seçimi */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            🏡 Arılık Seçin
                                        </label>
                                        <select
                                            value={selectedApiary}
                                            onChange={(e) => setSelectedApiary(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-100"
                                            required
                                        >
                                            <option value="">Arılık seçin...</option>
                                            {apiaries?.map(apiary => (
                                                <option key={apiary._id} value={apiary._id}>
                                                    {apiary.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Kovan Seçimi */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            🍯 Kovan Seçin
                                        </label>
                                        <select
                                            value={selectedHive}
                                            onChange={(e) => setSelectedHive(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-100"
                                            required
                                            disabled={!selectedApiary}
                                        >
                                            <option value="">Kovan seçin...</option>
                                            {hives.map(hive => (
                                                <option key={hive._id} value={hive._id}>
                                                    {hive.name || `Kovan #${hive.number}`}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Muayene Tarihi */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            📅 Muayene Tarihi
                                        </label>
                                        <input
                                            type="date"
                                            value={inspectionForm.date}
                                            onChange={(e) => handleInputChange('date', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-100"
                                            required
                                        />
                                    </div>

                                    {/* Ana Arı Kontrolü */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            👑 Ana Arı Durumu
                                        </label>
                                        <div className="flex space-x-4">
                                            <label className="flex items-center">
                                                <input
                                                    type="radio"
                                                    name="queenPresent"
                                                    checked={inspectionForm.queenPresent === true}
                                                    onChange={() => handleInputChange('queenPresent', true)}
                                                    className="mr-2"
                                                />
                                                ✅ Var
                                            </label>
                                            <label className="flex items-center">
                                                <input
                                                    type="radio"
                                                    name="queenPresent"
                                                    checked={inspectionForm.queenPresent === false}
                                                    onChange={() => handleInputChange('queenPresent', false)}
                                                    className="mr-2"
                                                />
                                                ❌ Yok
                                            </label>
                                        </div>
                                    </div>

                                    {/* Popülasyon */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            🐝 Arı Popülasyonu
                                        </label>
                                        <select
                                            value={inspectionForm.population}
                                            onChange={(e) => handleInputChange('population', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-100"
                                        >
                                            <option value="very-strong">🟢 Çok Güçlü</option>
                                            <option value="strong">🔵 Güçlü</option>
                                            <option value="medium">🟡 Orta</option>
                                            <option value="weak">🟠 Zayıf</option>
                                            <option value="very-weak">🔴 Çok Zayıf</option>
                                        </select>
                                    </div>

                                    {/* Yavrulama Durumu */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            🥚 Yavrulama Kalitesi
                                        </label>
                                        <select
                                            value={inspectionForm.broodPattern}
                                            onChange={(e) => handleInputChange('broodPattern', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-100"
                                        >
                                            <option value="excellent">🌟 Mükemmel</option>
                                            <option value="good">✅ İyi</option>
                                            <option value="poor">⚠️ Zayıf</option>
                                            <option value="patchy">❌ Düzensiz</option>
                                        </select>
                                    </div>

                                    {/* Arı Davranışı */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            😊 Arı Davranışı
                                        </label>
                                        <select
                                            value={inspectionForm.temperament}
                                            onChange={(e) => handleInputChange('temperament', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-100"
                                        >
                                            <option value="calm">😌 Sakin</option>
                                            <option value="normal">😐 Normal</option>
                                            <option value="defensive">😠 Savunmacı</option>
                                            <option value="aggressive">😡 Saldırgan</option>
                                        </select>
                                    </div>

                                    {/* Yapılan İşlemler */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            🔧 Yapılan İşlemler
                                        </label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {[
                                                { key: 'feeding', label: '🍯 Beslenme', icon: '🍯' },
                                                { key: 'treatment', label: '💊 İlaçlama', icon: '💊' },
                                                { key: 'super-added', label: '📦 Süper Ekleme', icon: '📦' },
                                                { key: 'super-removed', label: '📤 Süper Çıkarma', icon: '📤' },
                                                { key: 'requeening', label: '👑 Ana Arı Değişimi', icon: '👑' },
                                                { key: 'cleaning', label: '🧹 Temizlik', icon: '🧹' }
                                            ].map(action => (
                                                <label key={action.key} className="flex items-center p-2 border border-gray-200 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={inspectionForm.actions.includes(action.key)}
                                                        onChange={() => handleActionToggle(action.key)}
                                                        className="mr-2"
                                                    />
                                                    <span className="text-sm">{action.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Hava Durumu */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            🌤️ Hava Durumu
                                        </label>
                                        <select
                                            value={inspectionForm.weather}
                                            onChange={(e) => handleInputChange('weather', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-100"
                                        >
                                            <option value="sunny">☀️ Güneşli</option>
                                            <option value="cloudy">☁️ Bulutlu</option>
                                            <option value="rainy">🌧️ Yağmurlu</option>
                                            <option value="windy">💨 Rüzgarlı</option>
                                        </select>
                                    </div>

                                    {/* Notlar */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                            📝 Notlar ve Gözlemler
                                        </label>
                                        <textarea
                                            value={inspectionForm.notes}
                                            onChange={(e) => handleInputChange('notes', e.target.value)}
                                            placeholder="Özel gözlemlerinizi, dikkat edilmesi gereken durumları not edin..."
                                            rows={4}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-100"
                                        />
                                    </div>

                                    {/* Submit Button */}
                                    <button
                                        type="submit"
                                        disabled={loading || !selectedHive}
                                        className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {loading ? '⏳ Kaydediliyor...' : '💾 Muayene Kaydını Kaydet'}
                                    </button>
                                </form>
                            </div>

                            {/* Sağ Taraf - Geçmiş Kayıtlar */}
                            <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-6">
                                <div className="mb-6">
                                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">
                                        📚 Muayene Geçmişi
                                    </h2>
                                    <p className="text-gray-600 dark:text-gray-400">
                                        {selectedHive ? 'Seçili kovanın muayene kayıtları' : 'Kovan seçin'}
                                    </p>
                                </div>

                                {!selectedHive ? (
                                    <div className="text-center py-12">
                                        <div className="text-6xl mb-4">🍯</div>
                                        <p className="text-gray-500 dark:text-gray-400">
                                            Muayene geçmişini görmek için bir kovan seçin
                                        </p>
                                    </div>
                                ) : inspectionHistory.length === 0 ? (
                                    <div className="text-center py-12">
                                        <div className="text-6xl mb-4">📋</div>
                                        <p className="text-gray-500 dark:text-gray-400">
                                            Bu kovan için henüz muayene kaydı yok
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4 max-h-96 overflow-y-auto">
                                        {inspectionHistory.map((inspection, index) => (
                                            <div key={index} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">

                                                {/* Muayene Başlığı */}
                                                <div className="flex justify-between items-center mb-3">
                                                    <h3 className="font-semibold text-gray-800 dark:text-gray-100">
                                                        📅 {new Date(inspection.date).toLocaleDateString('tr-TR')}
                                                    </h3>
                                                    <span className="text-xs text-gray-500">
                                                        {new Date(inspection.date).toLocaleDateString('tr-TR', {
                                                            weekday: 'long'
                                                        })}
                                                    </span>
                                                </div>

                                                {/* Ana Bulgular */}
                                                <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-600 dark:text-gray-400">Ana Arı:</span>
                                                        <span>{inspection.findings?.queenPresent ? '👑 Var' : '❌ Yok'}</span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-600 dark:text-gray-400">Popülasyon:</span>
                                                        <span>
                                                            {inspection.findings?.population === 'very-strong' ? '🟢 Çok Güçlü' :
                                                                inspection.findings?.population === 'strong' ? '🔵 Güçlü' :
                                                                    inspection.findings?.population === 'medium' ? '🟡 Orta' :
                                                                        inspection.findings?.population === 'weak' ? '🟠 Zayıf' : '🔴 Çok Zayıf'}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-600 dark:text-gray-400">Yavrulama:</span>
                                                        <span>
                                                            {inspection.findings?.broodPattern === 'excellent' ? '🌟 Mükemmel' :
                                                                inspection.findings?.broodPattern === 'good' ? '✅ İyi' :
                                                                    inspection.findings?.broodPattern === 'poor' ? '⚠️ Zayıf' : '❌ Düzensiz'}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-600 dark:text-gray-400">Davranış:</span>
                                                        <span>
                                                            {inspection.findings?.temperament === 'calm' ? '😌 Sakin' :
                                                                inspection.findings?.temperament === 'normal' ? '😐 Normal' :
                                                                    inspection.findings?.temperament === 'defensive' ? '😠 Savunmacı' : '😡 Saldırgan'}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Yapılan İşlemler */}
                                                {inspection.actions && inspection.actions.length > 0 && (
                                                    <div className="mb-3">
                                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Yapılan İşlemler:</span>
                                                        <div className="flex flex-wrap gap-1 mt-1">
                                                            {inspection.actions.map((action, idx) => (
                                                                <span key={idx} className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-xs rounded">
                                                                    {action === 'feeding' ? '🍯 Beslenme' :
                                                                        action === 'treatment' ? '💊 İlaçlama' :
                                                                            action === 'super-added' ? '📦 Süper+' :
                                                                                action === 'super-removed' ? '📤 Süper-' :
                                                                                    action === 'requeening' ? '👑 Ana Arı' :
                                                                                        action === 'cleaning' ? '🧹 Temizlik' : action}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Notlar */}
                                                {inspection.notes && (
                                                    <div className="bg-gray-50 dark:bg-gray-700 rounded-md p-3">
                                                        <p className="text-sm text-gray-700 dark:text-gray-300">
                                                            <strong>📝 Notlar:</strong> {inspection.notes}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Hızlı İstatistikler */}
                        {selectedHive && inspectionHistory.length > 0 && (
                            <div className="mt-8 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-xl p-6">
                                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">
                                    📊 Kovan İstatistikleri
                                </h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                                            {inspectionHistory.length}
                                        </div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400">Toplam Muayene</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                                            {inspectionHistory.filter(i => i.findings?.queenPresent).length}
                                        </div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400">Ana Arı Var</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                                            {inspectionHistory.filter(i => i.actions?.includes('feeding')).length}
                                        </div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400">Beslenme Yapılan</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                                            {Math.round((Date.now() - new Date(inspectionHistory[inspectionHistory.length - 1]?.date)) / (1000 * 60 * 60 * 24)) || 0}
                                        </div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400">Son Muayeneden Gün</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}

export default HiveInspection;
