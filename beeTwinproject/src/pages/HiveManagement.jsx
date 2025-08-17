import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useParams } from 'react-router-dom';
import Sidebar from '../partials/Sidebar';
import Header from '../partials/Header';

function HiveManagement() {
    const navigate = useNavigate();
    const { apiaryId } = useParams();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [selectedApiary, setSelectedApiary] = useState(null);
    const [hives, setHives] = useState([]);
    const [loadingHives, setLoadingHives] = useState(false);
    const [loadingApiary, setLoadingApiary] = useState(false);
    const [showAddHive, setShowAddHive] = useState(false);
    const [editingApiary, setEditingApiary] = useState(null);
    const [newHive, setNewHive] = useState({
        type: 'langstroth',
        sensorId: '',
        routerId: ''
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
        } else if (apiaries && apiaries.length > 0 && !apiaryId) {
            // Eğer URL'de apiaryId yoksa ilk arılığı seç
            setSelectedApiary(apiaries[0]);
            fetchHives(apiaries[0]._id);
        }
    }, [apiaries, apiaryId, loading]);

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
                // Kovanları number'a göre sırala
                const sortedHives = data.sort((a, b) => (a.number || 0) - (b.number || 0));
                setHives(sortedHives);
            }
        } catch (error) {
            console.error('Kovan listesi alınırken hata:', error);
        }
        setLoadingHives(false);
    };

    // Otomatik kovan numarası hesaplama
    const getNextHiveNumber = () => {
        if (hives.length === 0) return 1;
        const maxNumber = Math.max(...hives.map(h => h.number || 0));
        return maxNumber + 1;
    };

    // Yeni kovan ekleme
    const handleAddHive = async () => {
        try {
            const nextNumber = getNextHiveNumber();
            const response = await fetch(`/api/apiaries/${selectedApiary._id}/hives`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    ...newHive,
                    number: nextNumber,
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
                alert(`Kovan ${nextNumber} başarıyla eklendi!`);
            } else {
                const error = await response.json();
                alert(`Hata: ${error.message}`);
            }
        } catch (error) {
            console.error('Kovan ekleme hatası:', error);
            alert('Kovan eklenirken bir hata oluştu.');
        }
    };

    // Arılık adını düzenleme
    const handleUpdateApiaryName = async (newName) => {
        try {
            const response = await fetch(`/api/apiaries/${selectedApiary._id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name: newName })
            });

            if (response.ok) {
                // AuthContext'i güncelle
                window.location.reload(); // Basit yöntem, daha iyi useAuth context güncellemesi yapılabilir
            }
        } catch (error) {
            console.error('Arılık güncelleme hatası:', error);
        }
    };

    const handleApiaryChange = (apiary) => {
        setSelectedApiary(apiary);
        fetchHives(apiary._id);
        navigate(`/hive-management/${apiary._id}`);
    };

    if (loading || loadingApiary) {
        return (
            <div className="flex h-screen items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-100">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-amber-600 mx-auto"></div>
                    <p className="mt-4 text-amber-800">
                        {loadingApiary ? 'Arılık yükleniyor...' : 'Kovan yönetimi yükleniyor...'}
                    </p>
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

                        <div className="sm:flex sm:justify-between sm:items-center mb-8">
                            <div className="mb-4 sm:mb-0">
                                <div className="flex items-center gap-3 mb-2">
                                    <button
                                        onClick={() => navigate('/apiaries')}
                                        className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                                    >
                                        ← Arılık Listesi
                                    </button>
                                    <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">
                                        🐝 Kovan Yönetimi
                                    </h1>
                                </div>
                                <p className="text-gray-600 dark:text-gray-400">
                                    {selectedApiary ? (
                                        <span className="flex items-center gap-2">
                                            <span>🏡 {selectedApiary.name} - {hives.length} kovan</span>
                                            <button
                                                onClick={() => setEditingApiary(selectedApiary)}
                                                className="text-blue-500 hover:text-blue-700 text-xs"
                                            >
                                                ✏️ Düzenle
                                            </button>
                                        </span>
                                    ) : 'Arılıklarınızı ve kovanlarınızı yönetin'}
                                </p>
                            </div>

                            <div className="grid grid-flow-col sm:auto-cols-max justify-start sm:justify-end gap-2">
                                {selectedApiary && (
                                    <button
                                        onClick={() => setShowAddHive(true)}
                                        className="btn bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white"
                                    >
                                        <svg className="fill-current shrink-0 xs:hidden" width="16" height="16" viewBox="0 0 16 16">
                                            <path d="M15 7H9V1c0-.6-.4-1-1-1S7 .4 7 1v6H1c-.6 0-1 .4-1 1s.4 1 1 1h6v6c0 .6.4 1 1 1s1-.4 1-1V9h6c.6 0 1-.4 1-1s-.4-1-1-1z" />
                                        </svg>
                                        <span className="max-xs:sr-only">Kovan #{getNextHiveNumber()} Ekle</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Arılık Seçimi */}
                        {apiaries && apiaries.length > 1 && (
                            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 mb-6">
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
                                    🏠 Arılık Seçin
                                    <span className="text-sm font-normal text-gray-500">({apiaries.length} arılık)</span>
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                    {apiaries.map((apiary) => (
                                        <button
                                            key={apiary._id}
                                            onClick={() => handleApiaryChange(apiary)}
                                            className={`p-4 rounded-lg border-2 transition-all text-left ${selectedApiary?._id === apiary._id
                                                ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 shadow-md'
                                                : 'border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 hover:border-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/10'
                                                }`}
                                        >
                                            <div className="font-medium text-lg">{apiary.name}</div>
                                            <div className="text-sm opacity-75 mt-1">
                                                📍 {apiary.location?.city || 'Konum belirtilmemiş'}
                                            </div>
                                            <div className="text-sm font-semibold mt-2">
                                                🐝 {apiary.hives?.length || 0} kovan
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {selectedApiary && (
                            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                                        {selectedApiary.name} - Kovanlar
                                    </h3>
                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                        Toplam: {hives.length} kovan
                                    </div>
                                </div>

                                {loadingHives ? (
                                    <div className="text-center py-8">
                                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto"></div>
                                        <p className="mt-2 text-gray-600 dark:text-gray-400">Kovanlar yükleniyor...</p>
                                    </div>
                                ) : hives.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        {hives.map((hive) => (
                                            <div key={hive._id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 hover:shadow-md transition-shadow">

                                                <div className="flex justify-between items-start mb-3">
                                                    <div>
                                                        <h4 className="font-semibold text-gray-800 dark:text-gray-100">
                                                            Kovan {hive.hiveNumber || hive._id.slice(-4)}
                                                        </h4>
                                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                                            {hive.type || 'Standart'}
                                                        </p>
                                                    </div>
                                                    <div className={`w-3 h-3 rounded-full ${hive.isActive ? 'bg-green-500' : 'bg-red-500'
                                                        }`}></div>
                                                </div>

                                                <div className="space-y-2 mb-4">
                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-gray-600 dark:text-gray-400">Durum:</span>
                                                        <span className={`font-medium ${hive.isActive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                                                            }`}>
                                                            {hive.isActive ? 'Aktif' : 'Pasif'}
                                                        </span>
                                                    </div>

                                                    {hive.lastInspection && (
                                                        <div className="flex justify-between text-sm">
                                                            <span className="text-gray-600 dark:text-gray-400">Son Muayene:</span>
                                                            <span className="text-gray-800 dark:text-gray-200">
                                                                {new Date(hive.lastInspection).toLocaleDateString('tr-TR')}
                                                            </span>
                                                        </div>
                                                    )}

                                                    {hive.sensors && hive.sensors.length > 0 && (
                                                        <div className="flex justify-between text-sm">
                                                            <span className="text-gray-600 dark:text-gray-400">Sensörler:</span>
                                                            <span className="text-blue-600 dark:text-blue-400">
                                                                {hive.sensors.length} adet
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>

                                                {hive.health && (
                                                    <div className="mb-4">
                                                        <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Sağlık Durumu</div>
                                                        <div className={`text-sm font-medium ${hive.health === 'excellent' ? 'text-green-600 dark:text-green-400' :
                                                            hive.health === 'good' ? 'text-blue-600 dark:text-blue-400' :
                                                                hive.health === 'fair' ? 'text-yellow-600 dark:text-yellow-400' :
                                                                    'text-red-600 dark:text-red-400'
                                                            }`}>
                                                            {hive.health === 'excellent' ? '🟢 Mükemmel' :
                                                                hive.health === 'good' ? '🔵 İyi' :
                                                                    hive.health === 'fair' ? '🟡 Orta' : '🔴 Kötü'}
                                                        </div>
                                                    </div>
                                                )}

                                                <div className="flex space-x-2">
                                                    <button
                                                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs py-1.5 px-2 rounded transition-colors"
                                                        onClick={() => navigate(`/hives/${hive._id}`)}
                                                    >
                                                        Detay
                                                    </button>
                                                    <button
                                                        className="flex-1 bg-amber-600 hover:bg-amber-700 text-white text-xs py-1.5 px-2 rounded transition-colors"
                                                        onClick={() => navigate(`/hives/${hive._id}/edit`)}
                                                    >
                                                        Düzenle
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-12">
                                        <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center">
                                            <svg className="w-8 h-8 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                            </svg>
                                        </div>
                                        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                                            Bu arılıkta henüz kovan bulunmuyor
                                        </h3>
                                        <p className="text-gray-500 dark:text-gray-400 mb-6">
                                            İlk kovanınızı ekleyerek başlayın
                                        </p>
                                        <button className="btn bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white">
                                            İlk Kovanı Ekle
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {(!apiaries || apiaries.length === 0) && (
                            <div className="text-center py-12">
                                <div className="w-16 h-16 mx-auto mb-4 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center">
                                    <svg className="w-8 h-8 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                    </svg>
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                                    Henüz arılığınız bulunmuyor
                                </h3>
                                <p className="text-gray-500 dark:text-gray-400 mb-6">
                                    Kovan yönetimi için önce bir arılık oluşturmanız gerekiyor
                                </p>
                                <button
                                    className="btn bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white"
                                    onClick={() => navigate('/apiaries')}
                                >
                                    Arılık Listesine Git
                                </button>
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

                {/* Arılık Adı Düzenleme Modalı */}
                {editingApiary && (
                    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
                        <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setEditingApiary(null)}></div>

                            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

                            <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                                <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                                    <div className="sm:flex sm:items-start">
                                        <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/30 sm:mx-0 sm:h-10 sm:w-10">
                                            <span className="text-blue-600 dark:text-blue-400 text-xl">🏡</span>
                                        </div>
                                        <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left flex-1">
                                            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-gray-100" id="modal-title">
                                                Arılık Adını Düzenle
                                            </h3>
                                            <div className="mt-4">
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Yeni Arılık Adı
                                                </label>
                                                <input
                                                    type="text"
                                                    value={editingApiary.name}
                                                    onChange={(e) => setEditingApiary(prev => ({ ...prev, name: e.target.value }))}
                                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-gray-100"
                                                    placeholder="Arılık adını girin"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-700 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                                    <button
                                        type="button"
                                        onClick={handleUpdateApiaryName}
                                        className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
                                    >
                                        Güncelle
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditingApiary(null)}
                                        className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 dark:border-gray-600 shadow-sm px-4 py-2 bg-white dark:bg-gray-800 text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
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

export default HiveManagement;
