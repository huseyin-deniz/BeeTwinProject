import React from 'react';

/**
 * Yükleme Spinner Komponenti
 * Veri yüklenirken gösterilen basit spinner
 */
const LoadingSpinner = ({
    size = 'medium',
    message = 'Yükleniyor...',
    className = ''
}) => {
    const sizeClasses = {
        small: 'h-4 w-4',
        medium: 'h-8 w-8',
        large: 'h-12 w-12'
    };

    return (
        <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
            <div className={`animate-spin rounded-full border-b-2 border-blue-600 ${sizeClasses[size]} mb-4`}></div>
            {message && (
                <p className="text-gray-600 dark:text-gray-400 text-center">
                    {message}
                </p>
            )}
        </div>
    );
};

export default LoadingSpinner;
