import React, { useState, useEffect } from 'react';
import { ChevronDown, MapPin, Droplets, Wind, Eye, Thermometer, Cloud } from 'lucide-react';

const WeatherWidget = ({ userId, apiaries = [], compact = false }) => {
    const [selectedApiary, setSelectedApiary] = useState(null);
    const [weatherData, setWeatherData] = useState(null);
    const [forecast, setForecast] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showDropdown, setShowDropdown] = useState(false);

    console.log('🌤️ WeatherWidget rendered:', {
        userId,
        apiariesCount: apiaries?.length || 0,
        apiaries: apiaries?.map(a => ({ id: a._id, name: a.name })) || [],
        compact,
        selectedApiary: selectedApiary?.name
    });

    // İlk arılığı seç
    useEffect(() => {
        if (apiaries.length > 0 && !selectedApiary) {
            setSelectedApiary(apiaries[0]);
        }
    }, [apiaries, selectedApiary]);

    // Seçili arılık değiştiğinde hava durumunu getir
    useEffect(() => {
        if (selectedApiary && userId) {
            fetchWeatherData();
        }
    }, [selectedApiary, userId]);

    const fetchWeatherData = async () => {
        if (!selectedApiary?._id) {
            console.log('🌤️ WeatherWidget: No apiary selected');
            return;
        }

        console.log('🌤️ Fetching weather for apiary:', selectedApiary.name, selectedApiary._id);
        setLoading(true);
        setError(null);

        try {
            // Current weather
            const weatherUrl = `http://localhost:5000/api/weather/apiary/${selectedApiary._id}`;
            console.log('🌤️ Weather API call:', weatherUrl);

            const weatherResponse = await fetch(weatherUrl, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            console.log('🌤️ Weather response status:', weatherResponse.status);
            if (!weatherResponse.ok) {
                const errorText = await weatherResponse.text();
                console.error('🌤️ Weather API error:', errorText);
                throw new Error('Hava durumu alınamadı');
            }

            const weather = await weatherResponse.json();
            console.log('🌤️ Weather data received:', weather);
            setWeatherData(weather.data);

            // 3-day forecast
            const forecastUrl = `http://localhost:5000/api/weather/apiary/${selectedApiary._id}/forecast?days=3`;
            console.log('🌤️ Forecast API call:', forecastUrl);

            const forecastResponse = await fetch(forecastUrl, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            console.log('🌤️ Forecast response status:', forecastResponse.status);
            if (!forecastResponse.ok) {
                const errorText = await forecastResponse.text();
                console.error('🌤️ Forecast API error:', errorText);
                throw new Error('Hava durumu tahmini alınamadı');
            }

            const forecastData = await forecastResponse.json();
            console.log('🌤️ Forecast data received:', forecastData);
            setForecast(forecastData.data);

        } catch (err) {
            setError(err.message);
            console.error('🌤️ Weather Widget Error:', err);
        } finally {
            setLoading(false);
        }
    };

    const formatTemperature = (temp) => `${temp}°C`;
    const formatSpeed = (speed) => `${speed?.toFixed(1)} m/s`;
    const formatPressure = (pressure) => `${pressure} hPa`;
    const formatVisibility = (visibility) => `${visibility} km`;

    if (loading) {
        return (
            <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-md p-3 ${compact ? 'text-sm' : 'p-4'}`}>
                <div className="animate-pulse">
                    <div className="h-3 bg-gray-200 rounded mb-2"></div>
                    <div className={`h-6 bg-gray-200 rounded mb-2 ${compact ? 'h-4' : 'h-8'}`}></div>
                    <div className={`h-12 bg-gray-200 rounded ${compact ? 'h-8' : 'h-20'}`}></div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-md p-3 ${compact ? 'text-sm' : 'p-4'}`}>
                <div className="text-red-600 text-sm">
                    ⚠️ {error}
                    <button
                        onClick={fetchWeatherData}
                        className="ml-2 text-blue-600 hover:underline text-xs"
                    >
                        Tekrar dene
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-md space-y-3 ${compact ? 'p-3 text-sm' : 'p-4 space-y-4'}`}>
            {/* Header - Arılık Seçici */}
            <div className="relative">
                <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className={`w-full flex items-center justify-between bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors ${compact ? 'p-2' : 'p-3'}`}
                >
                    <div className="flex items-center space-x-2">
                        <MapPin size={compact ? 12 : 16} className="text-blue-600 dark:text-blue-400" />
                        <span className={`font-medium text-gray-800 dark:text-gray-200 ${compact ? 'text-xs truncate' : 'text-sm'}`}>
                            {selectedApiary?.name || 'Arılık Seçin'}
                        </span>
                    </div>
                    <ChevronDown size={compact ? 12 : 16} className={`text-gray-600 dark:text-gray-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {showDropdown && (
                    <div className={`absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-10 max-h-32 overflow-y-auto ${compact ? 'text-xs' : 'max-h-48'}`}>
                        {apiaries.map((apiary) => (
                            <button
                                key={apiary._id}
                                onClick={() => {
                                    setSelectedApiary(apiary);
                                    setShowDropdown(false);
                                }}
                                className={`w-full text-left hover:bg-gray-50 dark:hover:bg-gray-600 ${selectedApiary?._id === apiary._id ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' : ''
                                    } ${compact ? 'px-3 py-2' : 'px-4 py-2'}`}
                            >
                                <div className={`font-medium ${compact ? 'text-xs' : ''}`}>{apiary.name}</div>
                                <div className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-sm'}`}>{apiary.location.address}</div>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Arılık seçilmediğinde placeholder */}
            {!selectedApiary && (
                <div className="text-center py-4">
                    <div className="text-4xl mb-2">🌤️</div>
                    <p className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-sm'}`}>
                        Hava durumu için arılık seçin
                    </p>
                    <p className={`text-gray-400 dark:text-gray-500 ${compact ? 'text-xs' : 'text-xs'}`}>
                        Seçili arılığın konumuna göre hava durumu bilgisi gösterilecek
                    </p>
                </div>
            )}

            {weatherData && (
                <>
                    {/* Current Weather */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className={`font-semibold text-gray-800 dark:text-gray-200 ${compact ? 'text-xs' : ''}`}>
                                    {compact ? 'Hava Durumu' : 'Şu Anki Hava Durumu'}
                                </h3>
                                <p className={`text-gray-600 dark:text-gray-400 ${compact ? 'text-xs' : 'text-sm'}`}>
                                    {weatherData.location.city}, {weatherData.location.country}
                                </p>
                                {!compact && weatherData.location.formattedAddress && (
                                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">{weatherData.location.formattedAddress}</p>
                                )}
                            </div>
                            <div className="text-right">
                                <div className={`font-bold text-gray-800 dark:text-gray-200 ${compact ? 'text-lg' : 'text-2xl'}`}>
                                    {formatTemperature(weatherData.current.temperature)}
                                </div>
                                <div className={`text-gray-600 dark:text-gray-400 ${compact ? 'text-xs' : 'text-sm'}`}>
                                    Hissedilen {formatTemperature(weatherData.current.feelsLike)}
                                </div>
                            </div>
                        </div>

                        <div className={`flex items-center ${compact ? 'space-x-2' : 'space-x-3'}`}>
                            <img
                                src={`https://openweathermap.org/img/wn/${weatherData.current.icon}@2x.png`}
                                alt={weatherData.current.description}
                                className={compact ? 'w-8 h-8' : 'w-12 h-12'}
                            />
                            <div className="flex-1">
                                <p className={`font-medium text-gray-800 dark:text-gray-200 capitalize ${compact ? 'text-xs' : ''}`}>
                                    {weatherData.current.description}
                                </p>
                                {!compact && (
                                    <p className={`text-gray-600 dark:text-gray-400 ${compact ? 'text-xs' : 'text-sm'}`}>
                                        Son güncelleme: {new Date(weatherData.timestamps.lastUpdated).toLocaleTimeString('tr-TR')}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Weather Details Grid */}
                        <div className={`grid grid-cols-2 gap-2 ${compact ? 'text-xs' : 'gap-3 text-sm'}`}>
                            <div className="flex items-center space-x-1">
                                <Droplets size={compact ? 10 : 14} className="text-blue-500" />
                                <span className="text-gray-700 dark:text-gray-300">Nem: {weatherData.current.humidity}%</span>
                            </div>
                            <div className="flex items-center space-x-1">
                                <Wind size={compact ? 10 : 14} className="text-green-500" />
                                <span className="text-gray-700 dark:text-gray-300">Rüzgar: {formatSpeed(weatherData.current.windSpeed)}</span>
                            </div>
                            {!compact && (
                                <>
                                    <div className="flex items-center space-x-2">
                                        <Thermometer size={14} className="text-red-500" />
                                        <span>Basınç: {formatPressure(weatherData.current.pressure)}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Eye size={14} className="text-purple-500" />
                                        <span>Görüş: {formatVisibility(weatherData.current.visibility)}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Cloud size={14} className="text-gray-500" />
                                        <span>Bulutluluk: {weatherData.current.cloudiness}%</span>
                                    </div>
                                </>
                            )}
                            {compact && (
                                <>
                                    <div className="flex items-center space-x-1">
                                        <Thermometer size={10} className="text-red-500" />
                                        <span className="text-gray-700 dark:text-gray-300">Basınç: {formatPressure(weatherData.current.pressure)}</span>
                                    </div>
                                    <div className="flex items-center space-x-1">
                                        <Cloud size={10} className="text-gray-500" />
                                        <span className="text-gray-700 dark:text-gray-300">Bulut: {weatherData.current.cloudiness}%</span>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Compact additional info */}
                        {compact && (
                            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-2">
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center space-x-1">
                                        <Eye size={8} className="text-purple-500" />
                                        <span className="text-gray-700 dark:text-gray-300">Görüş: {formatVisibility(weatherData.current.visibility)}</span>
                                    </div>
                                    <div className="text-gray-600 dark:text-gray-400">
                                        {new Date(weatherData.timestamps.lastUpdated).toLocaleTimeString('tr-TR', {
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 3-Day Forecast */}
                    {!compact && forecast && forecast.forecast && (
                        <div className="space-y-2">
                            <h4 className="font-semibold text-gray-800 dark:text-gray-200">3 Günlük Tahmin</h4>
                            <div className="space-y-2">
                                {forecast.forecast.map((day, index) => (
                                    <div key={index} className="flex items-center justify-between py-2 px-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                        <div className="flex items-center space-x-3">
                                            <img
                                                src={`https://openweathermap.org/img/wn/${day.icon}.png`}
                                                alt={day.description}
                                                className="w-8 h-8"
                                            />
                                            <div>
                                                <p className="font-medium text-sm">
                                                    {index === 0 ? 'Bugün' : new Date(day.date).toLocaleDateString('tr-TR', { weekday: 'short' })}
                                                </p>
                                                <p className="text-xs text-gray-600 dark:text-gray-400 capitalize">{day.description}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-medium text-sm">
                                                {formatTemperature(day.temperature.max)}
                                            </p>
                                            <p className="text-xs text-gray-600 dark:text-gray-400">
                                                {formatTemperature(day.temperature.min)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Compact forecast for sidebar */}
                    {compact && forecast && forecast.forecast && (
                        <div className="space-y-2 border-t border-gray-200 dark:border-gray-600 pt-2">
                            <h4 className="font-semibold text-gray-800 dark:text-gray-200 text-xs flex items-center">
                                📅 3 Günlük Tahmin
                            </h4>
                            <div className="space-y-1">
                                {forecast.forecast.slice(0, 3).map((day, index) => (
                                    <div key={index} className="flex items-center justify-between py-1.5 px-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-md text-xs border border-blue-100 dark:border-blue-800">
                                        <div className="flex items-center space-x-2">
                                            <img
                                                src={`https://openweathermap.org/img/wn/${day.icon}.png`}
                                                alt={day.description}
                                                className="w-5 h-5"
                                            />
                                            <div>
                                                <span className="font-medium text-gray-800 dark:text-gray-200">
                                                    {index === 0 ? 'Bugün' :
                                                        index === 1 ? 'Yarın' :
                                                            new Date(day.date).toLocaleDateString('tr-TR', { weekday: 'short' })}
                                                </span>
                                                <div className="text-xs text-gray-600 dark:text-gray-400 capitalize truncate">
                                                    {day.description}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-bold text-gray-800 dark:text-gray-200">
                                                {formatTemperature(day.temperature.max)}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {formatTemperature(day.temperature.min)}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Weather summary for compact */}
                            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-2 border border-amber-200 dark:border-amber-800">
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center space-x-1">
                                        <span className="text-amber-600 dark:text-amber-400">🌡️</span>
                                        <span className="text-gray-700 dark:text-gray-300 font-medium">
                                            Ortalama: {Math.round((forecast.forecast[0].temperature.max + forecast.forecast[0].temperature.min) / 2)}°C
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-1">
                                        <span className="text-blue-600 dark:text-blue-400">💧</span>
                                        <span className="text-gray-700 dark:text-gray-300">
                                            Nem: {forecast.forecast[0].humidity}%
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Source Attribution */}
                    {!compact && (
                        <div className="text-xs text-gray-400 dark:text-gray-500 text-center border-t border-gray-200 dark:border-gray-600 pt-2">
                            {weatherData.source || 'Google-Enhanced Weather API'}
                        </div>
                    )}

                    {compact && (
                        <div className="text-center">
                            <div className="inline-flex items-center space-x-1 bg-gray-100 dark:bg-gray-700 rounded-full px-2 py-1">
                                <span className="text-xs text-gray-500 dark:text-gray-400">🌤️</span>
                                <span className="text-xs text-gray-600 dark:text-gray-300 font-medium">
                                    Google Weather
                                </span>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default WeatherWidget;
