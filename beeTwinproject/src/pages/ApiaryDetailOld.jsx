import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useParams } from 'react-router-dom';
import Sidebar from '../partials/Sidebar';
import Header from '../partials/Header';
import ApiService from '../services/api';

function ApiaryDetail() {
    const navigate = useNavigate();
    const { apiaryId } = useParams();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [selectedApiary, setSelectedApiary] = useState(null);
    const [hives, setHives] = useState([]);
    const [loadingHives, setLoadingHives] = useState(false);
    const [loadingApiary, setLoadingApiary] = useState(false);
    const [activeTab, setActiveTab] = useState('overview'); // overview, hives, settings
    
    // CRUD State'leri
    const [showEditApiary, setShowEditApiary] = useState(false);
    const [showAddHive, setShowAddHive] = useState(false);
    const [editingHive, setEditingHive] = useState(null);
    const [apiaryForm, setApiaryForm] = useState({
        name: '',
        location: '',
        latitude: '',
        longitude: '',
        description: ''
    });
    const [hiveForm, setHiveForm] = useState({
        name: '',
        description: '',
        status: 'active'
    });

    const { user, userProfile, apiaries, loading, isAuthenticated, isBeekeeper, refreshApiaries } = useAuth();

    // Authentication kontrolü
    useEffect(() => {
        if (!loading && !isAuthenticated) {
            navigate('/');
        }
    }, [isAuthenticated, loading, navigate]);

    // Arılık seçimi ve kovan listesini getirme
    useEffect(() => {
        if (apiaryId && !loading) {
            fetchApiaryDetails(apiaryId);
        }
    }, [apiaryId, loading]);

    // Arılık bilgilerini getir
    const fetchApiaryDetails = async (apId) => {
        setLoadingApiary(true);
        try {
            const response = await fetch(`/api/apiaries/${apId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                setSelectedApiary(data.apiary);
                // Form'u doldur
                setApiaryForm({
                    name: data.apiary.name || '',
                    location: data.apiary.location || '',
                    latitude: data.apiary.coordinates?.latitude?.toString() || '',
                    longitude: data.apiary.coordinates?.longitude?.toString() || '',
                    description: data.apiary.description || ''
                });
                fetchHives(apId);
            } else {
                console.error('Arılık bilgileri getirilemedi');
                navigate('/apiaries');
            }
        } catch (error) {
            console.error('Arılık bilgileri getirme hatası:', error);
            navigate('/apiaries');
        }
        setLoadingApiary(false);
    };

    const fetchHives = async (apId) => {
        setLoadingHives(true);
        try {
            const response = await fetch(`/api/apiaries/${apId}/hives`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                setHives(data.hives || []);
            }
        } catch (error) {
            console.error('Kovanlar getirilemedi:', error);
        }
        setLoadingHives(false);
    };

    // Form input handler'ları
    const handleApiaryInputChange = (e) => {
        const { name, value } = e.target;
        setApiaryForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleHiveInputChange = (e) => {
        const { name, value } = e.target;
        setHiveForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // CRUD İşlemleri
    const handleUpdateApiary = async (e) => {
        e.preventDefault();
        setLoadingApiary(true);

        try {
            const result = await ApiService.updateApiary(apiaryId, {
                ...apiaryForm,
                latitude: parseFloat(apiaryForm.latitude) || null,
                longitude: parseFloat(apiaryForm.longitude) || null
            });

            if (result.success) {
                await refreshApiaries();
                await fetchApiaryDetails(apiaryId);
                setShowEditApiary(false);
                alert('Arılık başarıyla güncellendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Arılık güncelleme hatası:', error);
            alert('Arılık güncellenirken bir hata oluştu');
        } finally {
            setLoadingApiary(false);
        }
    };

    const handleDeleteApiary = async () => {
        if (!window.confirm(`"${selectedApiary?.name}" arılığını silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) {
            return;
        }

        setLoadingApiary(true);
        try {
            const result = await ApiService.deleteApiary(apiaryId);
            if (result.success) {
                await refreshApiaries();
                navigate('/apiaries');
                alert('Arılık başarıyla silindi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Arılık silme hatası:', error);
            alert('Arılık silinirken bir hata oluştu');
        } finally {
            setLoadingApiary(false);
        }
    };

    const handleAddHive = async (e) => {
        e.preventDefault();
        setLoadingHives(true);

        try {
            const result = await ApiService.createHive(apiaryId, hiveForm);
            if (result.success) {
                await refreshApiaries();
                await fetchHives(apiaryId);
                setShowAddHive(false);
                resetHiveForm();
                alert('Kovan başarıyla eklendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Kovan ekleme hatası:', error);
            alert('Kovan eklenirken bir hata oluştu');
        } finally {
            setLoadingHives(false);
        }
    };

    const handleEditHive = (hive) => {
        setHiveForm({
            name: hive.name || '',
            description: hive.description || '',
            status: hive.status || 'active'
        });
        setEditingHive(hive);
        setShowAddHive(true);
    };

    const handleUpdateHive = async (e) => {
        e.preventDefault();
        setLoadingHives(true);

        try {
            const result = await ApiService.updateHive(editingHive._id, hiveForm);
            if (result.success) {
                await refreshApiaries();
                await fetchHives(apiaryId);
                setShowAddHive(false);
                resetHiveForm();
                alert('Kovan başarıyla güncellendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Kovan güncelleme hatası:', error);
            alert('Kovan güncellenirken bir hata oluştu');
        } finally {
            setLoadingHives(false);
        }
    };

    const handleDeleteHive = async (hiveId, hiveName) => {
        if (!window.confirm(`"${hiveName}" kovanını silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) {
            return;
        }

        setLoadingHives(true);
        try {
            const result = await ApiService.deleteHive(hiveId);
            if (result.success) {
                await refreshApiaries();
                await fetchHives(apiaryId);
                alert('Kovan başarıyla silindi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Kovan silme hatası:', error);
            alert('Kovan silinirken bir hata oluştu');
        } finally {
            setLoadingHives(false);
        }
    };

    const resetHiveForm = () => {
        setHiveForm({
            name: '',
            description: '',
            status: 'active'
        });
        setEditingHive(null);
    };
        try {
            const response = await fetch(`/api/apiaries/${selectedApiary._id}/hives`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    ...newHive,
                    number: getNextHiveNumber(),
                    apiary: selectedApiary._id
                })
            });

            if (response.ok) {
                const data = await response.json();
                setHives(prev => [...prev, data.hive]);
                setShowAddHive(false);
                setNewHive({ type: 'langstroth', sensorId: '', routerId: '' });

                // Arılık listesini yenile (sidebar'daki kovan sayısını güncellemek için)
                await refreshApiaries();
            } else {
                alert('Kovan eklenirken hata oluştu');
            }
        } catch (error) {
            console.error('Kovan ekleme hatası:', error);
            alert('Kovan eklenirken hata oluştu');
        }
    };

    if (loading || loadingApiary) {
        return (
            <div className="flex h-screen bg-amber-50 dark:bg-gray-900">
                <div className="m-auto text-center">
                    <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-amber-600 mx-auto"></div>
                    <p className="mt-4 text-amber-800 dark:text-amber-200">
                        {loadingApiary ? 'Arılık detayları yükleniyor...' : 'Yükleniyor...'}
                    </p>
                </div>
            </div>
        );
    }

    if (!selectedApiary) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="text-center">
                    <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
                        Arılık bulunamadı
                    </h2>
                    <button
                        onClick={() => navigate('/apiaries')}
                        className="mt-4 btn bg-amber-500 hover:bg-amber-600 text-white"
                    >
                        Arılık Listesine Dön
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-[100dvh] overflow-hidden">
            <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

            <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
                <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

                <main className="grow">
                    <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">

                        {/* Header */}
                        <div className="sm:flex sm:justify-between sm:items-center mb-8">
                            <div className="mb-4 sm:mb-0">
                                <div className="flex items-center gap-3 mb-2">
                                    <button
                                        onClick={() => navigate('/apiaries')}
                                        className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                                    >
                                        ← Geri
                                    </button>
                                    <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">
                                        🏡 {selectedApiary.name}
                                    </h1>
                                </div>
                                <p className="text-gray-600 dark:text-gray-400">
                                    📍 {selectedApiary.location?.city || 'Konum belirtilmemiş'} • {hives.length} kovan
                                </p>
                            </div>

                            <div className="grid grid-flow-col sm:auto-cols-max justify-start sm:justify-end gap-2">
                                <button
                                    onClick={() => setShowAddHive(true)}
                                    className="btn bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white"
                                >
                                    <svg className="fill-current shrink-0 xs:hidden" width="16" height="16" viewBox="0 0 16 16">
                                        <path d="M15 7H9V1c0-.6-.4-1-1-1S7 .4 7 1v6H1c-.6 0-1 .4-1 1s.4 1 1 1h6v6c0 .6.4 1 1 1s1-.4 1-1V9h6c.6 0 1-.4 1-1s-.4-1-1-1z" />
                                    </svg>
                                    <span className="max-xs:sr-only">Kovan #{getNextHiveNumber()} Ekle</span>
                                </button>
                            </div>
                        </div>

                        {/* Tab Navigation */}
                        <div className="border-b border-gray-200 dark:border-gray-700 mb-8">
                            <nav className="-mb-px flex space-x-8">
                                <button
                                    onClick={() => setActiveTab('overview')}
                                    className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'overview'
                                        ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                                        }`}
                                >
                                    📊 Genel Bakış
                                </button>
                                <button
                                    onClick={() => setActiveTab('hives')}
                                    className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'hives'
                                        ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                                        }`}
                                >
                                    🐝 Kovanlar ({hives.length})
                                </button>
                                <button
                                    onClick={() => setActiveTab('analytics')}
                                    className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'analytics'
                                        ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                                        }`}
                                >
                                    📈 Analitik
                                </button>
                                <button
                                    onClick={() => setActiveTab('settings')}
                                    className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'settings'
                                        ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                                        }`}
                                >
                                    ⚙️ Ayarlar
                                </button>
                            </nav>
                        </div>

                        {/* Tab Content */}
                        {activeTab === 'overview' && (
                            <div className="space-y-6">
                                {/* İstatistik Kartları */}
                                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                    <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-blue-100 text-sm font-medium">Toplam Kovan</p>
                                                <p className="text-3xl font-bold">{hives.length}</p>
                                            </div>
                                            <div className="bg-blue-400/30 p-3 rounded-lg">
                                                <span className="text-2xl">🐝</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-green-100 text-sm font-medium">Aktif Kovan</p>
                                                <p className="text-3xl font-bold">{hives.filter(h => h.isActive !== false).length}</p>
                                            </div>
                                            <div className="bg-green-400/30 p-3 rounded-lg">
                                                <span className="text-2xl">✅</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl p-6 text-white">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-amber-100 text-sm font-medium">Sensörlü Kovan</p>
                                                <p className="text-3xl font-bold">{hives.filter(h => h.sensorId).length}</p>
                                            </div>
                                            <div className="bg-amber-400/30 p-3 rounded-lg">
                                                <span className="text-2xl">📡</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-purple-100 text-sm font-medium">Router Sayısı</p>
                                                <p className="text-3xl font-bold">{new Set(hives.filter(h => h.routerId).map(h => h.routerId)).size}</p>
                                            </div>
                                            <div className="bg-purple-400/30 p-3 rounded-lg">
                                                <span className="text-2xl">📶</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Arılık Bilgileri */}
                                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
                                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4">
                                        📍 Arılık Bilgileri
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <dl className="space-y-4">
                                                <div>
                                                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Arılık Adı</dt>
                                                    <dd className="text-lg text-gray-900 dark:text-gray-100">{selectedApiary.name}</dd>
                                                </div>
                                                {selectedApiary.location?.city && (
                                                    <div>
                                                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Şehir</dt>
                                                        <dd className="text-lg text-gray-900 dark:text-gray-100">{selectedApiary.location.city}</dd>
                                                    </div>
                                                )}
                                                {selectedApiary.description && (
                                                    <div>
                                                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Açıklama</dt>
                                                        <dd className="text-lg text-gray-900 dark:text-gray-100">{selectedApiary.description}</dd>
                                                    </div>
                                                )}
                                            </dl>
                                        </div>
                                        <div>
                                            <dl className="space-y-4">
                                                <div>
                                                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Oluşturma Tarihi</dt>
                                                    <dd className="text-lg text-gray-900 dark:text-gray-100">
                                                        {new Date(selectedApiary.createdAt).toLocaleDateString('tr-TR')}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Durum</dt>
                                                    <dd className={`text-lg font-medium ${selectedApiary.isActive !== false
                                                        ? 'text-green-600 dark:text-green-400'
                                                        : 'text-red-600 dark:text-red-400'
                                                        }`}>
                                                        {selectedApiary.isActive !== false ? '✅ Aktif' : '⚠️ Pasif'}
                                                    </dd>
                                                </div>
                                                {selectedApiary.location?.coordinates && (
                                                    <div>
                                                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Koordinatlar</dt>
                                                        <dd className="text-sm text-gray-900 dark:text-gray-100">
                                                            {selectedApiary.location.coordinates.latitude?.toFixed(6)}, {selectedApiary.location.coordinates.longitude?.toFixed(6)}
                                                        </dd>
                                                    </div>
                                                )}
                                            </dl>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'hives' && (
                            <div>
                                {loadingHives ? (
                                    <div className="text-center py-12">
                                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500 mx-auto mb-4"></div>
                                        <p className="text-gray-600 dark:text-gray-400">Kovanlar yükleniyor...</p>
                                    </div>
                                ) : hives.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                        {hives
                                            .sort((a, b) => (a.number || 0) - (b.number || 0))
                                            .map((hive) => (
                                                <div key={hive._id} className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-xl transition-all duration-300 hover:border-amber-300">
                                                    {/* Kovan Header */}
                                                    <div className="flex items-center justify-between mb-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-orange-500 rounded-lg flex items-center justify-center text-white font-bold text-lg">
                                                                #{hive.number || 1}
                                                            </div>
                                                            <div>
                                                                <h3 className="font-semibold text-gray-800 dark:text-gray-100">
                                                                    Kovan #{hive.number || 1}
                                                                </h3>
                                                                <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                                                                    {hive.type || 'Langstroth'}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        {/* Durum Badge */}
                                                        <div className={`px-3 py-1 rounded-full text-xs font-medium ${hive.isActive === false
                                                            ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                                                            : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                                                            }`}>
                                                            {hive.isActive === false ? '⚠️ Pasif' : '✅ Aktif'}
                                                        </div>
                                                    </div>

                                                    {/* Dijital İkiz Bilgisi */}
                                                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-3 mb-4">
                                                        <div className="flex items-center justify-between">
                                                            <div>
                                                                <div className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-1">🔗 Dijital İkiz</div>
                                                                {hive.sensorId && hive.routerId ? (
                                                                    <div className="text-xs text-blue-600 dark:text-blue-400">
                                                                        <div>📡 Sensör: {hive.sensorId}</div>
                                                                        <div>📶 Router: {hive.routerId}</div>
                                                                    </div>
                                                                ) : (
                                                                    <div className="text-xs text-gray-500 dark:text-gray-400">
                                                                        Yapılandırılmamış
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <button
                                                                onClick={() => navigate(`/hives/${hive._id}/digital-twin`)}
                                                                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${hive.sensorId && hive.routerId
                                                                    ? 'bg-blue-500 hover:bg-blue-600 text-white'
                                                                    : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                                                                    }`}
                                                            >
                                                                {hive.sensorId && hive.routerId ? '👁️ Görüntüle' : '⚙️ Yapılandır'}
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {/* Son Güncelleme */}
                                                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                                                        📅 {new Date(hive.createdAt).toLocaleDateString('tr-TR')} tarihinde oluşturuldu
                                                    </div>

                                                    {/* Aksiyonlar */}
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => navigate(`/hives/${hive._id}/detail`)}
                                                            className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white py-2 px-3 rounded-lg text-sm font-medium transition-all"
                                                        >
                                                            📊 Detaylar
                                                        </button>
                                                        <button
                                                            onClick={() => navigate(`/hives/${hive._id}/edit`)}
                                                            className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 py-2 px-3 rounded-lg text-sm transition-all"
                                                        >
                                                            ⚙️
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-16">
                                        <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-6">
                                            <span className="text-4xl">🐝</span>
                                        </div>
                                        <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
                                            Henüz kovan bulunmuyor
                                        </h3>
                                        <p className="text-gray-600 dark:text-gray-400 mb-6">
                                            {selectedApiary.name} arılığında henüz kovan eklenmemiş. İlk kovanınızı ekleyerek başlayın!
                                        </p>
                                        <button
                                            onClick={() => setShowAddHive(true)}
                                            className="btn bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white"
                                        >
                                            <svg className="fill-current shrink-0 mr-2" width="16" height="16" viewBox="0 0 16 16">
                                                <path d="M15 7H9V1c0-.6-.4-1-1-1S7 .4 7 1v6H1c-.6 0-1 .4-1 1s.4 1 1 1h6v6c0 .6.4 1 1 1s1-.4 1-1V9h6c.6 0 1-.4 1-1s-.4-1-1-1z" />
                                            </svg>
                                            İlk Kovanı Ekle
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'analytics' && (
                            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
                                <div className="text-center py-12">
                                    <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <span className="text-2xl">📈</span>
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-2">
                                        Analitik Özellikleri
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400">
                                        Arılık analitik özellikleri yakında eklenecek
                                    </p>
                                </div>
                            </div>
                        )}

                        {activeTab === 'settings' && (
                            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
                                <div className="text-center py-12">
                                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <span className="text-2xl">⚙️</span>
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-2">
                                        Arılık Ayarları
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400">
                                        Arılık ayarları yakında eklenecek
                                    </p>
                                </div>
                            </div>
                        )}

                    </div>
                </main>

                {/* Kovan Ekleme Modalı */}
                {showAddHive && (
                    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
                        <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setShowAddHive(false)}></div>

                            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

                            <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                                <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                                    <div className="sm:flex sm:items-start">
                                        <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-amber-100 dark:bg-amber-900/30 sm:mx-0 sm:h-10 sm:w-10">
                                            <span className="text-amber-600 dark:text-amber-400 text-xl">🐝</span>
                                        </div>
                                        <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left flex-1">
                                            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-gray-100" id="modal-title">
                                                Yeni Kovan Ekle
                                            </h3>
                                            <div className="mt-2">
                                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                                    {selectedApiary.name} arılığına #{getNextHiveNumber()} numaralı kovan eklenecek
                                                </p>
                                            </div>

                                            <div className="mt-4 space-y-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                        Kovan Tipi
                                                    </label>
                                                    <select
                                                        value={newHive.type}
                                                        onChange={(e) => setNewHive(prev => ({ ...prev, type: e.target.value }))}
                                                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500 dark:bg-gray-700 dark:text-gray-100"
                                                    >
                                                        <option value="langstroth">Langstroth</option>
                                                        <option value="top-bar">Top Bar</option>
                                                        <option value="warre">Warré</option>
                                                        <option value="national">National</option>
                                                        <option value="dadant">Dadant</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                        Sensör ID (İsteğe bağlı)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={newHive.sensorId}
                                                        onChange={(e) => setNewHive(prev => ({ ...prev, sensorId: e.target.value }))}
                                                        placeholder="Örn: BT108-001"
                                                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500 dark:bg-gray-700 dark:text-gray-100"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                        Router ID (İsteğe bağlı)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={newHive.routerId}
                                                        onChange={(e) => setNewHive(prev => ({ ...prev, routerId: e.target.value }))}
                                                        placeholder="Örn: ROUTER-001"
                                                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500 dark:bg-gray-700 dark:text-gray-100"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-700 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                                    <button
                                        type="button"
                                        onClick={handleAddHive}
                                        className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-amber-600 text-base font-medium text-white hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 sm:ml-3 sm:w-auto sm:text-sm"
                                    >
                                        Kovan Ekle
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowAddHive(false)}
                                        className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 dark:border-gray-600 shadow-sm px-4 py-2 bg-white dark:bg-gray-800 text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                                    >
                                        İptal
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}

export default ApiaryDetail;
