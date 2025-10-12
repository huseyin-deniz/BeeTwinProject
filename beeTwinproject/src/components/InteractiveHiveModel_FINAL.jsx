import React, { useRef, useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGLTF, Html, OrbitControls } from '@react-three/drei';

// Router pozisyonları - BÜYÜK mesafeler
const ROUTER_POSITIONS = {
    '4': {
        position: [0.8, 0.2, 0.4],    // Sağ ön
        name: 'BT4 (Sıcaklık/Nem)',
        color: '#00ff00',
        type: 'Sıcaklık/Nem'
    },
    '108': {
        position: [-0.8, 0.2, 0.4],   // Sol ön  
        name: 'BT108 (CO2/Hava)',
        color: '#ff4444',
        type: 'CO2/Hava Kalitesi'
    },
    '109': {
        position: [0.8, 0.2, -0.4],   // Sağ arka
        name: 'BT109 (Ağırlık)',
        color: '#44ff44',
        type: 'Yük Hücresi'
    },
    '110': {
        position: [-0.8, 0.2, -0.4],  // Sol arka
        name: 'BT110 (Ses/Titreşim)',
        color: '#4444ff',
        type: 'Ses/Titreşim'
    }
};

// VANILLA JS POPUP - Router 3D Modeli ile!
function showRouterPopup(routerId) {
    console.log('🎯 VANILLA POPUP AÇILIYOR:', routerId);

    // Mevcut popup'ı kapat
    const existingPopup = document.getElementById('router-popup');
    if (existingPopup) {
        existingPopup.remove();
    }

    const router = ROUTER_POSITIONS[routerId];
    if (!router) return;

    // Popup element oluştur
    const popup = document.createElement('div');
    popup.id = 'router-popup';
    popup.innerHTML = `
        <div style="
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: linear-gradient(135deg, rgba(0,0,0,0.95), rgba(30,30,30,0.95));
            color: white;
            padding: 30px;
            border-radius: 15px;
            border: 3px solid ${router.color};
            box-shadow: 0 10px 30px rgba(0,0,0,0.8), 0 0 20px ${router.color}50;
            z-index: 10000;
            min-width: 500px;
            font-family: 'Arial', sans-serif;
            animation: slideIn 0.3s ease-out;
        ">
            <!-- Router 3D Model Container -->
            <div id="router-3d-container" style="
                width: 200px;
                height: 150px;
                background: rgba(255,255,255,0.05);
                border: 2px solid ${router.color};
                border-radius: 10px;
                margin: 0 auto 20px auto;
                position: relative;
                overflow: hidden;
            ">
                <div style="
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    color: ${router.color};
                    font-size: 14px;
                    text-align: center;
                ">
                    🔌 Router Model<br/>
                    <small>3D Görünüm</small>
                </div>
            </div>

            <div style="
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 20px;
                border-bottom: 2px solid ${router.color};
                padding-bottom: 15px;
            ">
                <h2 style="
                    margin: 0;
                    color: ${router.color};
                    font-size: 24px;
                    text-shadow: 0 0 10px ${router.color}50;
                ">
                    🔌 ${router.name}
                </h2>
                <button onclick="document.getElementById('router-popup').remove()" style="
                    background: ${router.color};
                    color: white;
                    border: none;
                    border-radius: 50%;
                    width: 35px;
                    height: 35px;
                    font-size: 20px;
                    cursor: pointer;
                    font-weight: bold;
                ">×</button>
            </div>

            <div style="margin-bottom: 20px;">
                <p style="margin: 10px 0; font-size: 16px;">
                    <strong>📊 Sensör Tipi:</strong> ${router.type}
                </p>
                <p style="margin: 10px 0; font-size: 16px;">
                    <strong>🆔 Router ID:</strong> BT${routerId}
                </p>
                <p style="margin: 10px 0; font-size: 16px;">
                    <strong>📍 Pozisyon:</strong> [${router.position.join(', ')}]
                </p>
                <p style="margin: 10px 0; font-size: 16px;">
                    <strong>🔄 Durum:</strong> <span style="color: #00ff00;">✅ AKTİF</span>
                </p>
            </div>

            <div style="
                background: rgba(255,255,255,0.1);
                padding: 15px;
                border-radius: 10px;
                border-left: 4px solid ${router.color};
            ">
                <h3 style="margin: 0 0 10px 0; color: ${router.color};">📈 Canlı Veriler</h3>
                <p style="margin: 5px 0;">🌡️ Sıcaklık: 24.5°C</p>
                <p style="margin: 5px 0;">💧 Nem: %65</p>
                <p style="margin: 5px 0;">⚡ Sinyal: -65 dBm</p>
                <p style="margin: 5px 0;">🔋 Batarya: %87</p>
            </div>

            <div style="
                margin-top: 20px;
                display: flex;
                gap: 10px;
                justify-content: flex-end;
            ">
                <button style="
                    background: ${router.color};
                    color: white;
                    border: none;
                    padding: 10px 20px;
                    border-radius: 8px;
                    cursor: pointer;
                    font-weight: bold;
                ">📊 Detaylı Grafik</button>
                <button style="
                    background: transparent;
                    color: ${router.color};
                    border: 2px solid ${router.color};
                    padding: 10px 20px;
                    border-radius: 8px;
                    cursor: pointer;
                    font-weight: bold;
                ">⚙️ Ayarlar</button>
            </div>
        </div>
    `;

    // CSS animasyonu ekle
    if (!document.getElementById('popup-styles')) {
        const style = document.createElement('style');
        style.id = 'popup-styles';
        style.innerHTML = `
            @keyframes slideIn {
                from { transform: translate(-50%, -50%) scale(0.8); opacity: 0; }
                to { transform: translate(-50%, -50%) scale(1); opacity: 1; }
            }
            @keyframes pulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.7; }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(popup);

    // Router 3D modelini popup'a ekle
    setTimeout(() => {
        loadRouter3DInPopup(routerId, router.color);
    }, 100);
}

// Router 3D modelini popup içinde göster
function loadRouter3DInPopup(routerId, routerColor) {
    const container = document.getElementById('router-3d-container');
    if (!container) return;

    // Three.js import et (runtime'da)
    import('three').then(THREE => {
        // Mini scene oluştur
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(50, 200 / 150, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });

        renderer.setSize(200, 150);
        renderer.setClearColor(0x000000, 0);
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        // Işıklandırma
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(2, 2, 2);
        scene.add(directionalLight);

        // Router model yükle (varsa)
        const loader = new THREE.GLTFLoader();
        loader.load('/models/router_model.glb',
            (gltf) => {
                const model = gltf.scene;
                model.scale.setScalar(0.5);
                model.rotation.y = Math.PI / 4;
                scene.add(model);

                camera.position.set(1, 1, 1);
                camera.lookAt(0, 0, 0);

                // Animasyon loop
                function animate() {
                    requestAnimationFrame(animate);
                    model.rotation.y += 0.01;
                    renderer.render(scene, camera);
                }
                animate();
            },
            undefined,
            (error) => {
                console.log('Router model yüklenemedi:', error);
                // Fallback: Basit kutu
                const geometry = new THREE.BoxGeometry(0.3, 0.15, 0.2);
                const material = new THREE.MeshStandardMaterial({
                    color: routerColor,
                    emissive: routerColor,
                    emissiveIntensity: 0.3
                });
                const cube = new THREE.Mesh(geometry, material);
                scene.add(cube);

                camera.position.set(1, 1, 1);
                camera.lookAt(0, 0, 0);

                function animate() {
                    requestAnimationFrame(animate);
                    cube.rotation.y += 0.01;
                    renderer.render(scene, camera);
                }
                animate();
            }
        );
    });
}

// Router Marker - GERÇEK 3D MODEL!
function RouterMarker({ routerId, position, name, onSelect, isSelected }) {
    const meshRef = useRef();
    const [hovered, setHovered] = useState(false);

    // Router 3D modeli yükle - HAZIR MODEL!
    let routerModel = null;
    try {
        const { scene: routerScene } = useGLTF('/models/router_model.glb');
        routerModel = routerScene;
    } catch (error) {
        console.log('Router modeli yüklenemedi:', error);
    }

    // BÜYÜK boyutlar - Daha kolay tıklama
    const baseScale = 0.5;
    const scale = isSelected ? baseScale * 1.8 : hovered ? baseScale * 1.4 : baseScale;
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
            {/* BÜYÜK Tıklama alanı - Daha kolay tıkla */}
            <mesh
                onClick={handleClick}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
                visible={false}
            >
                <sphereGeometry args={[0.4]} />
                <meshBasicMaterial transparent opacity={0} />
            </mesh>

            {/* 3D ROUTER MODEL - GERÇEK MODEL! */}
            {routerModel ? (
                // GERÇEK Router Modeli
                <primitive
                    ref={meshRef}
                    object={routerModel.clone()}
                    scale={[scale * 0.1, scale * 0.1, scale * 0.1]}  // Model boyutu ayarla
                    rotation={[0, Math.PI / 4, 0]}  // 45 derece çevir
                    castShadow
                    receiveShadow
                />
            ) : (
                // Fallback: Router modeli yoksa basit kutu
                <mesh
                    ref={meshRef}
                    scale={[scale, scale, scale]}
                    castShadow
                    receiveShadow
                >
                    <boxGeometry args={[0.12, 0.06, 0.08]} />
                    <meshStandardMaterial
                        color={routerColor}
                        emissive={routerColor}
                        emissiveIntensity={isSelected ? 1.2 : hovered ? 0.8 : 0.5}
                        metalness={0.8}
                        roughness={0.2}
                        wireframe={hovered}
                    />
                </mesh>
            )}

            {/* LED Işık - Router aktif göstergesi */}
            <mesh position={[0, 0.04, 0.05]} scale={scale * 0.3}>
                <sphereGeometry args={[0.02, 8, 8]} />
                <meshStandardMaterial
                    color={routerColor}
                    emissive={routerColor}
                    emissiveIntensity={3}
                    transparent
                    opacity={0.9}
                />
            </mesh>

            {/* Hover çerçevesi */}
            {(hovered || isSelected) && (
                <mesh position={[0, 0, 0]} scale={scale * 1.2}>
                    <boxGeometry args={[0.15, 0.08, 0.1]} />
                    <meshBasicMaterial
                        color={routerColor}
                        transparent
                        opacity={0.3}
                        wireframe={true}
                    />
                </mesh>
            )}

            {/* Etiket - Router model üzerinde */}
            <Html position={[0, 0.4, 0]} center>
                <div className="bg-black/80 text-white text-xs px-2 py-1 rounded pointer-events-none whitespace-nowrap">
                    🔌 BT{routerId}
                </div>
            </Html>
        </group>
    );
}

// Kovan Modeli - BÜYÜK!
function HiveModel({ modelPath, sensorData, onRouterSelect, selectedRouter }) {
    const { scene } = useGLTF(modelPath);
    const modelRef = useRef();

    return (
        <group>
            {/* KOVAN MODELİ - ÇOK BÜYÜK! */}
            <primitive
                ref={modelRef}
                object={scene}
                scale={2.5}  // 1.2'den 2.5'e büyüttüm - ÇOK BÜYÜK!
                position={[0, -0.5, 0]}  // Biraz aşağıya indirdim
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
        <div className="w-full h-full">
            <Canvas
                shadows
                camera={{ position: [3, 2, 3], fov: 50 }}
                style={{ width: '100%', height: '100%' }}
            >
                <Suspense fallback={null}>
                    <ambientLight intensity={0.4} />
                    <directionalLight
                        position={[10, 10, 5]}
                        intensity={1}
                        castShadow
                        shadow-mapSize-width={2048}
                        shadow-mapSize-height={2048}
                    />
                    <pointLight position={[2, 2, 2]} intensity={0.6} color="#fff3e0" />
                    <pointLight position={[-2, 2, 2]} intensity={0.4} color="#e3f2fd" />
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
                </Suspense>
            </Canvas>
        </div>
    );
}

export default InteractiveHiveModel;

// 🚀 MODEL PRELOADER - HIZLI YÜKLEME için!
useGLTF.preload('/models/router_model.glb');
