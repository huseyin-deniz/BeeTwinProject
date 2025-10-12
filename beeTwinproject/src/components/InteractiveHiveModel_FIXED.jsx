import React, { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Html } from '@react-three/drei';
import * as THREE from 'three';

// Router pozisyonları
const ROUTER_POSITIONS = {
    107: { position: [0.4, 0.15, 0.2], name: "Sıcaklık/Nem", type: "environment", color: "#00ff00" },
    108: { position: [-0.4, 0.15, 0.2], name: "Hava Kalitesi", type: "air", color: "#ff6600" },
    109: { position: [0, -0.3, 0.3], name: "Ağırlık", type: "weight", color: "#ff00ff" },
    110: { position: [0, 0.4, 0.1], name: "Gaz", type: "gas", color: "#ff0000" }
};

// VANILLA JS POPUP - React component render etmez!
function showRouterPopup(routerId) {
    // Eski popup'ı kaldır
    const existingPopup = document.getElementById('router-popup');
    if (existingPopup) existingPopup.remove();

    const router = ROUTER_POSITIONS[routerId];

    // CSS ekle
    if (!document.querySelector('#popup-styles')) {
        const styles = document.createElement('style');
        styles.id = 'popup-styles';
        styles.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(styles);
    }

    // Popup elementi oluştur
    const popup = document.createElement('div');
    popup.id = 'router-popup';
    popup.innerHTML = `
        <div style="
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(0,0,0,0.95);
            color: white;
            padding: 20px;
            border-radius: 12px;
            border: 2px solid ${router.color};
            box-shadow: 0 8px 32px rgba(0,0,0,0.4);
            z-index: 10000;
            min-width: 320px;
            max-width: 400px;
            backdrop-filter: blur(10px);
            animation: slideIn 0.3s ease-out;
        ">
            <button onclick="document.getElementById('router-popup').remove()" style="
                position: absolute;
                top: 10px;
                right: 10px;
                background: #ff4444;
                color: white;
                border: none;
                border-radius: 50%;
                width: 30px;
                height: 30px;
                cursor: pointer;
                font-size: 16px;
                font-weight: bold;
            ">×</button>
            
            <div style="
                color: ${router.color};
                font-size: 20px;
                font-weight: bold;
                margin-bottom: 20px;
                text-align: center;
                text-shadow: 0 0 10px ${router.color};
            ">🔌 Router BT${routerId}</div>
            
            <div style="font-size: 14px; line-height: 1.8; margin-bottom: 15px;">
                <p><strong>🔧 Tür:</strong> ${router.name}</p>
                <p><strong>📊 Durum:</strong> <span style="color: #00ff00;">● Online</span></p>
                <p><strong>🔋 Batarya:</strong> 87%</p>
                <p><strong>📡 Sinyal:</strong> Güçlü (5/5)</p>
                <p><strong>⚡ Son Veri:</strong> 1 dakika önce</p>
            </div>
            
            <div style="
                background: linear-gradient(135deg, ${router.color}20, rgba(255,255,255,0.1));
                padding: 15px;
                border-radius: 10px;
                margin-top: 15px;
                border: 1px solid ${router.color}40;
            ">
                <div style="
                    font-size: 16px;
                    font-weight: bold;
                    margin-bottom: 10px;
                    color: ${router.color};
                ">📈 Canlı Veriler</div>
                <div style="font-size: 13px; line-height: 1.6;">
                    <p>🌡️ <strong>Sıcaklık:</strong> 24.5°C</p>
                    <p>💧 <strong>Nem:</strong> 68%</p>
                    <p>🌬️ <strong>Basınç:</strong> 1013 hPa</p>
                    <p>⚖️ <strong>Ağırlık:</strong> 42.3 kg</p>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(popup);
    console.log('✅ VANILLA POPUP EKLENDI - React component render etmedi!');
}

// Router Marker
function RouterMarker({ routerId, position, name, onSelect, isSelected }) {
    const meshRef = useRef();
    const [hovered, setHovered] = useState(false);

    const baseScale = 0.25;
    const scale = isSelected ? baseScale * 2.0 : hovered ? baseScale * 1.5 : baseScale;
    const routerColor = ROUTER_POSITIONS[routerId]?.color || '#00ff00';

    const handleClick = (e) => {
        e.stopPropagation();
        console.log('🎯 Router tıklandı - VANILLA POPUP AÇILACAK:', routerId);

        // Router seçimi
        if (onSelect) {
            onSelect(routerId);
        }

        // VANILLA JS POPUP - Component render etmez!
        showRouterPopup(routerId);
    };

    return (
        <group position={position}>
            {/* Tıklama alanı */}
            <mesh
                onClick={handleClick}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
                visible={false}
            >
                <sphereGeometry args={[0.2]} />
                <meshBasicMaterial transparent opacity={0} />
            </mesh>

            {/* Router kutusu */}
            <mesh
                ref={meshRef}
                scale={[scale, scale, scale]}
                castShadow
                receiveShadow
            >
                <boxGeometry args={[0.08, 0.04, 0.06]} />
                <meshStandardMaterial
                    color={routerColor}
                    emissive={routerColor}
                    emissiveIntensity={isSelected ? 0.8 : hovered ? 0.6 : 0.3}
                    metalness={0.7}
                    roughness={0.3}
                />
            </mesh>

            {/* LED */}
            <mesh position={[0, 0.025, 0.04]} scale={scale * 0.6}>
                <sphereGeometry args={[0.006, 6, 6]} />
                <meshStandardMaterial
                    color={routerColor}
                    emissive={routerColor}
                    emissiveIntensity={3}
                    transparent
                    opacity={0.9}
                />
            </mesh>

            {/* Etiket */}
            <Html position={[0, 0.12, 0]} center distanceFactor={6}>
                <div style={{
                    fontSize: isSelected ? '12px' : '10px',
                    fontWeight: 'bold',
                    color: 'white',
                    background: routerColor,
                    padding: '3px 6px',
                    borderRadius: '6px',
                    border: '1px solid white',
                    pointerEvents: 'none',
                    textShadow: '0 1px 2px rgba(0,0,0,0.8)',
                    transition: 'all 0.2s ease'
                }}>
                    BT{routerId}
                </div>
            </Html>

            {/* Hover bilgisi */}
            {hovered && !isSelected && (
                <Html position={[0, -0.08, 0]} center distanceFactor={8}>
                    <div style={{
                        fontSize: '9px',
                        color: 'white',
                        background: 'rgba(0,0,0,0.8)',
                        padding: '3px 6px',
                        borderRadius: '4px',
                        border: `1px solid ${routerColor}`,
                        pointerEvents: 'none',
                        whiteSpace: 'nowrap'
                    }}>
                        {name} • Detaylar için tıklayın
                    </div>
                </Html>
            )}
        </group>
    );
}

// Kovan Modeli
function HiveModel({ modelPath, sensorData, onRouterSelect, selectedRouter }) {
    const { scene } = useGLTF(modelPath);
    const modelRef = useRef();

    return (
        <group>
            <primitive
                ref={modelRef}
                object={scene}
                scale={1.2}
                position={[0, -0.3, 0]}
            />
            {Object.entries(ROUTER_POSITIONS).map(([routerId, router]) => (
                <RouterMarker
                    key={routerId}
                    routerId={routerId}
                    position={router.position}
                    name={router.name}
                    onSelect={onRouterSelect}
                    isSelected={selectedRouter === routerId}
                />
            ))}
        </group>
    );
}

// Ana Component - BASIT!
function InteractiveHiveModel({ modelPath, sensorData, onRouterSelect, selectedRouter }) {
    console.log('🎯 InteractiveHiveModel render - selectedRouter:', selectedRouter, '(popup DOM ile)');

    return (
        <div style={{ position: 'relative', width: '100%', height: '500px' }}>
            <Canvas
                camera={{ position: [0, 1, 4], fov: 50 }}
                style={{
                    width: '100%',
                    height: '100%',
                    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 30%, #334155 70%, #475569 100%)',
                    borderRadius: '12px',
                    boxShadow: 'inset 0 0 50px rgba(59, 130, 246, 0.1)'
                }}
                shadows
            >
                <ambientLight intensity={0.4} color="#f0f8ff" />
                <directionalLight
                    position={[5, 5, 5]}
                    intensity={1}
                    color="#fff8e1"
                    castShadow
                    shadow-mapSize-width={1024}
                    shadow-mapSize-height={1024}
                />
                <pointLight position={[-2, 3, 2]} intensity={0.6} color="#42a5f5" />
                <pointLight position={[2, 2, -2]} intensity={0.4} color="#ffb74d" />

                <HiveModel
                    modelPath={modelPath}
                    sensorData={sensorData}
                    onRouterSelect={onRouterSelect}
                    selectedRouter={selectedRouter}
                />

                <OrbitControls
                    enablePan={false}
                    enableZoom={true}
                    minDistance={2}
                    maxDistance={8}
                    maxPolarAngle={Math.PI / 1.5}
                    minPolarAngle={Math.PI / 6}
                />
            </Canvas>
        </div>
    );
}

export default InteractiveHiveModel;
