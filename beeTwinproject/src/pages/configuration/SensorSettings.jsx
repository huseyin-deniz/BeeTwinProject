import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import ApiService from '../../services/api';

function SensorSettings() {
    const { user, apiaries, hives } = useAuth();
    const [sensors, setSensors] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingSensor, setEditingSensor] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        type: 'temperature',
        hiveId: '',
        routerId: '',
        isActive: true,
        calibrationOffset: 0,
        alertThresholds: {
            min: '',
            max: ''
        }
    });

    // Sensörleri yükle
    useEffect(() => {
        fetchSensors();
    }, []);

    const fetchSensors = async () => {
        setLoading(true);
        try {
            const result = await ApiService.getSensors();
            if (result.success) {
                setSensors(result.data);
            }
        } catch (error) {
            console.error('Sensör listesi yüklenirken hata:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (name.includes('.')) {
            const [parent, child] = name.split('.');
            setFormData(prev => ({
                ...prev,
                [parent]: {
                    ...prev[parent],
                    [child]: type === 'checkbox' ? checked : value
                }
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: type === 'checkbox' ? checked : value
            }));
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            type: 'temperature',
            hiveId: '',
            routerId: '',
            isActive: true,
            calibrationOffset: 0,
            alertThresholds: {
                min: '',
                max: ''
            }
        });
        setEditingSensor(null);
        setShowAddForm(false);
    };

    const handleAddSensor = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const sensorData = {
                ...formData,
                calibrationOffset: parseFloat(formData.calibrationOffset) || 0,
                alertThresholds: {
                    min: parseFloat(formData.alertThresholds.min) || null,
                    max: parseFloat(formData.alertThresholds.max) || null
                }
            };

            const result = await ApiService.createSensor(sensorData);
            if (result.success) {
                await fetchSensors();
                resetForm();
                alert('Sensör başarıyla eklendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Sensör ekleme hatası:', error);
            alert('Sensör eklenirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const handleEditSensor = (sensor) => {
        setFormData({
            name: sensor.name || '',
            type: sensor.type || 'temperature',
            hiveId: sensor.hiveId || '',
            routerId: sensor.routerId || '',
            isActive: sensor.isActive !== false,
            calibrationOffset: sensor.calibrationOffset || 0,
            alertThresholds: {
                min: sensor.alertThresholds?.min?.toString() || '',
                max: sensor.alertThresholds?.max?.toString() || ''
            }
        });
        setEditingSensor(sensor);
        setShowAddForm(true);
    };

    const handleUpdateSensor = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const sensorData = {
                ...formData,
                calibrationOffset: parseFloat(formData.calibrationOffset) || 0,
                alertThresholds: {
                    min: parseFloat(formData.alertThresholds.min) || null,
                    max: parseFloat(formData.alertThresholds.max) || null
                }
            };

            const result = await ApiService.updateSensor(editingSensor._id, sensorData);
            if (result.success) {
                await fetchSensors();
                resetForm();
                alert('Sensör başarıyla güncellendi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Sensör güncelleme hatası:', error);
            alert('Sensör güncellenirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteSensor = async (sensorId, sensorName) => {
        if (!window.confirm(`"${sensorName}" sensörünü silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) {
            return;
        }

        setLoading(true);
        try {
            const result = await ApiService.deleteSensor(sensorId);
            if (result.success) {
                await fetchSensors();
                alert('Sensör başarıyla silindi!');
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Sensör silme hatası:', error);
            alert('Sensör silinirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const toggleSensorStatus = async (sensor) => {
        setLoading(true);
        try {
            const result = await ApiService.updateSensor(sensor._id, {
                ...sensor,
                isActive: !sensor.isActive
            });
            if (result.success) {
                await fetchSensors();
            } else {
                alert('Hata: ' + result.error);
            }
        } catch (error) {
            console.error('Sensör durumu güncellenirken hata:', error);
            alert('Sensör durumu güncellenirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const getSensorTypeLabel = (type) => {
        const types = {
            temperature: '🌡️ Sıcaklık',
            humidity: '💧 Nem',
            weight: '⚖️ Ağırlık',
            sound: '🔊 Ses',
            vibration: '📳 Titreşim',
            co2: '💨 CO2',
            light: '💡 Işık',
            pressure: '📏 Basınç'
        };
        return types[type] || type;
    };

    return (
        <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">

            {/* Page Header */}
            <div className="sm:flex sm:justify-between sm:items-center mb-8">
                <div className="mb-4 sm:mb-0">
                    <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">📡 Sensör Ayarları</h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Sensörlerinizi yapılandırın ve yönetin</p>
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
                    Yeni Sensör Ekle
                </button>
            </div>

            {/* Add/Edit Form */}
            {showAddForm && (
                <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-6 mb-8">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                            {editingSensor ? 'Sensör Düzenle' : 'Yeni Sensör Ekle'}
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

                    <form onSubmit={editingSensor ? handleUpdateSensor : handleAddSensor}>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Sensör Adı *
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    className="form-input w-full"
                                    placeholder="Sensör adını girin"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Sensör Tipi *
                                </label>
                                <select
                                    name="type"
                                    value={formData.type}
                                    onChange={handleInputChange}
                                    className="form-select w-full"
                                    required
                                >
                                    <option value="temperature">🌡️ Sıcaklık</option>
                                    <option value="humidity">💧 Nem</option>
                                    <option value="weight">⚖️ Ağırlık</option>
                                    <option value="sound">🔊 Ses</option>
                                    <option value="vibration">📳 Titreşim</option>
                                    <option value="co2">💨 CO2</option>
                                    <option value="light">💡 Işık</option>
                                    <option value="pressure">📏 Basınç</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Kovan
                                </label>
                                <select
                                    name="hiveId"
                                    value={formData.hiveId}
                                    onChange={handleInputChange}
                                    className="form-select w-full"
                                >
                                    <option value="">Kovan seçin</option>
                                    {hives?.map((hive) => {
                                        const apiary = apiaries?.find(a => a._id === hive.apiaryId);
                                        return (
                                            <option key={hive._id} value={hive._id}>
                                                {apiary?.name} - {hive.name}
                                            </option>
                                        );
                                    })}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Router ID
                                </label>
                                <input
                                    type="text"
                                    name="routerId"
                                    value={formData.routerId}
                                    onChange={handleInputChange}
                                    className="form-input w-full"
                                    placeholder="Router ID"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Kalibrasyon Offset
                                </label>
                                <input
                                    type="number"
                                    step="0.1"
                                    name="calibrationOffset"
                                    value={formData.calibrationOffset}
                                    onChange={handleInputChange}
                                    className="form-input w-full"
                                    placeholder="0.0"
                                />
                            </div>

                            <div className="flex items-center">
                                <input
                                    type="checkbox"
                                    name="isActive"
                                    checked={formData.isActive}
                                    onChange={handleInputChange}
                                    className="form-checkbox mr-2"
                                />
                                <label className="text-sm text-gray-700 dark:text-gray-300">
                                    Aktif
                                </label>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Minimum Alert Değeri
                                </label>
                                <input
                                    type="number"
                                    step="0.1"
                                    name="alertThresholds.min"
                                    value={formData.alertThresholds.min}
                                    onChange={handleInputChange}
                                    className="form-input w-full"
                                    placeholder="Minimum değer"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Maksimum Alert Değeri
                                </label>
                                <input
                                    type="number"
                                    step="0.1"
                                    name="alertThresholds.max"
                                    value={formData.alertThresholds.max}
                                    onChange={handleInputChange}
                                    className="form-input w-full"
                                    placeholder="Maksimum değer"
                                />
                            </div>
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
                                {loading ? 'Kaydediliyor...' : (editingSensor ? 'Güncelle' : 'Kaydet')}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Sensors List */}
            <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg">
                <div className="p-6">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">
                        Mevcut Sensörler ({sensors.length})
                    </h2>

                    {sensors.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="table-auto w-full">
                                <thead>
                                    <tr className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/20">
                                        <th className="p-2 whitespace-nowrap">
                                            <div className="font-semibold text-left">Sensör</div>
                                        </th>
                                        <th className="p-2 whitespace-nowrap">
                                            <div className="font-semibold text-left">Tip</div>
                                        </th>
                                        <th className="p-2 whitespace-nowrap">
                                            <div className="font-semibold text-left">Kovan</div>
                                        </th>
                                        <th className="p-2 whitespace-nowrap">
                                            <div className="font-semibold text-left">Router ID</div>
                                        </th>
                                        <th className="p-2 whitespace-nowrap">
                                            <div className="font-semibold text-left">Durum</div>
                                        </th>
                                        <th className="p-2 whitespace-nowrap">
                                            <div className="font-semibold text-left">Alert Eşikleri</div>
                                        </th>
                                        <th className="p-2 whitespace-nowrap">
                                            <div className="font-semibold text-center">İşlemler</div>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-700/60">
                                    {sensors.map((sensor) => {
                                        const hive = hives?.find(h => h._id === sensor.hiveId);
                                        const apiary = apiaries?.find(a => a._id === hive?.apiaryId);

                                        return (
                                            <tr key={sensor._id}>
                                                <td className="p-2 whitespace-nowrap">
                                                    <div className="font-medium text-gray-800 dark:text-gray-100">
                                                        {sensor.name}
                                                    </div>
                                                </td>
                                                <td className="p-2 whitespace-nowrap">
                                                    <div className="text-left">
                                                        {getSensorTypeLabel(sensor.type)}
                                                    </div>
                                                </td>
                                                <td className="p-2 whitespace-nowrap">
                                                    <div className="text-left text-gray-600 dark:text-gray-400">
                                                        {hive ? `${apiary?.name} - ${hive.name}` : 'Atanmamış'}
                                                    </div>
                                                </td>
                                                <td className="p-2 whitespace-nowrap">
                                                    <div className="text-left">
                                                        {sensor.routerId || '-'}
                                                    </div>
                                                </td>
                                                <td className="p-2 whitespace-nowrap">
                                                    <button
                                                        onClick={() => toggleSensorStatus(sensor)}
                                                        className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${sensor.isActive
                                                                ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                                                : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                                                            }`}
                                                    >
                                                        {sensor.isActive ? 'Aktif' : 'Pasif'}
                                                    </button>
                                                </td>
                                                <td className="p-2 whitespace-nowrap">
                                                    <div className="text-left text-xs text-gray-600 dark:text-gray-400">
                                                        {sensor.alertThresholds?.min && sensor.alertThresholds?.max
                                                            ? `${sensor.alertThresholds.min} - ${sensor.alertThresholds.max}`
                                                            : '-'
                                                        }
                                                    </div>
                                                </td>
                                                <td className="p-2 whitespace-nowrap">
                                                    <div className="flex justify-center space-x-2">
                                                        <button
                                                            onClick={() => handleEditSensor(sensor)}
                                                            className="text-blue-500 hover:text-blue-600 p-1"
                                                            title="Düzenle"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteSensor(sensor._id, sensor.name)}
                                                            className="text-red-500 hover:text-red-600 p-1"
                                                            title="Sil"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <div className="text-gray-400 mb-4">
                                <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m14-6h2m-2 6h2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                                </svg>
                            </div>
                            <p className="text-gray-600 dark:text-gray-400 mb-4">Henüz sensör eklenmemiş</p>
                            <button
                                onClick={() => setShowAddForm(true)}
                                className="btn bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg"
                            >
                                İlk Sensörünüzü Ekleyin
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default SensorSettings;
