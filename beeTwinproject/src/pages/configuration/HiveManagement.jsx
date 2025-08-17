import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import ApiService from '../../services/api';

function HiveManagement() {
    const { user, apiaries, hives, refreshApiaries } = useAuth();
    const [loading, setLoading] = useState(false);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingHive, setEditingHive] = useState(null);
    const [selectedApiary, setSelectedApiary] = useState('');
    const [formData, setFormData] = useState({
        name: '',
        apiaryId: '',
        description: '',
        status: 'active'
    });

    // Form için arılık seçildiğinde güncelle
    useEffect(() => {
        if (selectedApiary) {
            setFormData(prev => ({
                ...prev,
                apiaryId: selectedApiary
            }));
        }
    }, [selectedApiary]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const resetForm = () => {
        setFormData({
            name: '',
            apiaryId: '',
            description: '',
            status: 'active'
        });
        setEditingHive(null);
        setShowAddForm(false);
    };

    const handleAddHive = async (e) => {
        e.preventDefault();
        if (!formData.apiaryId) {
            alert('Lütfen bir arılık seçin');
            return;
        }

        setLoading(true);
        try {
            const result = await ApiService.createHive(formData.apiaryId, {
                name: formData.name,
                description: formData.description,
                status: formData.status
            });

            if (result.success) {
                await refreshApiaries();
                resetForm();
                alert('Kovan başarıyla eklendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Kovan ekleme hatası:', error);
            alert('Kovan eklenirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const handleEditHive = (hive) => {
        setFormData({
            name: hive.name || '',
            apiaryId: hive.apiaryId || '',
            description: hive.description || '',
            status: hive.status || 'active'
        });
        setEditingHive(hive);
        setShowAddForm(true);
    };

    const handleUpdateHive = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const result = await ApiService.updateHive(editingHive._id, {
                name: formData.name,
                description: formData.description,
                status: formData.status
            });

            if (result.success) {
                await refreshApiaries();
                resetForm();
                alert('Kovan başarıyla güncellendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Kovan güncelleme hatası:', error);
            alert('Kovan güncellenirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteHive = async (hiveId, hiveName) => {
        if (!window.confirm(`"${hiveName}" kovanını silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) {
            return;
        }

        setLoading(true);
        try {
            const result = await ApiService.deleteHive(hiveId);
            if (result.success) {
                await refreshApiaries();
                alert('Kovan başarıyla silindi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Kovan silme hatası:', error);
            alert('Kovan silinirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    // Tüm kovanları grupla arılıklara göre
    const getHivesByApiary = () => {
        if (!apiaries) return {};

        const hivesByApiary = {};
        apiaries.forEach(apiary => {
            hivesByApiary[apiary._id] = {
                apiary,
                hives: hives?.filter(hive => hive.apiaryId === apiary._id) || []
            };
        });
        return hivesByApiary;
    };

    const hivesByApiary = getHivesByApiary();

    return (
        <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">

            {/* Page Header */}
            <div className="sm:flex sm:justify-between sm:items-center mb-8">
                <div className="mb-4 sm:mb-0">
                    <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">🐝 Kovan Yönetimi</h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Kovanlarınızı ekleyin, düzenleyin ve yönetin</p>
                </div>

                {/* Add New Button */}
                <button
                    onClick={() => setShowAddForm(true)}
                    className="btn bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg"
                    disabled={loading || !apiaries || apiaries.length === 0}
                >
                    <svg className="w-4 h-4 fill-current opacity-50 shrink-0 mr-2" viewBox="0 0 16 16">
                        <path d="M15 7H9V1c0-.6-.4-1-1-1S7 .4 7 1v6H1c-.6 0-1 .4-1 1s.4 1 1 1h6v6c0 .6.4 1 1 1s1-.4 1-1V9h6c.6 0 1-.4 1-1s-.4-1-1-1z" />
                    </svg>
                    Yeni Kovan Ekle
                </button>
            </div>

            {/* Warning if no apiaries */}
            {(!apiaries || apiaries.length === 0) && (
                <div className="bg-yellow-50 dark:bg-yellow-900/50 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4 mb-8">
                    <div className="flex">
                        <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="ml-3">
                            <p className="text-sm text-yellow-700 dark:text-yellow-200">
                                Kovan eklemek için önce en az bir arılık oluşturmanız gerekiyor.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Add/Edit Form */}
            {showAddForm && (
                <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-6 mb-8">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                            {editingHive ? 'Kovan Düzenle' : 'Yeni Kovan Ekle'}
                        </h2>
                        <button
                            onClick={resetForm}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    <form onSubmit={editingHive ? handleUpdateHive : handleAddHive}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Kovan Adı *
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    className="form-input w-full"
                                    placeholder="Kovan adını girin"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Arılık *
                                </label>
                                <select
                                    name="apiaryId"
                                    value={formData.apiaryId}
                                    onChange={handleInputChange}
                                    className="form-select w-full"
                                    required
                                    disabled={editingHive} // Düzenleme sırasında arılık değiştirilemez
                                >
                                    <option value="">Arılık seçin</option>
                                    {apiaries?.map((apiary) => (
                                        <option key={apiary._id} value={apiary._id}>
                                            {apiary.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Durum
                                </label>
                                <select
                                    name="status"
                                    value={formData.status}
                                    onChange={handleInputChange}
                                    className="form-select w-full"
                                >
                                    <option value="active">Aktif</option>
                                    <option value="inactive">Pasif</option>
                                    <option value="maintenance">Bakımda</option>
                                </select>
                            </div>
                        </div>

                        <div className="mt-6">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Açıklama
                            </label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                                rows="3"
                                className="form-textarea w-full"
                                placeholder="Kovan hakkında açıklama"
                            />
                        </div>

                        <div className="flex justify-end space-x-3 mt-6">
                            <button
                                type="button"
                                onClick={resetForm}
                                className="btn border-gray-200 dark:border-gray-700/60 hover:border-gray-300 dark:hover:border-gray-600 text-gray-800 dark:text-gray-300"
                            >
                                İptal
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="btn bg-blue-500 hover:bg-blue-600 text-white"
                            >
                                {loading ? 'Kaydediliyor...' : (editingHive ? 'Güncelle' : 'Kaydet')}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Hives List by Apiary */}
            <div className="space-y-8">
                {Object.keys(hivesByApiary).length > 0 ? (
                    Object.entries(hivesByApiary).map(([apiaryId, data]) => (
                        <div key={apiaryId} className="bg-white dark:bg-gray-800 shadow-lg rounded-lg">
                            <div className="p-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                                        🏡 {data.apiary.name}
                                    </h2>
                                    <span className="text-sm text-gray-500 dark:text-gray-400">
                                        {data.hives.length} kovan
                                    </span>
                                </div>

                                {data.hives.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {data.hives.map((hive) => (
                                            <div key={hive._id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                                <div className="flex justify-between items-start mb-3">
                                                    <h3 className="font-semibold text-gray-800 dark:text-gray-100">{hive.name}</h3>
                                                    <div className="flex space-x-2">
                                                        <button
                                                            onClick={() => handleEditHive(hive)}
                                                            className="text-blue-500 hover:text-blue-600 p-1"
                                                            title="Düzenle"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteHive(hive._id, hive.name)}
                                                            className="text-red-500 hover:text-red-600 p-1"
                                                            title="Sil"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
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
                                                    {hive.description && (
                                                        <p><span className="font-medium">Açıklama:</span> {hive.description}</p>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-6">
                                        <p className="text-gray-500 dark:text-gray-400">Bu arılıkta henüz kovan yok</p>
                                        <button
                                            onClick={() => {
                                                setSelectedApiary(apiaryId);
                                                setShowAddForm(true);
                                            }}
                                            className="mt-2 text-blue-500 hover:text-blue-600 text-sm"
                                        >
                                            Kovan ekle
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-8 text-center">
                        <div className="text-gray-400 mb-4">
                            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">Henüz kovan eklenmemiş</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default HiveManagement;
