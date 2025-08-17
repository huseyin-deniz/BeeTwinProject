import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import ApiService from '../../services/api';

function ApiaryManagement() {
    const { user, apiaries, refreshApiaries } = useAuth();
    const [loading, setLoading] = useState(false);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingApiary, setEditingApiary] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        location: '',
        latitude: '',
        longitude: '',
        description: ''
    });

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
            location: '',
            latitude: '',
            longitude: '',
            description: ''
        });
        setEditingApiary(null);
        setShowAddForm(false);
    };

    const handleAddApiary = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const apiaryData = {
                ...formData,
                latitude: parseFloat(formData.latitude) || null,
                longitude: parseFloat(formData.longitude) || null
            };

            const result = await ApiService.createApiary(apiaryData);
            if (result.success) {
                await refreshApiaries();
                resetForm();
                alert('Arılık başarıyla eklendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Arılık ekleme hatası:', error);
            alert('Arılık eklenirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const handleEditApiary = (apiary) => {
        setFormData({
            name: apiary.name || '',
            location: apiary.location || '',
            latitude: apiary.coordinates?.latitude?.toString() || '',
            longitude: apiary.coordinates?.longitude?.toString() || '',
            description: apiary.description || ''
        });
        setEditingApiary(apiary);
        setShowAddForm(true);
    };

    const handleUpdateApiary = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const apiaryData = {
                ...formData,
                latitude: parseFloat(formData.latitude) || null,
                longitude: parseFloat(formData.longitude) || null
            };

            const result = await ApiService.updateApiary(editingApiary._id, apiaryData);
            if (result.success) {
                await refreshApiaries();
                resetForm();
                alert('Arılık başarıyla güncellendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Arılık güncelleme hatası:', error);
            alert('Arılık güncellenirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteApiary = async (apiaryId, apiaryName) => {
        if (!window.confirm(`"${apiaryName}" arılığını silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) {
            return;
        }

        setLoading(true);
        try {
            const result = await ApiService.deleteApiary(apiaryId);
            if (result.success) {
                await refreshApiaries();
                alert('Arılık başarıyla silindi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Arılık silme hatası:', error);
            alert('Arılık silinirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">

            {/* Page Header */}
            <div className="sm:flex sm:justify-between sm:items-center mb-8">
                <div className="mb-4 sm:mb-0">
                    <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">🏡 Arılık Yönetimi</h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Arılıklarınızı ekleyin, düzenleyin ve yönetin</p>
                </div>

                {/* Add New Button */}
                <button
                    onClick={() => setShowAddForm(true)}
                    className="btn bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg"
                    disabled={loading}
                >
                    <svg className="w-4 h-4 fill-current opacity-50 shrink-0 mr-2" viewBox="0 0 16 16">
                        <path d="M15 7H9V1c0-.6-.4-1-1-1S7 .4 7 1v6H1c-.6 0-1 .4-1 1s.4 1 1 1h6v6c0 .6.4 1 1 1s1-.4 1-1V9h6c.6 0 1-.4 1-1s-.4-1-1-1z" />
                    </svg>
                    Yeni Arılık Ekle
                </button>
            </div>

            {/* Add/Edit Form */}
            {showAddForm && (
                <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-6 mb-8">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                            {editingApiary ? 'Arılık Düzenle' : 'Yeni Arılık Ekle'}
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

                    <form onSubmit={editingApiary ? handleUpdateApiary : handleAddApiary}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Arılık Adı *
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    className="form-input w-full"
                                    placeholder="Arılık adını girin"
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
                                    value={formData.location}
                                    onChange={handleInputChange}
                                    className="form-input w-full"
                                    placeholder="Konum bilgisi"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Enlem (Latitude)
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    name="latitude"
                                    value={formData.latitude}
                                    onChange={handleInputChange}
                                    className="form-input w-full"
                                    placeholder="41.169781"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Boylam (Longitude)
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    name="longitude"
                                    value={formData.longitude}
                                    onChange={handleInputChange}
                                    className="form-input w-full"
                                    placeholder="29.563522"
                                />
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
                                placeholder="Arılık hakkında açıklama"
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
                                {loading ? 'Kaydediliyor...' : (editingApiary ? 'Güncelle' : 'Kaydet')}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Apiaries List */}
            <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg">
                <div className="p-6">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">
                        Mevcut Arılıklar ({apiaries?.length || 0})
                    </h2>

                    {apiaries && apiaries.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {apiaries.map((apiary) => (
                                <div key={apiary._id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                    <div className="flex justify-between items-start mb-3">
                                        <h3 className="font-semibold text-gray-800 dark:text-gray-100">{apiary.name}</h3>
                                        <div className="flex space-x-2">
                                            <button
                                                onClick={() => handleEditApiary(apiary)}
                                                className="text-blue-500 hover:text-blue-600 p-1"
                                                title="Düzenle"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => handleDeleteApiary(apiary._id, apiary.name)}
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
                                        {apiary.location && (
                                            <p><span className="font-medium">Konum:</span> {typeof apiary.location === 'string' ? apiary.location : apiary.location?.address || 'Konum belirtilmemiş'}</p>
                                        )}
                                        {apiary.coordinates && (
                                            <p><span className="font-medium">Koordinatlar:</span> {apiary.coordinates.latitude}, {apiary.coordinates.longitude}</p>
                                        )}
                                        <p><span className="font-medium">Kovan Sayısı:</span> {apiary.hiveCount || 0}</p>
                                        {apiary.description && (
                                            <p><span className="font-medium">Açıklama:</span> {apiary.description}</p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <div className="text-gray-400 mb-4">
                                <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                            </div>
                            <p className="text-gray-600 dark:text-gray-400 mb-4">Henüz arılık eklenmemiş</p>
                            <button
                                onClick={() => setShowAddForm(true)}
                                className="btn bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg"
                            >
                                İlk Arılığınızı Ekleyin
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default ApiaryManagement;
