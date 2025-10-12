import React, { useRef, useState, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, Html, OrbitControls, Stars, Cloud } from '@react-three/drei';
import * as THREE from 'three';

// Router pozisyonları - ÇOK UZAK mesafeler!
const ROUTER_POSITIONS = {
    '4': {
        position: [1.5, 0.3, 0.8],    // Sağ ön - ÇOK UZAK
        name: 'BT4 (Sıcaklık/Nem)',
        color: '#00ff00',
        type: 'Sıcaklık/Nem'
    },
    '108': {
        position: [-1.5, 0.3, 0.8],   // Sol ön - ÇOK UZAK
        name: 'BT108 (CO2/Hava)',
        color: '#ff4444',
        type: 'CO2/Hava Kalitesi'
    },
    '109': {
        position: [1.5, 0.3, -0.8],   // Sağ arka - ÇOK UZAK
        name: 'BT109 (Ağırlık)',
        color: '#44ff44',
        type: 'Yük Hücresi'
    },
    '110': {
        position: [-1.5, 0.3, -0.8],  // Sol arka - ÇOK UZAK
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
                background: linear-gradient(135deg, rgba(255,255,255,0.05), rgba(0,0,0,0.3));
                border: 2px solid ${router.color};
                border-radius: 10px;
                margin: 0 auto 20px auto;
                position: relative;
                overflow: hidden;
                box-shadow: inset 0 0 20px rgba(0,0,0,0.5);
            ">
                <div style="
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    color: ${router.color};
                    font-size: 14px;
                    text-align: center;
                    text-shadow: 0 0 10px ${router.color};
                ">
                    🔌 Router Model<br/>
                    <small style="color: rgba(255,255,255,0.7);">3D Görünüm Yükleniyor...</small>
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
                    box-shadow: 0 0 10px ${router.color}50;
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
                    box-shadow: 0 0 10px ${router.color}50;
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
            @keyframes glow {
                0%, 100% { box-shadow: 0 0 10px currentColor; }
                50% { box-shadow: 0 0 20px currentColor, 0 0 30px currentColor; }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(popup);

    // Router 3D modelini popup'a yükle
    setTimeout(() => {
        loadRouter3DInPopup(routerId, router.color);
    }, 100);
}

// Router 3D modelini popup içinde göster - GERÇEK GLB MODEL!
function loadRouter3DInPopup(routerId, routerColor) {
    const container = document.getElementById('router-3d-container');
    if (!container) return;

    // THREE.js dinamik import - Router GLB modelini yükle!
    Promise.all([
        import('three'),
        import('three/examples/jsm/loaders/GLTFLoader.js')
    ]).then(([THREE, { GLTFLoader }]) => {

        // THREE.js mini scene
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(50, 200 / 150, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true
        });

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

        // SİZİN ROUTER GLB MODELİNİZİ YÜKLE!
        const loader = new GLTFLoader();
        loader.load('/models/router_model.glb',
            (gltf) => {
                const routerModel = gltf.scene;

                // Model ayarları
                routerModel.scale.setScalar(0.5);
                routerModel.rotation.y = 0;
                routerModel.position.y = -0.1;

                scene.add(routerModel);

                camera.position.set(1.2, 0.8, 1.2);
                camera.lookAt(0, 0, 0);

                // Dönen animasyon
                function animate() {
                    requestAnimationFrame(animate);
                    routerModel.rotation.y += 0.008;  // Yavaş döndür
                    renderer.render(scene, camera);
                }
                animate();

                console.log('✅ GERÇEK Router GLB modeli popup\'ta yüklendi!');
            },
            undefined,
            (error) => {
                console.log('❌ Router GLB modeli yüklenemedi:', error);
                // Basit fallback kutu
                const geometry = new THREE.BoxGeometry(0.4, 0.2, 0.3);
                const material = new THREE.MeshStandardMaterial({
                    color: routerColor,
                    emissive: routerColor,
                    emissiveIntensity: 0.4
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

    }).catch((error) => {
        console.log('THREE.js yüklenemedi:', error);
    });
}

// 🐝 ARI EFEKTLERİ - Güzel ve sade animasyonlu arılar!
function BeeSwarm({ count = 8 }) {
    const bees = useRef([]);

    useFrame((state) => {
        const time = state.clock.getElapsedTime();

        bees.current.forEach((bee, index) => {
            if (bee) {
                // Her arı farklı yörüngede dolaşsın
                const radius = 2 + index * 0.3;
                const speed = 0.5 + index * 0.1;
                const height = Math.sin(time * speed + index) * 0.5;

                bee.position.x = Math.cos(time * speed + index * 2) * radius;
                bee.position.z = Math.sin(time * speed + index * 2) * radius;
                bee.position.y = height + 0.5;

                // Arı kovan'a bakacak şekilde dönük olsun
                bee.lookAt(0, 0, 0);
            }
        });
    });

    return (
        <group>
            {Array.from({ length: count }, (_, i) => (
                <Bee
                    key={i}
                    ref={(el) => (bees.current[i] = el)}
                    index={i}
                />
            ))}
        </group>
    );
}

// 🐝 TEK ARI COMPONENT - Basit ve güzel
function Bee({ index }) {
    const ref = useRef();

    useFrame((state) => {
        if (ref.current) {
            // Kanat çırpma efekti
            const wingSpeed = 10 + index;
            ref.current.rotation.z = Math.sin(state.clock.getElapsedTime() * wingSpeed) * 0.3;
        }
    });

    return (
        <group ref={ref}>
            {/* Arı gövdesi */}
            <mesh>
                <sphereGeometry args={[0.05, 8, 6]} />
                <meshStandardMaterial color="#FFD700" />
            </mesh>

            {/* Arı kafası */}
            <mesh position={[0.06, 0, 0]}>
                <sphereGeometry args={[0.03, 6, 6]} />
                <meshStandardMaterial color="#FFA500" />
            </mesh>

            {/* Kanatlar - Şeffaf ve parlak */}
            <mesh position={[-0.02, 0.03, 0]} rotation={[0, 0, 0.3]}>
                <planeGeometry args={[0.06, 0.03]} />
                <meshBasicMaterial
                    color="#E6F3FF"
                    transparent
                    opacity={0.6}
                    side={2}
                />
            </mesh>
            <mesh position={[-0.02, -0.03, 0]} rotation={[0, 0, -0.3]}>
                <planeGeometry args={[0.06, 0.03]} />
                <meshBasicMaterial
                    color="#E6F3FF"
                    transparent
                    opacity={0.6}
                    side={2}
                />
            </mesh>
        </group>
    );
}

// 🌸 DOĞA ARKA PLANI - Sade ve güzel
function NatureBackground() {
    return (
        <group>
            {/* Yumuşak mavi gökyüzü gradyenti */}
            <mesh>
                <sphereGeometry args={[50, 32, 32]} />
                <meshBasicMaterial
                    color="#87CEEB"
                    side={2}
                    transparent
                    opacity={0.3}
                />
            </mesh>

            {/* Sade bulutlar */}
            <Cloud
                position={[-8, 4, -10]}
                speed={0.1}
                opacity={0.3}
                color="#ffffff"
            />
            <Cloud
                position={[8, 3, -12]}
                speed={0.05}
                opacity={0.2}
                color="#f0f8ff"
            />

            {/* Yıldızlı gece efekti */}
            <Stars
                radius={30}
                depth={20}
                count={300}
                factor={2}
                saturation={0.3}
                fade
            />

            {/* Zemin - Sade çim efekti */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
                <planeGeometry args={[20, 20]} />
                <meshStandardMaterial
                    color="#90EE90"
                    transparent
                    opacity={0.4}
                />
            </mesh>
        </group>
    );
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

    // SÜPER BÜYÜK boyutlar - Kesinlikle tıklanır!
    const baseScale = 1.0;  // 0.5'den 1.0'a - ÇOK BÜYÜK!
    const scale = isSelected ? baseScale * 2.0 : hovered ? baseScale * 1.6 : baseScale;
    const routerColor = ROUTER_POSITIONS[routerId]?.color || '#00ff00';

    const handleClick = (e) => {
        e.stopPropagation();
        console.log('🎯🎯🎯 ROUTER TIKLANDI! RouterID:', routerId, 'Position:', position, 'Name:', name);
        console.log('🔥 Event details:', e);
        console.log('🟢 Popup açılacak!');

        // Router seçimi
        if (onSelect) {
            onSelect(routerId);
            console.log('✅ onSelect çalıştırıldı');
        }

        // VANILLA JS POPUP - Component render etmez!
        showRouterPopup(routerId);
        console.log('🎉 showRouterPopup çağrıldı');
    };

    return (
        <group position={position}>
            {/* SÜPER BÜYÜK Tıklama alanı - Kesinlikle tıklanır! */}
            <mesh
                onClick={handleClick}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
                visible={true}  // GÖRÜNÜR yap - test için
            >
                <sphereGeometry args={[0.8]} />  {/* 0.4'den 0.8'e - ÇOK BÜYÜK! */}
                <meshBasicMaterial
                    transparent
                    opacity={hovered ? 0.3 : 0.1}  // Hover'da görünür
                    color={routerColor}
                />
            </mesh>

            {/* 3D ROUTER MODEL - GERÇEK MODEL! */}
            {routerModel ? (
                // GERÇEK Router Modeli
                <primitive
                    ref={meshRef}
                    object={routerModel.clone()}
                    scale={[scale * 0.15, scale * 0.15, scale * 0.15]}  // Model boyutu ayarla
                    rotation={[0, Math.PI / 4, 0]}  // 45 derece çevir
                    castShadow
                    receiveShadow
                />
            ) : (
                // Fallback: Router modeli yoksa SÜPER BÜYÜK kutu
                <mesh
                    ref={meshRef}
                    scale={[scale * 2, scale * 2, scale * 2]}  // ÇOK BÜYÜK!
                    castShadow
                    receiveShadow
                >
                    <boxGeometry args={[0.25, 0.12, 0.15]} />  {/* Çok büyük kutu */}
                    <meshStandardMaterial
                        color={routerColor}
                        emissive={routerColor}
                        emissiveIntensity={isSelected ? 1.5 : hovered ? 1.0 : 0.8}
                        metalness={0.6}
                        roughness={0.3}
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

// Kovan Modeli - ÇOK BÜYÜK!
function HiveModel({ modelPath, sensorData, onRouterSelect, selectedRouter }) {
    const { scene } = useGLTF(modelPath);
    const modelRef = useRef();

    return (
        <group>
            {/* KOVAN MODELİ - ÇOK BÜYÜK ve AŞAĞIDA! */}
            <primitive
                ref={modelRef}
                object={scene}
                scale={2.8}  // ÇOK BÜYÜK - Sağ panel daha küçük görünsün
                position={[0, -1.2, 0]}  // Çok daha aşağıya - canvas yüksek olduğu için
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
        <div className="w-full" style={{ height: '150vh', minHeight: '1000px' }}>  {/* ÇOK YÜKSEK canvas! */}
            <Canvas
                shadows
                camera={{ position: [6, 4, 6], fov: 50 }}  // Daha uzak kamera - tüm router'ları görmek için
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
                    <pointLight position={[3, 3, 3]} intensity={0.6} color="#fff3e0" />
                    <pointLight position={[-3, 3, 3]} intensity={0.4} color="#e3f2fd" />
                    <pointLight position={[3, 3, -3]} intensity={0.4} color="#ffb74d" />

                    <HiveModel
                        modelPath={modelPath}
                        sensorData={sensorData}
                        onRouterSelect={onRouterSelect}
                        selectedRouter={selectedRouter}
                    />

                    {/* 🐝 ARI EFEKTLERİ - Kovan etrafında uçan arılar */}
                    <BeeSwarm count={6} />

                    {/* 🌸 DOĞA ARKA PLANI - Sade ve güzel */}
                    <NatureBackground />

                    <OrbitControls
                        enablePan={false}
                        enableZoom={true}
                        minDistance={4}  // Daha uzak minimum - router'ları görmek için
                        maxDistance={20}  // Çok uzak maximum - tüm alanı görmek için
                        maxPolarAngle={Math.PI / 1.5}
                        minPolarAngle={Math.PI / 6}
                    />
                </Suspense>
            </Canvas>
        </div>
    );
}

// 🚀 MODEL PRELOADER - HIZLI YÜKLEME için!
useGLTF.preload('/models/router_model.glb');

export default InteractiveHiveModel;
