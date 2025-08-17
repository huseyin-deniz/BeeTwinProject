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
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');

    // Edit states
    const [showEditApiary, setShowEditApiary] = useState(false);
    const [showAddHive, setShowAddHive] = useState(false);
    const [editingHive, setEditingHive] = useState(null);

    // Form states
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
        status: 'active',
        routerId: '',
        routerType: '',
        sensorType: '',
        sensorId: ''
    });

    const { user, isAuthenticated, isBeekeeper, refreshApiaries } = useAuth();

    // Authentication kontrolü
    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/');
        }
    }, [isAuthenticated, navigate]);

    // Arılık verilerini getir
    useEffect(() => {
        if (apiaryId && isAuthenticated) {
            fetchApiaryDetails();
        }
    }, [apiaryId, isAuthenticated]);

    const fetchApiaryDetails = async () => {
        setLoading(true);
        try {
            const response = await fetch(`/api/apiaries/${apiaryId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                setSelectedApiary(data.apiary);
                setApiaryForm({
                    name: data.apiary.name || '',
                    location: data.apiary.location || '',
                    latitude: data.apiary.coordinates?.latitude?.toString() || '',
                    longitude: data.apiary.coordinates?.longitude?.toString() || '',
                    description: data.apiary.description || ''
                });
                fetchHives();
            } else {
                navigate('/apiaries');
            }
        } catch (error) {
            console.error('Arılık bilgileri getirme hatası:', error);
            navigate('/apiaries');
        } finally {
            setLoading(false);
        }
    };

    const fetchHives = async () => {
        try {
            const response = await fetch(`/api/apiaries/${apiaryId}/hives`, {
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
    };

    // Form handlers
    const handleApiaryInputChange = (e) => {
        const { name, value } = e.target;
        setApiaryForm(prev => ({ ...prev, [name]: value }));
    };

    const handleHiveInputChange = (e) => {
        const { name, value } = e.target;
        setHiveForm(prev => ({ ...prev, [name]: value }));
    };

    // CRUD functions
    const handleUpdateApiary = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const result = await ApiService.updateApiary(apiaryId, {
                ...apiaryForm,
                latitude: parseFloat(apiaryForm.latitude) || null,
                longitude: parseFloat(apiaryForm.longitude) || null
            });

            if (result.success) {
                await refreshApiaries();
                await fetchApiaryDetails();
                setShowEditApiary(false);
                alert('Arılık başarıyla güncellendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            alert('Güncelleme hatası: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteApiary = async () => {
        if (!window.confirm(`"${selectedApiary?.name}" arılığını silmek istediğinizden emin misiniz?`)) {
            return;
        }

        setLoading(true);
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
            alert('Silme hatası: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAddHive = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const result = await ApiService.createHive(apiaryId, hiveForm);
            if (result.success) {
                await refreshApiaries();
                await fetchHives();
                setShowAddHive(false);
                resetHiveForm();
                alert('Kovan başarıyla eklendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            alert('Ekleme hatası: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleEditHive = (hive) => {
        setHiveForm({
            name: hive.name || '',
            description: hive.description || '',
            status: hive.status || 'active',
            routerId: hive.routerId || '',
            routerType: hive.routerType || '',
            sensorType: hive.sensorType || '',
            sensorId: hive.sensorId || ''
        });
        setEditingHive(hive);
        setShowAddHive(true);
    };

    const handleUpdateHive = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const result = await ApiService.updateHive(editingHive._id, hiveForm);
            if (result.success) {
                await refreshApiaries();
                await fetchHives();
                setShowAddHive(false);
                resetHiveForm();
                alert('Kovan başarıyla güncellendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            alert('Güncelleme hatası: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteHive = async (hiveId, hiveName) => {
        if (!window.confirm(`"${hiveName}" kovanını silmek istediğinizden emin misiniz?`)) {
            return;
        }

        setLoading(true);
        try {
            const result = await ApiService.deleteHive(hiveId);
            if (result.success) {
                await refreshApiaries();
                await fetchHives();
                alert('Kovan başarıyla silindi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            alert('Silme hatası: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const resetHiveForm = () => {
        setHiveForm({
            name: '',
            description: '',
            status: 'active',
            routerId: '',
            routerType: '',
            sensorType: '',
            sensorId: ''
        });
        setEditingHive(null);
    };

    if (loading && !selectedApiary) {
        return (
            <div className="flex h-[100dvh] overflow-hidden">
                <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} variant="v2" />
                <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
                    <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} variant="v2" />
                    <main className="grow">
                        <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">
                            <div className="text-center">
                                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                                <p className="mt-2 text-gray-600">Arılık bilgileri yükleniyor...</p>
                            </div>
                        </div>
                    </main>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-[100dvh] overflow-hidden">
            <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} variant="v2" />
            <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
                <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} variant="v2" />
                <main className="grow">
                    <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">

                        {/* Page Header */}
                        <div className="sm:flex sm:justify-between sm:items-center mb-8">
                            <div className="mb-4 sm:mb-0">
                                <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">
                                    🏡 {selectedApiary?.name}
                                </h1>
                                <nav className="text-sm breadcrumbs">
                                    <span className="text-gray-500">
                                        <button
                                            onClick={() => navigate('/apiaries')}
                                            className="text-blue-500 hover:text-blue-600"
                                        >
                                            Arılıklar
                                        </button>
                                        {' > '}
                                        {selectedApiary?.name}
                                    </span>
                                </nav>
                            </div>

                            <div className="flex space-x-3">
                                <button
                                    onClick={() => setShowEditApiary(true)}
                                    className="btn bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg"
                                    disabled={loading}
                                >
                                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                    Arılığı Düzenle
                                </button>
                                <button
                                    onClick={handleDeleteApiary}
                                    className="btn bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg"
                                    disabled={loading}
                                >
                                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                    Sil
                                </button>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="mb-8">
                            <div className="border-b border-gray-200 dark:border-gray-700">
                                <nav className="-mb-px flex space-x-8">
                                    <button
                                        onClick={() => setActiveTab('overview')}
                                        className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'overview'
                                                ? 'border-blue-500 text-blue-600'
                                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                            }`}
                                    >
                                        Genel Bakış
                                    </button>
                                    <button
                                        onClick={() => setActiveTab('hives')}
                                        className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'hives'
                                                ? 'border-blue-500 text-blue-600'
                                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                            }`}
                                    >
                                        Kovanlar ({hives.length})
                                    </button>
                                </nav>
                            </div>
                        </div>

                        {/* Tab Content */}
                        {activeTab === 'overview' && (
                            <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-6">
                                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">
                                    Arılık Bilgileri
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Arılık Adı</p>
                                        <p className="text-lg font-medium text-gray-800 dark:text-gray-100">
                                            {selectedApiary?.name}
                                        </p>
                                    </div>
                                    {selectedApiary?.location && (
                                        <div>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Konum</p>
                                            <p className="text-lg font-medium text-gray-800 dark:text-gray-100">
                                                {typeof selectedApiary.location === 'string'
                                                    ? selectedApiary.location
                                                    : selectedApiary.location?.address || 'Konum bilgisi mevcut'}
                                            </p>
                                        </div>
                                    )}
                                    {selectedApiary?.coordinates && (
                                        <div>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Koordinatlar</p>
                                            <p className="text-lg font-medium text-gray-800 dark:text-gray-100">
                                                {selectedApiary.coordinates.latitude}, {selectedApiary.coordinates.longitude}
                                            </p>
                                        </div>
                                    )}
                                    <div>
                                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Kovan Sayısı</p>
                                        <p className="text-lg font-medium text-gray-800 dark:text-gray-100">
                                            {hives.length}
                                        </p>
                                    </div>
                                </div>
                                {selectedApiary?.description && (
                                    <div className="mt-6">
                                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Açıklama</p>
                                        <p className="text-gray-800 dark:text-gray-100">
                                            {selectedApiary.description}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'hives' && (
                            <div>
                                {/* Add Hive Button */}
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                                        Kovanlar ({hives.length})
                                    </h2>
                                    <button
                                        onClick={() => setShowAddHive(true)}
                                        className="btn bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg"
                                        disabled={loading}
                                    >
                                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                        </svg>
                                        Yeni Kovan Ekle
                                    </button>
                                </div>

                                {/* Hives Grid */}
                                {hives.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {hives.map((hive) => (
                                            <div key={hive._id} className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-6">
                                                <div className="flex justify-between items-start mb-4">
                                                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                                                        🐝 {hive.name}
                                                    </h3>
                                                    <div className="flex space-x-2">
                                                        <button
                                                            onClick={() => handleEditHive(hive)}
                                                            className="text-blue-500 hover:text-blue-600"
                                                            title="Düzenle"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteHive(hive._id, hive.name)}
                                                            className="text-red-500 hover:text-red-600"
                                                            title="Sil"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                                                    <p>
                                                        <span className="font-medium">Durum:</span>
                                                        <span className={`ml-2 px-2 py-1 rounded-full text-xs ${hive.status === 'active' ? 'bg-green-100 text-green-800' :
                                                                hive.status === 'inactive' ? 'bg-gray-100 text-gray-800' :
                                                                    'bg-yellow-100 text-yellow-800'
                                                            }`}>
                                                            {hive.status === 'active' ? 'Aktif' :
                                                                hive.status === 'inactive' ? 'Pasif' : 'Bakımda'}
                                                        </span>
                                                    </p>
                                                    {hive.routerId && (
                                                        <p><span className="font-medium">Router ID:</span> {hive.routerId}</p>
                                                    )}
                                                    {hive.routerType && (
                                                        <p><span className="font-medium">Router Türü:</span> {hive.routerType}</p>
                                                    )}
                                                    {hive.sensorType && (
                                                        <p><span className="font-medium">Sensör Türü:</span> {hive.sensorType}</p>
                                                    )}
                                                    {hive.sensorId && (
                                                        <p><span className="font-medium">Sensör ID:</span> {hive.sensorId}</p>
                                                    )}
                                                    {hive.description && (
                                                        <p><span className="font-medium">Açıklama:</span> {hive.description}</p>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-8 text-center">
                                        <div className="text-gray-400 mb-4">
                                            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                            </svg>
                                        </div>
                                        <p className="text-gray-600 dark:text-gray-400 mb-4">Bu arılıkta henüz kovan yok</p>
                                        <button
                                            onClick={() => setShowAddHive(true)}
                                            className="btn bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg"
                                        >
                                            İlk Kovanınızı Ekleyin
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Edit Apiary Modal */}
                        {showEditApiary && (
                            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                                <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                            Arılığı Düzenle
                                        </h3>
                                        <button
                                            onClick={() => setShowEditApiary(false)}
                                            className="text-gray-400 hover:text-gray-600"
                                        >
                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>

                                    <form onSubmit={handleUpdateApiary}>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Arılık Adı *
                                                </label>
                                                <input
                                                    type="text"
                                                    name="name"
                                                    value={apiaryForm.name}
                                                    onChange={handleApiaryInputChange}
                                                    className="form-input w-full"
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Konum
                                                </label>
                                                <input
                                                    type="text"
                                                    name="location"
                                                    value={apiaryForm.location}
                                                    onChange={handleApiaryInputChange}
                                                    className="form-input w-full"
                                                />
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                        Enlem
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="any"
                                                        name="latitude"
                                                        value={apiaryForm.latitude}
                                                        onChange={handleApiaryInputChange}
                                                        className="form-input w-full"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                        Boylam
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="any"
                                                        name="longitude"
                                                        value={apiaryForm.longitude}
                                                        onChange={handleApiaryInputChange}
                                                        className="form-input w-full"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Açıklama
                                                </label>
                                                <textarea
                                                    name="description"
                                                    value={apiaryForm.description}
                                                    onChange={handleApiaryInputChange}
                                                    rows="3"
                                                    className="form-textarea w-full"
                                                />
                                            </div>
                                        </div>

                                        <div className="flex justify-end space-x-3 mt-6">
                                            <button
                                                type="button"
                                                onClick={() => setShowEditApiary(false)}
                                                className="btn border-gray-200 dark:border-gray-700/60 hover:border-gray-300 dark:hover:border-gray-600 text-gray-800 dark:text-gray-300"
                                            >
                                                İptal
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={loading}
                                                className="btn bg-blue-500 hover:bg-blue-600 text-white"
                                            >
                                                {loading ? 'Kaydediliyor...' : 'Güncelle'}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        )}

                        {/* Add/Edit Hive Modal */}
                        {showAddHive && (
                            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                                <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                            {editingHive ? 'Kovan Düzenle' : 'Yeni Kovan Ekle'}
                                        </h3>
                                        <button
                                            onClick={() => {
                                                setShowAddHive(false);
                                                resetHiveForm();
                                            }}
                                            className="text-gray-400 hover:text-gray-600"
                                        >
                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>

                                    <form onSubmit={editingHive ? handleUpdateHive : handleAddHive}>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Kovan Adı *
                                                </label>
                                                <input
                                                    type="text"
                                                    name="name"
                                                    value={hiveForm.name}
                                                    onChange={handleHiveInputChange}
                                                    className="form-input w-full"
                                                    placeholder="Kovan adını girin"
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Durum
                                                </label>
                                                <select
                                                    name="status"
                                                    value={hiveForm.status}
                                                    onChange={handleHiveInputChange}
                                                    className="form-select w-full"
                                                >
                                                    <option value="active">Aktif</option>
                                                    <option value="inactive">Pasif</option>
                                                    <option value="maintenance">Bakımda</option>
                                                </select>
                                            </div>

                                            {/* Router Configuration */}
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                        Router ID
                                                    </label>
                                                    <input
                                                        type="text"
                                                        name="routerId"
                                                        value={hiveForm.routerId}
                                                        onChange={handleHiveInputChange}
                                                        className="form-input w-full"
                                                        placeholder="Örn: 107, 108"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                        Router Türü
                                                    </label>
                                                    <select
                                                        name="routerType"
                                                        value={hiveForm.routerType}
                                                        onChange={handleHiveInputChange}
                                                        className="form-select w-full"
                                                    >
                                                        <option value="">Router türü seçin</option>
                                                        <option value="BT107">BT107 (Çok sensörlü)</option>
                                                        <option value="BT108">BT108 (Hava kalitesi)</option>
                                                        <option value="Custom">Özel Router</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                        Sensör Türü
                                                    </label>
                                                    <select
                                                        name="sensorType"
                                                        value={hiveForm.sensorType}
                                                        onChange={handleHiveInputChange}
                                                        className="form-select w-full"
                                                    >
                                                        <option value="">Sensör türü seçin</option>
                                                        <option value="BMP280">BMP280 (Sıcaklık/Basınç/Nem)</option>
                                                        <option value="Air Quality">Hava Kalitesi Sensörü</option>
                                                        <option value="Weight">Ağırlık Sensörü</option>
                                                        <option value="Combined">Kombine Sensör</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                        Sensör ID
                                                    </label>
                                                    <input
                                                        type="text"
                                                        name="sensorId"
                                                        value={hiveForm.sensorId}
                                                        onChange={handleHiveInputChange}
                                                        className="form-input w-full"
                                                        placeholder="Örn: 1013, 2001"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Açıklama
                                                </label>
                                                <textarea
                                                    name="description"
                                                    value={hiveForm.description}
                                                    onChange={handleHiveInputChange}
                                                    rows="3"
                                                    className="form-textarea w-full"
                                                    placeholder="Kovan hakkında açıklama"
                                                />
                                            </div>
                                        </div>

                                        <div className="flex justify-end space-x-3 mt-6">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowAddHive(false);
                                                    resetHiveForm();
                                                }}
                                                className="btn border-gray-200 dark:border-gray-700/60 hover:border-gray-300 dark:hover:border-gray-600 text-gray-800 dark:text-gray-300"
                                            >
                                                İptal
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={loading}
                                                className="btn bg-green-500 hover:bg-green-600 text-white"
                                            >
                                                {loading ? 'Kaydediliyor...' : (editingHive ? 'Güncelle' : 'Kaydet')}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        )}

                    </div>
                </main>
            </div>
        </div>
    );
}

export default ApiaryDetail;
