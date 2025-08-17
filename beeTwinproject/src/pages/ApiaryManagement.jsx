import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import ApiService from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

/**
 * Arılık Yönetimi Ana Sayfası
 * - Kullanıcının tüm arılıklarını listeler
 * - Arılık ekleme, düzenleme, silme
 * - Arılık detaylarına geçiş
 */
const ApiaryManagement = () => {
    const { user } = useAuth();
    const [apiaries, setApiaries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingApiary, setEditingApiary] = useState(null);
    const [selectedApiary, setSelectedApiary] = useState(null);

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        location: '',
        description: '',
        hiveCount: 10,
        coordinates: {
            latitude: '',
            longitude: ''
        }
    });

    // Arılıkları yükle
    useEffect(() => {
        if (user) {
            loadApiaries();
        }
    }, [user]);

    const loadApiaries = async () => {
        try {
            setLoading(true);
            const response = await ApiService.getUserApiaries();
            if (response.success) {
                setApiaries(response.data);
            } else {
                setError(response.message || 'Arılıklar yüklenemedi');
            }
        } catch (error) {
            console.error('Arılık yükleme hatası:', error);
            setError('Arılıklar yüklenirken hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    // Form submit
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);

            if (editingApiary) {
                // Güncelleme
                const response = await ApiService.updateApiary(editingApiary._id, formData);
                if (response.success) {
                    await loadApiaries();
                    resetForm();
                    alert('Arılık başarıyla güncellendi!');
                } else {
                    alert('Güncelleme hatası: ' + (response.message || 'Bilinmeyen hata'));
                }
            } else {
                // Yeni ekleme
                const response = await ApiService.createApiary(formData);
                if (response.success) {
                    await loadApiaries();
                    resetForm();
                    alert('Yeni arılık başarıyla eklendi!');
                } else {
                    alert('Ekleme hatası: ' + (response.message || 'Bilinmeyen hata'));
                }
            }
        } catch (error) {
            console.error('Kaydetme hatası:', error);
            alert('Kaydetme sırasında hata oluştu: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    // Form sıfırla
    const resetForm = () => {
        setFormData({
            name: '',
            location: '',
            description: '',
            hiveCount: 10,
            coordinates: { latitude: '', longitude: '' }
        });
        setShowAddForm(false);
        setEditingApiary(null);
    };

    // Düzenleme için form doldur
    const startEdit = (apiary) => {
        setFormData({
            name: apiary.name || '',
            location: apiary.location || '',
            description: apiary.description || '',
            hiveCount: apiary.hiveCount || 10,
            coordinates: {
                latitude: apiary.coordinates?.latitude || '',
                longitude: apiary.coordinates?.longitude || ''
            }
        });
        setEditingApiary(apiary);
        setShowAddForm(true);
    };

    // Arılık silme
    const deleteApiary = async (apiaryId) => {
        if (!window.confirm('Bu arılığı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.')) {
            return;
        }

        try {
            setLoading(true);
            const response = await ApiService.deleteApiary(apiaryId);
            if (response.success) {
                await loadApiaries();
                alert('Arılık başarıyla silindi');
            } else {
                alert('Silme hatası: ' + (response.message || 'Bilinmeyen hata'));
            }
        } catch (error) {
            console.error('Silme hatası:', error);
            alert('Silme sırasında hata oluştu: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    if (loading && apiaries.length === 0) {
        return <LoadingSpinner />;
    }

    return (
        <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">
            {/* Header */}
            <div className="sm:flex sm:justify-between sm:items-center mb-8">
                <div className="mb-4 sm:mb-0">
                    <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">
                        🏡 Arılık Yönetimi
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400">
                        Arılıklarınızı yönetin ve kovanlarınızı takip edin
                    </p>
                </div>
                <div className="grid grid-flow-col sm:auto-cols-max justify-start sm:justify-end gap-2">
                    <button
                        onClick={() => setShowAddForm(!showAddForm)}
                        className="btn bg-blue-500 hover:bg-blue-600 text-white"
                    >
                        <svg className="fill-current shrink-0 xs:hidden" width="16" height="16" viewBox="0 0 16 16">
                            <path d="m15.621 7.015-13.924-.908a.5.5 0 0 0-.066.996l13.924.908a.5.5 0 0 0 .066-.996ZM1.71 8.576a.5.5 0 0 0-.066.997l13.924.908a.5.5 0 1 0 .066-.996l-13.924-.909Z" />
                        </svg>
                        <span className="max-xs:sr-only">Yeni Arılık Ekle</span>
                    </button>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded mb-6">
                    {error}
                </div>
            )}

            {/* Arılık Ekleme/Düzenleme Formu */}
            {showAddForm && (
                <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
                            {editingApiary ? '🔧 Arılık Düzenle' : '➕ Yeni Arılık Ekle'}
                        </h2>
                        <button
                            onClick={resetForm}
                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                        >
                            ✕
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Arılık Adı *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="form-input w-full px-3 py-2"
                                    placeholder="Örn: Ana Arılık"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Konum
                                </label>
                                <input
                                    type="text"
                                    value={formData.location}
                                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                    className="form-input w-full px-3 py-2"
                                    placeholder="Örn: Ankara, Türkiye"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Kovan Sayısı
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    value={formData.hiveCount}
                                    onChange={(e) => setFormData({ ...formData, hiveCount: parseInt(e.target.value) || 10 })}
                                    className="form-input w-full px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Enlem (Latitude)
                                </label>
                                <input
                                    type="text"
                                    value={formData.coordinates.latitude}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        coordinates: { ...formData.coordinates, latitude: e.target.value }
                                    })}
                                    className="form-input w-full px-3 py-2"
                                    placeholder="39.9334"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Boylam (Longitude)
                                </label>
                                <input
                                    type="text"
                                    value={formData.coordinates.longitude}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        coordinates: { ...formData.coordinates, longitude: e.target.value }
                                    })}
                                    className="form-input w-full px-3 py-2"
                                    placeholder="32.8597"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Açıklama
                            </label>
                            <textarea
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="form-textarea w-full px-3 py-2"
                                rows="3"
                                placeholder="Arılık hakkında notlar..."
                            />
                        </div>

                        <div className="flex justify-end space-x-3 pt-4">
                            <button
                                type="button"
                                onClick={resetForm}
                                className="btn border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 text-gray-600 dark:text-gray-300"
                            >
                                İptal
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="btn bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50"
                            >
                                {loading ? '⏳ Kaydediliyor...' : (editingApiary ? '🔄 Güncelle' : '✅ Kaydet')}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Arılık Listesi */}
            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-xl border border-gray-200 dark:border-gray-700">
                <header className="px-5 py-4 border-b border-gray-100 dark:border-gray-700/60">
                    <h2 className="font-semibold text-gray-800 dark:text-gray-100">
                        Arılıklarım ({apiaries.length})
                    </h2>
                </header>

                <div className="p-3">
                    {apiaries.length === 0 ? (
                        <div className="text-center py-8">
                            <div className="text-6xl mb-4">🏡</div>
                            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                                Henüz arılığınız yok
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400 mb-4">
                                İlk arılığınızı ekleyerek başlayın
                            </p>
                            <button
                                onClick={() => setShowAddForm(true)}
                                className="btn bg-blue-500 hover:bg-blue-600 text-white"
                            >
                                🏡 İlk Arılığımı Ekle
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {apiaries.map((apiary) => (
                                <div
                                    key={apiary._id}
                                    className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
                                >
                                    {/* Arılık Header */}
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex items-center space-x-2">
                                            <span className="text-2xl">🏡</span>
                                            <div>
                                                <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                                                    {apiary.name}
                                                </h3>
                                                {apiary.location && (
                                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                                        📍 {typeof apiary.location === 'string' ? apiary.location : apiary.location.address || `${apiary.location.coordinates?.latitude || ''}, ${apiary.location.coordinates?.longitude || ''}`}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex space-x-1">
                                            <button
                                                onClick={() => startEdit(apiary)}
                                                className="text-amber-600 hover:text-amber-800 dark:text-amber-400 p-1"
                                                title="Düzenle"
                                            >
                                                ✏️
                                            </button>
                                            <button
                                                onClick={() => deleteApiary(apiary._id)}
                                                className="text-red-600 hover:text-red-800 dark:text-red-400 p-1"
                                                title="Sil"
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    </div>

                                    {/* İstatistikler */}
                                    <div className="grid grid-cols-2 gap-3 mb-3">
                                        <div className="text-center p-2 bg-blue-50 dark:bg-blue-900/20 rounded">
                                            <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                                                {apiary.hives?.length || 0}
                                            </div>
                                            <div className="text-xs text-blue-600 dark:text-blue-400">
                                                Aktif Kovan
                                            </div>
                                        </div>
                                        <div className="text-center p-2 bg-green-50 dark:bg-green-900/20 rounded">
                                            <div className="text-lg font-bold text-green-600 dark:text-green-400">
                                                {apiary.hiveCount}
                                            </div>
                                            <div className="text-xs text-green-600 dark:text-green-400">
                                                Max Kovan
                                            </div>
                                        </div>
                                    </div>

                                    {/* Açıklama */}
                                    {apiary.description && (
                                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                                            {apiary.description}
                                        </p>
                                    )}

                                    {/* Aksiyon Butonları */}
                                    <div className="space-y-2">
                                        <button
                                            onClick={() => setSelectedApiary(apiary)}
                                            className="w-full btn bg-blue-500 hover:bg-blue-600 text-white text-sm"
                                        >
                                            🔍 Detayları Görüntüle
                                        </button>
                                    </div>

                                    {/* Tarih Bilgisi */}
                                    <div className="mt-3 text-xs text-gray-400 dark:text-gray-500">
                                        Oluşturulma: {new Date(apiary.createdAt).toLocaleDateString('tr-TR')}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Arılık Detay Modal */}
            {selectedApiary && (
                <ApiaryDetailModal
                    apiary={selectedApiary}
                    onClose={() => setSelectedApiary(null)}
                    onUpdate={loadApiaries}
                />
            )}
        </div>
    );
};

// Arılık Detay Modal Komponenti
const ApiaryDetailModal = ({ apiary, onClose, onUpdate }) => {
    const [hives, setHives] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showAddHive, setShowAddHive] = useState(false);

    useEffect(() => {
        loadHives();
    }, [apiary._id]);

    const loadHives = async () => {
        try {
            setLoading(true);
            // Tüm kovanları al ve apiary'ye göre filtrele
            const response = await ApiService.getUserHives();
            if (response.success && response.data && response.data.hives) {
                // Bu arılığa ait kovanları filtrele
                const apiaryHives = response.data.hives.filter(hive =>
                    hive.apiary && hive.apiary._id === apiary._id
                );
                setHives(apiaryHives);
            } else {
                setHives([]);
            }
        } catch (error) {
            console.error('Kovan yükleme hatası:', error);
            setHives([]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                {/* Backdrop */}
                <div className="fixed inset-0 transition-opacity">
                    <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={onClose}></div>
                </div>

                {/* Modal */}
                <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full">
                    {/* Header */}
                    <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center space-x-3">
                                <span className="text-3xl">🏡</span>
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                        {apiary.name}
                                    </h2>
                                    {apiary.location && (
                                        <p className="text-gray-600 dark:text-gray-400">
                                            📍 {typeof apiary.location === 'string' ? apiary.location :
                                                (apiary.location.address ||
                                                    (apiary.location.coordinates ?
                                                        `${apiary.location.coordinates.lat}, ${apiary.location.coordinates.lng}` :
                                                        'Konum bilgisi yok'))}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Arılık Bilgileri */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                                    {hives.length}
                                </div>
                                <div className="text-sm text-blue-600 dark:text-blue-400">
                                    Aktif Kovan
                                </div>
                            </div>
                            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                                    {apiary.hiveCount}
                                </div>
                                <div className="text-sm text-green-600 dark:text-green-400">
                                    Maksimum Kovan
                                </div>
                            </div>
                            <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg">
                                <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                                    {apiary.hiveCount - hives.length}
                                </div>
                                <div className="text-sm text-amber-600 dark:text-amber-400">
                                    Eklenebilir Kovan
                                </div>
                            </div>
                        </div>

                        {/* Kovanlar Bölümü */}
                        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                    🐝 Kovanlar ({hives.length})
                                </h3>
                                {hives.length < apiary.hiveCount && (
                                    <button
                                        onClick={() => setShowAddHive(true)}
                                        className="btn bg-green-500 hover:bg-green-600 text-white text-sm"
                                    >
                                        🏠 Yeni Kovan Ekle
                                    </button>
                                )}
                            </div>

                            {loading ? (
                                <div className="text-center py-8">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                                    <p className="mt-2 text-gray-600 dark:text-gray-400">Kovanlar yükleniyor...</p>
                                </div>
                            ) : hives.length === 0 ? (
                                <div className="text-center py-8">
                                    <div className="text-4xl mb-4">🐝</div>
                                    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                                        Henüz kovan eklenmemiş
                                    </h4>
                                    <p className="text-gray-500 dark:text-gray-400 mb-4">
                                        Bu arılığa ilk kovanınızı ekleyerek başlayın
                                    </p>
                                    <button
                                        onClick={() => setShowAddHive(true)}
                                        className="btn bg-green-500 hover:bg-green-600 text-white"
                                    >
                                        🏠 İlk Kovanımı Ekle
                                    </button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {hives.map((hive) => (
                                        <HiveCard
                                            key={hive._id}
                                            hive={hive}
                                            onUpdate={loadHives}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Kovan Ekleme Modal */}
            {showAddHive && (
                <AddHiveModal
                    apiaryId={apiary._id}
                    onClose={() => setShowAddHive(false)}
                    onSuccess={() => {
                        setShowAddHive(false);
                        loadHives();
                    }}
                />
            )}
        </div>
    );
};

// Kovan Kartı Komponenti
const HiveCard = ({ hive, onUpdate }) => {
    const [showDetails, setShowDetails] = useState(false);

    const deleteHive = async () => {
        if (!window.confirm('Bu kovanı silmek istediğinizden emin misiniz?')) {
            return;
        }

        try {
            const response = await api.delete(`/hives/${hive._id}`);
            if (response.data.success) {
                onUpdate();
                alert('Kovan başarıyla silindi');
            }
        } catch (error) {
            console.error('Kovan silme hatası:', error);
            alert('Kovan silinirken hata oluştu');
        }
    };

    return (
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
            <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-2">
                    <span className="text-2xl">🏠</span>
                    <div>
                        <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                            {hive.name}
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            No: {hive.number} | {hive.type || 'Langstroth'}
                        </p>
                    </div>
                </div>
                <div className="flex space-x-1">
                    <button
                        onClick={() => setShowDetails(!showDetails)}
                        className="text-blue-600 hover:text-blue-800 dark:text-blue-400 p-1"
                        title="Detaylar"
                    >
                        🔍
                    </button>
                    <button
                        onClick={deleteHive}
                        className="text-red-600 hover:text-red-800 dark:text-red-400 p-1"
                        title="Sil"
                    >
                        🗑️
                    </button>
                </div>
            </div>

            {/* Router Bilgisi */}
            {hive.hardware?.routers && (
                <div className="mb-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Router'lar:</div>
                    <div className="flex flex-wrap gap-1">
                        {hive.hardware.routers.map((router, index) => (
                            <span
                                key={index}
                                className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-xs rounded"
                            >
                                {router.routerType?.toUpperCase()} ({router.routerId})
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {hive.description && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    {hive.description}
                </p>
            )}

            <div className="text-xs text-gray-400 dark:text-gray-500">
                Ekleme: {new Date(hive.createdAt).toLocaleDateString('tr-TR')}
            </div>
        </div>
    );
};

// Kovan Ekleme Modal Komponenti
const AddHiveModal = ({ apiaryId, onClose, onSuccess }) => {
    const [formData, setFormData] = useState({
        name: '',
        number: 1,
        type: 'langstroth',
        description: '',
        hardware: {
            coordinatorAddress: '34',
            channel: 23,
            routers: []
        }
    });

    const [availableRouters] = useState([
        { id: 'bmp280', name: 'BMP280 - Sıcaklık/Basınç', icon: '🌡️' },
        { id: 'mics4514', name: 'MICS-4514 - Hava Kalitesi', icon: '💨' },
        { id: 'loadcell', name: 'Load Cell - Ağırlık', icon: '⚖️' },
        { id: 'mq2', name: 'MQ2 - Gaz Sensörü', icon: '🔥' }
    ]);

    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);

            const hiveData = {
                ...formData,
                apiary: apiaryId
            };

            const response = await ApiService.createHive(apiaryId, formData);
            if (response.success) {
                onSuccess();
                alert('Kovan başarıyla eklendi!');
            } else {
                throw new Error(response.error || 'Kovan oluşturma hatası');
            }
        } catch (error) {
            console.error('Kovan ekleme hatası:', error);
            alert('Kovan eklenirken hata oluştu: ' + (error.message || error.response?.data?.message));
        } finally {
            setLoading(false);
        }
    };

    const addRouter = (routerType) => {
        const newRouter = {
            routerType: routerType,
            routerName: `Router ${routerType.toUpperCase()}`,
            routerId: '', // Manuel girilecek
            sensors: [],
            isActive: true
        };

        setFormData({
            ...formData,
            hardware: {
                ...formData.hardware,
                routers: [...formData.hardware.routers, newRouter]
            }
        });
    };

    const removeRouter = (index) => {
        const updatedRouters = formData.hardware.routers.filter((_, i) => i !== index);
        setFormData({
            ...formData,
            hardware: {
                ...formData.hardware,
                routers: updatedRouters
            }
        });
    };

    const updateRouterData = (index, field, value) => {
        const updatedRouters = [...formData.hardware.routers];
        updatedRouters[index][field] = value;
        setFormData({
            ...formData,
            hardware: {
                ...formData.hardware,
                routers: updatedRouters
            }
        });
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center">
                <div className="fixed inset-0 bg-gray-500 opacity-75" onClick={onClose}></div>

                <div className="inline-block bg-white dark:bg-gray-800 rounded-lg text-left shadow-xl transform transition-all sm:max-w-2xl sm:w-full">
                    <form onSubmit={handleSubmit}>
                        <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                                    🏠 Yeni Kovan Ekle
                                </h3>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="space-y-4">
                                {/* Temel Bilgiler */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Kovan Adı *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="form-input w-full px-3 py-2"
                                            placeholder="Örn: Kovan 1"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Kovan Numarası
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={formData.number}
                                            onChange={(e) => setFormData({ ...formData, number: parseInt(e.target.value) || 1 })}
                                            className="form-input w-full px-3 py-2"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Kovan Tipi
                                    </label>
                                    <select
                                        value={formData.type}
                                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                        className="form-select w-full px-3 py-2"
                                    >
                                        <option value="langstroth">Langstroth</option>
                                        <option value="top-bar">Top Bar</option>
                                        <option value="warre">Warré</option>
                                        <option value="other">Diğer</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Açıklama
                                    </label>
                                    <textarea
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        className="form-textarea w-full px-3 py-2"
                                        rows="2"
                                        placeholder="Kovan hakkında notlar..."
                                    />
                                </div>

                                {/* Router Seçimi */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Router'lar (Opsiyonel)
                                    </label>

                                    {/* Mevcut Router'lar */}
                                    {formData.hardware.routers.length > 0 && (
                                        <div className="space-y-2 mb-3">
                                            {formData.hardware.routers.map((router, index) => (
                                                <div key={index} className="border border-gray-200 dark:border-gray-700 rounded p-3">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="font-medium text-sm">
                                                            🔧 {router.routerName}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => removeRouter(index)}
                                                            className="text-red-500 hover:text-red-700 text-sm"
                                                        >
                                                            🗑️ Kaldır
                                                        </button>
                                                    </div>

                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                        <div>
                                                            <label className="block text-xs text-gray-500 mb-1">
                                                                Router ID *
                                                            </label>
                                                            <input
                                                                type="text"
                                                                required
                                                                value={router.routerId}
                                                                onChange={(e) => updateRouterData(index, 'routerId', e.target.value)}
                                                                className="form-input w-full px-2 py-1 text-sm"
                                                                placeholder={router.routerType === 'mq2' ? '110' : '107/108/109'}
                                                            />
                                                            {router.routerType === 'mq2' && (
                                                                <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                                                                    💡 Router4 MQ2 için: 110
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs text-gray-500 mb-1">
                                                                Router Adı
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={router.routerName}
                                                                onChange={(e) => updateRouterData(index, 'routerName', e.target.value)}
                                                                className="form-input w-full px-2 py-1 text-sm"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Router Ekleme Butonları */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                        {availableRouters.map((routerType) => (
                                            <button
                                                key={routerType.id}
                                                type="button"
                                                onClick={() => addRouter(routerType.id)}
                                                className="p-2 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 text-sm"
                                                disabled={formData.hardware.routers.some(r => r.routerType === routerType.id)}
                                            >
                                                <div className="text-center">
                                                    <div className="text-lg mb-1">{routerType.icon}</div>
                                                    <div className="text-xs">{routerType.name}</div>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gray-50 dark:bg-gray-700 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
                            >
                                {loading ? '⏳ Ekleniyor...' : '✅ Kovan Ekle'}
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm dark:bg-gray-600 dark:text-gray-200 dark:border-gray-500 dark:hover:bg-gray-700"
                            >
                                ❌ İptal
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ApiaryManagement;
