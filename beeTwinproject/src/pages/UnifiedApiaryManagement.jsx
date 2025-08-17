import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import useRealTimeData from '../hooks/useRealTimeData';

// Components
import Sidebar from '../partials/Sidebar';
import Header from '../partials/Header';
import MultiRouterHiveForm from '../components/MultiRouterHiveForm';

// Services
import ApiService from '../services/api';

/**
 * 🏡 Birleştirilmiş Arılık Yönetimi
 * 
 * Tüm arılık yönetimi işlemlerini tek sayfada toplar:
 * - Arılık listeleme ve yönetimi
 * - Kovan ekleme ve router yapılandırması
 * - Router4 (MQ2) dijital kovan entegrasyonu
 * - Gerçek zamanlı veri görüntüleme
 */

function UnifiedApiaryManagement() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const { user, apiaries, refreshApiaries, loading: authLoading } = useAuth();
    const { sensorData, connectionStatus } = useRealTimeData();

    // State management
    const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'overview');
    const [selectedApiary, setSelectedApiary] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingApiary, setEditingApiary] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Form states
    const [apiaryForm, setApiaryForm] = useState({
        name: '',
        location: '',
        latitude: '',
        longitude: '',
        description: '',
        hiveCount: 10
    });

    // Multi-router sistem için state
    const [multiRouterApiaries, setMultiRouterApiaries] = useState([]);

    // Authentication check
    useEffect(() => {
        if (!authLoading && !user) {
            navigate('/auth');
            return;
        }
    }, [user, authLoading, navigate]);

    // Tab değişikliklerini URL'ye yansıt
    useEffect(() => {
        setSearchParams({ tab: activeTab });
    }, [activeTab, setSearchParams]);

    // İlk arılık seçimi
    useEffect(() => {
        if (apiaries && apiaries.length > 0 && !selectedApiary) {
            setSelectedApiary(apiaries[0]);
        }
    }, [apiaries, selectedApiary]);

    // Multi-router sistem initialization
    useEffect(() => {
        if (apiaries && apiaries.length > 0) {
            // Mevcut arılıkları multi-router formatına çevir - ID'leri koru!
            const converted = apiaries.map(apiary => ({
                _id: apiary._id, // ✅ ID'yi koru!
                id: apiary.id || apiary._id, // ✅ Backup ID
                name: apiary.name,
                location: apiary.location,
                coordinates: apiary.coordinates || { lat: 39.9334, lng: 32.8597 },
                description: apiary.description,
                hiveCount: apiary.hiveCount || 10,
                hives: apiary.hives || []
            }));
            console.log('🔧 Converted apiaries with IDs:', converted);
            setMultiRouterApiaries(converted);
        }
    }, [apiaries]);

    // Form handlers
    const resetForm = () => {
        setApiaryForm({
            name: '',
            location: '',
            latitude: '',
            longitude: '',
            description: '',
            hiveCount: 10
        });
        setEditingApiary(null);
        setShowAddForm(false);
        setError(null);
    };

    const handleAddApiary = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const apiaryData = {
                ...apiaryForm,
                latitude: apiaryForm.latitude ? parseFloat(apiaryForm.latitude) : null,
                longitude: apiaryForm.longitude ? parseFloat(apiaryForm.longitude) : null
            };

            const result = await ApiService.createApiary(apiaryData);

            if (result.success) {
                await refreshApiaries();
                resetForm();
                setActiveTab('overview'); // Genel görünüme dön
            } else {
                setError(result.error || 'Arılık eklenemedi');
            }
        } catch (error) {
            console.error('Arılık ekleme hatası:', error);
            setError('Arılık eklenirken hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const handleEditApiary = (apiary) => {
        setApiaryForm({
            name: apiary.name || '',
            location: apiary.location || '',
            latitude: apiary.coordinates?.latitude?.toString() || '',
            longitude: apiary.coordinates?.longitude?.toString() || '',
            description: apiary.description || '',
            hiveCount: apiary.hiveCount || 10
        });
        setEditingApiary(apiary);
        setShowAddForm(true);
        setActiveTab('add');
    };

    const handleUpdateApiary = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const apiaryData = {
                ...apiaryForm,
                latitude: parseFloat(apiaryForm.latitude) || null,
                longitude: parseFloat(apiaryForm.longitude) || null
            };

            const result = await ApiService.updateApiary(editingApiary._id, apiaryData);

            if (result.success) {
                await refreshApiaries();
                resetForm();
                setActiveTab('overview');
            } else {
                setError(result.error || 'Arılık güncellenemedi');
            }
        } catch (error) {
            console.error('Arılık güncelleme hatası:', error);
            setError('Arılık güncellenirken hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    // Tab navigation
    const tabs = [
        { id: 'overview', name: '📊 Genel Görünüm', icon: '🏡' },
        { id: 'add', name: '➕ Arılık Ekle', icon: '🆕' },
        { id: 'hives', name: '🏠 Kovan Yönetimi', icon: '⚙️' },
        { id: 'router-config', name: '📡 Router Yapılandırma', icon: '🔧' }
    ];

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
                    <p className="text-gray-600">Yükleniyor...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen overflow-hidden">
            <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

            <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
                <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

                <main className="grow">
                    <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-7xl mx-auto">

                        {/* Page Header */}
                        <div className="mb-8">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">
                                        🏡 Arılık Yönetim Merkezi
                                    </h1>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        Arılıklarınızı yönetin, kovanlarınızı yapılandırın
                                    </p>
                                </div>

                                <div className="flex items-center space-x-3">
                                    <div className="flex items-center space-x-2">
                                        <div className={`w-2 h-2 rounded-full ${connectionStatus ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                                        <span className="text-sm text-gray-500">
                                            {connectionStatus ? 'Canlı' : 'Çevrimdışı'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Tabs Navigation */}
                        <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
                            <nav className="flex space-x-8">
                                {tabs.map((tab) => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${activeTab === tab.id
                                            ? 'border-green-500 text-green-600 dark:text-green-400'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                                            }`}
                                    >
                                        <span className="mr-2">{tab.icon}</span>
                                        {tab.name}
                                    </button>
                                ))}
                            </nav>
                        </div>

                        {/* Tab Content */}
                        <div className="space-y-6">

                            {/* Overview Tab */}
                            {activeTab === 'overview' && (
                                <div className="space-y-6">
                                    {/* Statistics Cards */}
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                                            <div className="flex items-center">
                                                <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                                                    <span className="text-xl">🏡</span>
                                                </div>
                                                <div className="ml-3">
                                                    <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                                        {apiaries?.length || 0}
                                                    </div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                                        Toplam Arılık
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                                            <div className="flex items-center">
                                                <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                                                    <span className="text-xl">🍯</span>
                                                </div>
                                                <div className="ml-3">
                                                    <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                                        {apiaries?.reduce((total, apiary) => total + (apiary.hives?.length || 0), 0) || 0}
                                                    </div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                                        Toplam Kovan
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                                            <div className="flex items-center">
                                                <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                                                    <span className="text-xl">📡</span>
                                                </div>
                                                <div className="ml-3">
                                                    <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                                        {sensorData?.filter(data => data.routerId).length || 0}
                                                    </div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                                        Aktif Router
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                                            <div className="flex items-center">
                                                <div className="p-2 bg-orange-100 dark:bg-orange-900/20 rounded-lg">
                                                    <span className="text-xl">⚡</span>
                                                </div>
                                                <div className="ml-3">
                                                    <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                                        {connectionStatus ? 'ON' : 'OFF'}
                                                    </div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                                        Sistem Durumu
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Apiary List */}
                                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                                        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                                            <div className="flex items-center justify-between">
                                                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                                                    Arılıklarım
                                                </h3>
                                                <button
                                                    onClick={() => setActiveTab('add')}
                                                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                                                >
                                                    ➕ Yeni Arılık
                                                </button>
                                            </div>
                                        </div>

                                        <div className="p-6">
                                            {apiaries && apiaries.length > 0 ? (
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                                    {apiaries.map((apiary) => (
                                                        <div
                                                            key={apiary._id}
                                                            className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                                                            onClick={() => {
                                                                setSelectedApiary(apiary);
                                                                setActiveTab('hives');
                                                            }}
                                                        >
                                                            <div className="flex items-start justify-between mb-3">
                                                                <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                                                                    {apiary.name}
                                                                </h4>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleEditApiary(apiary);
                                                                    }}
                                                                    className="text-gray-400 hover:text-blue-600 transition-colors"
                                                                >
                                                                    ✏️
                                                                </button>
                                                            </div>

                                                            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                                                                <p>📍 {typeof apiary.location === 'string' ? apiary.location : apiary.location?.address || 'Konum belirtilmemiş'}</p>
                                                                <p>🍯 Kovan: {apiary.hives?.length || 0}/{apiary.hiveCount || 10}</p>
                                                                {apiary.description && (
                                                                    <p className="text-xs">{apiary.description}</p>
                                                                )}
                                                            </div>

                                                            <div className="mt-4 flex justify-between items-center">
                                                                <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">
                                                                    Aktif
                                                                </span>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setSelectedApiary(apiary);
                                                                        setActiveTab('hives');
                                                                    }}
                                                                    className="text-xs text-blue-600 hover:text-blue-800"
                                                                >
                                                                    Kovanları Yönet →
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-center py-12">
                                                    <div className="text-gray-400 mb-4">
                                                        <span className="text-4xl">🏡</span>
                                                    </div>
                                                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                                                        Henüz arılık yok
                                                    </h3>
                                                    <p className="text-gray-500 dark:text-gray-400 mb-6">
                                                        İlk arılığınızı ekleyerek başlayın
                                                    </p>
                                                    <button
                                                        onClick={() => setActiveTab('add')}
                                                        className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                                                    >
                                                        ➕ İlk Arılığı Ekle
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Add Apiary Tab */}
                            {activeTab === 'add' && (
                                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                                    <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                                                {editingApiary ? '✏️ Arılık Düzenle' : '➕ Yeni Arılık Ekle'}
                                            </h3>
                                            <button
                                                onClick={resetForm}
                                                className="text-gray-400 hover:text-gray-600 transition-colors"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    </div>

                                    <form onSubmit={editingApiary ? handleUpdateApiary : handleAddApiary} className="p-6">
                                        {error && (
                                            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                                                <p className="text-red-700 dark:text-red-400">{error}</p>
                                            </div>
                                        )}

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Arılık Adı *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={apiaryForm.name}
                                                    onChange={(e) => setApiaryForm(prev => ({ ...prev, name: e.target.value }))}
                                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                                                    placeholder="Arılık adını giriniz"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Konum *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={apiaryForm.location}
                                                    onChange={(e) => setApiaryForm(prev => ({ ...prev, location: e.target.value }))}
                                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                                                    placeholder="Şehir, bölge"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Enlem
                                                </label>
                                                <input
                                                    type="number"
                                                    step="any"
                                                    value={apiaryForm.latitude}
                                                    onChange={(e) => setApiaryForm(prev => ({ ...prev, latitude: e.target.value }))}
                                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                                                    placeholder="39.9334"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Boylam
                                                </label>
                                                <input
                                                    type="number"
                                                    step="any"
                                                    value={apiaryForm.longitude}
                                                    onChange={(e) => setApiaryForm(prev => ({ ...prev, longitude: e.target.value }))}
                                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                                                    placeholder="32.8597"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Kovan Kapasitesi
                                                </label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={apiaryForm.hiveCount}
                                                    onChange={(e) => setApiaryForm(prev => ({ ...prev, hiveCount: parseInt(e.target.value) || 10 }))}
                                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                                                />
                                            </div>
                                        </div>

                                        <div className="mt-6">
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                Açıklama
                                            </label>
                                            <textarea
                                                rows="3"
                                                value={apiaryForm.description}
                                                onChange={(e) => setApiaryForm(prev => ({ ...prev, description: e.target.value }))}
                                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                                                placeholder="Arılık hakkında kısa açıklama"
                                            />
                                        </div>

                                        <div className="mt-6 flex justify-end space-x-3">
                                            <button
                                                type="button"
                                                onClick={resetForm}
                                                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                            >
                                                İptal
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={loading}
                                                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                                            >
                                                {loading ? 'Kaydediliyor...' : (editingApiary ? 'Güncelle' : 'Kaydet')}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            {/* Hive Management Tab */}
                            {activeTab === 'hives' && (
                                <div className="space-y-6">
                                    {selectedApiary ? (
                                        <div>
                                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
                                                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                                                    🏡 {selectedApiary.name} - Kovan Yönetimi
                                                </h3>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    📍 {typeof selectedApiary.location === 'string' ? selectedApiary.location : selectedApiary.location?.address || 'Konum belirtilmemiş'} | 🍯 {selectedApiary.hives?.length || 0}/{selectedApiary.hiveCount} kovan
                                                </p>
                                            </div>

                                            <MultiRouterHiveForm
                                                apiaries={multiRouterApiaries}
                                                setApiaries={setMultiRouterApiaries}
                                                userId={user?.id}
                                            />
                                        </div>
                                    ) : (
                                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
                                            <div className="text-gray-400 mb-4">
                                                <span className="text-4xl">🏡</span>
                                            </div>
                                            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                                                Arılık Seçin
                                            </h3>
                                            <p className="text-gray-500 dark:text-gray-400 mb-6">
                                                Kovan yönetimi için önce bir arılık seçiniz
                                            </p>
                                            <button
                                                onClick={() => setActiveTab('overview')}
                                                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                                            >
                                                Arılıklara Git
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Router Configuration Tab */}
                            {activeTab === 'router-config' && (
                                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                                        📡 Router Yapılandırması
                                    </h3>

                                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg mb-6">
                                        <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                                            🎯 Router4 (MQ2) Dijital Kovan Entegrasyonu
                                        </h4>
                                        <p className="text-blue-700 dark:text-blue-300 text-sm">
                                            Router ID: <strong>110</strong> | Sensor ID: <strong>1009</strong> |
                                            Address: <strong>58</strong> | Channel: <strong>23</strong>
                                        </p>
                                        <div className="mt-2 text-xs text-blue-600 dark:text-blue-400">
                                            MQ2 Sensör Tipleri: Hidrojen (HC), LPG (LC), CO (CC), Alkol (AC), Propan (PC)
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                        <div className="p-4 border border-gray-200 dark:border-gray-600 rounded-lg">
                                            <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                                                🌡️ Router 107 - BMP280
                                            </h5>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                Sıcaklık, Basınç, Nem
                                            </p>
                                        </div>

                                        <div className="p-4 border border-gray-200 dark:border-gray-600 rounded-lg">
                                            <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                                                💨 Router 108 - MICS4514
                                            </h5>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                CO, NO2 Hava Kalitesi
                                            </p>
                                        </div>

                                        <div className="p-4 border border-gray-200 dark:border-gray-600 rounded-lg">
                                            <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                                                ⚖️ Router 109 - Load Cell
                                            </h5>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                Ağırlık Sensörü (Pasif)
                                            </p>
                                        </div>

                                        <div className="p-4 border border-green-200 dark:border-green-600 rounded-lg bg-green-50 dark:bg-green-900/20">
                                            <h5 className="font-medium text-green-900 dark:text-green-100 mb-2">
                                                🔥 Router 110 - MQ2
                                            </h5>
                                            <p className="text-sm text-green-700 dark:text-green-300">
                                                Gaz Sensörü (Aktif)
                                            </p>
                                            <div className="mt-2 text-xs text-green-600 dark:text-green-400">
                                                📊 {sensorData?.filter(data => data.routerId === '110').length || 0} veri alındı
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                        <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                                            💡 Router Ekleme Rehberi
                                        </h5>
                                        <ol className="text-sm text-gray-600 dark:text-gray-400 space-y-1 list-decimal list-inside">
                                            <li>Kovan Yönetimi sekmesine gidin</li>
                                            <li>Bir arılık seçin</li>
                                            <li>Yeni kovan ekleyin</li>
                                            <li>Router4 (MQ2) için Router ID: <strong>110</strong> girin</li>
                                            <li>Sensor ID: <strong>1009</strong> girin</li>
                                            <li>Sisteminiz otomatik olarak veri almaya başlayacak</li>
                                        </ol>
                                    </div>
                                </div>
                            )}

                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}

export default UnifiedApiaryManagement;
