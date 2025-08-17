// API base URL
const API_BASE_URL = 'http://localhost:5000/api';

// API service sınıfı
class ApiService {

    // Login API call
    static async login(email, password) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email,
                    password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Login başarısız');
            }

            // Token'ı localStorage'a kaydet
            if (data.data && data.data.token) {
                localStorage.setItem('token', data.data.token);
                localStorage.setItem('user', JSON.stringify(data.data.user));
            }

            return {
                success: true,
                data: data.data  // Backend'den gelen data.data'yı direkt döndür
            };

        } catch (error) {
            console.error('Login error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Register API call
    static async register(userData) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData)
            });

            const data = await response.json();

            if (!response.ok) {
                // Backend'ten detaylı hata mesajı al
                let errorMessage = data.message || 'Kayıt başarısız';

                // Validation hataları varsa onları göster
                if (data.errors && data.errors.length > 0) {
                    errorMessage = data.errors.map(err => err.msg).join(', ');
                }

                throw new Error(errorMessage);
            }

            // Token'ı localStorage'a kaydet
            if (data.token) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
            }

            return {
                success: true,
                data: data
            };

        } catch (error) {
            console.error('Register error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // User profile getir
    static async getUserProfile() {
        try {
            const token = localStorage.getItem('token');

            if (!token) {
                throw new Error('Token bulunamadı');
            }

            const response = await fetch(`${API_BASE_URL}/auth/me`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Profil getirilemedi');
            }

            return {
                success: true,
                data: data
            };

        } catch (error) {
            console.error('Get profile error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // User profile with apiaries and hives - AuthContext için
    static async getProfile() {
        try {
            const token = localStorage.getItem('token');

            if (!token) {
                throw new Error('Token bulunamadı');
            }

            const response = await fetch(`${API_BASE_URL}/users/profile`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Profil getirilemedi');
            }

            return {
                success: true,
                data: data
            };

        } catch (error) {
            console.error('Get full profile error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Logout
    static logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }

    // Token kontrol et
    static isAuthenticated() {
        const token = localStorage.getItem('token');
        return !!token;
    }

    // Stored user data getir
    static getCurrentUser() {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    }

    // Generic PUT method
    static async put(endpoint, data) {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('Token bulunamadı');
            }

            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(data)
            });

            const responseData = await response.json();

            if (!response.ok) {
                throw new Error(responseData.message || 'API çağrısı başarısız');
            }

            return responseData;
        } catch (error) {
            console.error('PUT request error:', error);
            throw error;
        }
    }

    // Admin için tüm arılıkları getir
    static async getAdminApiaries() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/admin/apiaries`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Arılıklar alınamadı');
            }

            return {
                success: true,
                data: data.data
            };

        } catch (error) {
            console.error('Admin apiaries error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Kullanıcının arılıklarını getir
    static async getUserApiaries() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/apiaries`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Arılıklar alınamadı');
            }

            return {
                success: true,
                data: data.data?.apiaries || data.data || [] // Backend'den gelen yapıya göre
            };

        } catch (error) {
            console.error('User apiaries error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Kullanıcının kovanlarını getir
    static async getUserHives() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/users/hives`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Kovanlar alınamadı');
            }

            return {
                success: true,
                data: data.data
            };

        } catch (error) {
            console.error('User hives error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Router API calls
    static async getSensorTypes() {
        try {
            const response = await this.get('/routers/sensor-types');
            return response;
        } catch (error) {
            console.error('Sensor types error:', error);
            throw error;
        }
    }

    static async createRouter(routerData) {
        try {
            const response = await this.post('/routers/create', routerData);
            return response;
        } catch (error) {
            console.error('Create router error:', error);
            throw error;
        }
    }

    static async getUserRouters() {
        try {
            const response = await this.get('/routers/user');
            return response;
        } catch (error) {
            console.error('Get user routers error:', error);
            throw error;
        }
    }

    static async getRouter(routerId) {
        try {
            const response = await this.get(`/routers/${routerId}`);
            return response;
        } catch (error) {
            console.error('Get router error:', error);
            throw error;
        }
    }

    static async updateRouter(routerId, updateData) {
        try {
            const response = await this.put(`/routers/${routerId}`, updateData);
            return response;
        } catch (error) {
            console.error('Update router error:', error);
            throw error;
        }
    }

    static async deleteRouter(routerId) {
        try {
            const response = await this.delete(`/routers/${routerId}`);
            return response;
        } catch (error) {
            console.error('Delete router error:', error);
            throw error;
        }
    }

    static async getSensorTypeKeys(sensorType) {
        try {
            const response = await this.get(`/routers/sensor-types/${sensorType}/keys`);
            return response;
        } catch (error) {
            console.error('Get sensor type keys error:', error);
            throw error;
        }
    }

    // Update user profile
    static async updateProfile(profileData) {
        try {
            const response = await this.put('/users/profile', profileData);
            return response;
        } catch (error) {
            console.error('Update profile error:', error);
            throw error;
        }
    }

    // Upload profile photo
    static async uploadProfilePhoto(file) {
        try {
            const formData = new FormData();
            formData.append('profilePhoto', file);

            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('Token bulunamadı');
            }

            const response = await fetch(`${API_BASE_URL}/users/upload-photo`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Foto yükleme başarısız');
            }

            return data;
        } catch (error) {
            console.error('Upload photo error:', error);
            throw error;
        }
    }

    // ==================== CRUD OPERATIONS ====================

    // Arılık CRUD
    static async createApiary(apiaryData) {
        try {
            const response = await this.post('/apiaries', apiaryData);
            return response;
        } catch (error) {
            console.error('Create apiary error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    static async updateApiary(apiaryId, apiaryData) {
        try {
            const response = await this.put(`/apiaries/${apiaryId}`, apiaryData);
            return response;
        } catch (error) {
            console.error('Update apiary error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    static async deleteApiary(apiaryId) {
        try {
            const response = await this.delete(`/apiaries/${apiaryId}`);
            return response;
        } catch (error) {
            console.error('Delete apiary error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Kovan CRUD
    static async createHive(apiaryId, hiveData) {
        try {
            const response = await this.post(`/apiaries/${apiaryId}/hives`, hiveData);
            return response;
        } catch (error) {
            console.error('Create hive error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    static async updateHive(hiveId, hiveData) {
        try {
            const response = await this.put(`/hives/${hiveId}`, hiveData);
            return response;
        } catch (error) {
            console.error('Update hive error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    static async deleteHive(hiveId) {
        try {
            const response = await this.delete(`/hives/${hiveId}`);
            return response;
        } catch (error) {
            console.error('Delete hive error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Sensör CRUD
    static async getSensors() {
        try {
            const response = await this.get('/sensors');
            return response;
        } catch (error) {
            console.error('Get sensors error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    static async createSensor(sensorData) {
        try {
            const response = await this.post('/sensors', sensorData);
            return response;
        } catch (error) {
            console.error('Create sensor error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    static async updateSensor(sensorId, sensorData) {
        try {
            const response = await this.put(`/sensors/${sensorId}`, sensorData);
            return response;
        } catch (error) {
            console.error('Update sensor error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    static async deleteSensor(sensorId) {
        try {
            const response = await this.delete(`/sensors/${sensorId}`);
            return response;
        } catch (error) {
            console.error('Delete sensor error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // =============================================================================
    // KOVAN ROUTER YÖNETİMİ
    // =============================================================================

    // Kovan'ın mevcut router'larını getir
    static async getHiveRouters(hiveId) {
        try {
            const result = await this.get(`/hives/${hiveId}/routers`);
            if (result.success) {
                return {
                    success: true,
                    routers: result.data.routers || []
                };
            }
            throw new Error(result.error);
        } catch (error) {
            console.error('Get hive routers error:', error);
            return {
                success: false,
                error: error.message,
                routers: []
            };
        }
    }

    // Kovan'a yeni router ekle
    static async addHiveRouter(hiveId, routerData) {
        try {
            const result = await this.post(`/hives/${hiveId}/routers`, routerData);
            if (result.success) {
                return {
                    success: true,
                    router: result.data.router
                };
            }
            throw new Error(result.error);
        } catch (error) {
            console.error('Add hive router error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Kovan router'ını güncelle
    static async updateHiveRouter(hiveId, routerId, routerData) {
        try {
            const result = await this.put(`/hives/${hiveId}/routers/${routerId}`, routerData);
            if (result.success) {
                return {
                    success: true,
                    router: result.data.router
                };
            }
            throw new Error(result.error);
        } catch (error) {
            console.error('Update hive router error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Desteklenen router tiplerini getir
    static async getSupportedRouterTypes() {
        try {
            const result = await this.get('/routers/sensor-types');
            if (result.success) {
                return {
                    success: true,
                    routerTypes: result.data.sensorTypes || []
                };
            }
            throw new Error(result.error);
        } catch (error) {
            console.error('Get router types error:', error);
            return {
                success: false,
                error: error.message,
                routerTypes: []
            };
        }
    }

    // Generic DELETE method
    static async delete(endpoint) {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('Token bulunamadı');
            }

            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            const responseData = await response.json();

            if (!response.ok) {
                throw new Error(responseData.message || 'Silme işlemi başarısız');
            }

            return {
                success: true,
                data: responseData
            };

        } catch (error) {
            console.error('Delete error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
}

export default ApiService;
