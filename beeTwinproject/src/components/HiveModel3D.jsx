import { Suspense, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF, Environment, ContactShadows } from '@react-three/drei';

/**
 * 3D Kovan Modeli Bileşeni
 * GLB dosyasını yükler ve görüntüler
 */
function HiveModel({ modelPath, sensorData = {}, ...props }) {
    const modelRef = useRef();
    const [hovered, setHovered] = useState(false);

    // GLB modelini yükle
    const { scene } = useGLTF(modelPath || '/models/base_basic_shaded.glb');

    // Modeli döndür (isteğe bağlı)
    useFrame((state, delta) => {
        if (modelRef.current && hovered) {
            modelRef.current.rotation.y += delta * 0.5;
        }
    });

    // Sensör verilerine göre renk değişimi (gelecekte eklenecek)
    const getModelColor = () => {
        if (sensorData.temperature > 35) return '#ff4444'; // Çok sıcak
        if (sensorData.temperature < 10) return '#4444ff'; // Çok soğuk
        return '#ffaa00'; // Normal
    };

    return (
        <mesh
            ref={modelRef}
            {...props}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            scale={hovered ? 1.1 : 1}
        >
            <primitive object={scene} />
        </mesh>
    );
}

/**
 * Loading bileşeni
 */
function ModelLoader() {
    return (
        <mesh>
            <boxGeometry args={[2, 2, 2]} />
            <meshStandardMaterial color="#ffaa00" wireframe />
        </mesh>
    );
}

/**
 * Ana 3D Sahne Bileşeni
 */
function HiveModel3D({
    modelPath,
    sensorData = {},
    className = "",
    width = "100%",
    height = "300px"
}) {
    return (
        <div className={`relative ${className}`} style={{ width, height }}>
            <Canvas
                camera={{
                    position: [0, 0, 5],
                    fov: 50
                }}
                style={{
                    background: 'linear-gradient(to bottom, #87CEEB, #98FB98)'
                }}
            >
                {/* Aydınlatma */}
                <ambientLight intensity={0.5} />
                <directionalLight position={[10, 10, 5]} intensity={1} />
                <pointLight position={[-10, -10, -5]} intensity={0.5} />

                {/* Çevre */}
                <Environment preset="sunset" />

                {/* Gölge */}
                <ContactShadows
                    position={[0, -2, 0]}
                    opacity={0.3}
                    scale={10}
                    blur={2}
                    far={4}
                />

                {/* 3D Model */}
                <Suspense fallback={<ModelLoader />}>
                    <HiveModel
                        modelPath={modelPath}
                        sensorData={sensorData}
                        position={[0, 0, 0]}
                    />
                </Suspense>

                {/* Kontroller */}
                <OrbitControls
                    enableZoom={true}
                    enablePan={true}
                    enableRotate={true}
                    maxDistance={10}
                    minDistance={2}
                    maxPolarAngle={Math.PI / 2}
                />
            </Canvas>

            {/* Kontrol Bilgileri */}
            <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white text-xs p-2 rounded">
                <div>🖱️ Sürükle: Döndür</div>
                <div>🔍 Tekerlek: Zoom</div>
                <div>📱 Dokunma: Hareket</div>
            </div>

            {/* Sensör Bilgileri Overlay */}
            {sensorData && Object.keys(sensorData).length > 0 && (
                <div className="absolute top-2 right-2 bg-black bg-opacity-50 text-white text-xs p-2 rounded">
                    {sensorData.temperature && (
                        <div>🌡️ {sensorData.temperature}°C</div>
                    )}
                    {sensorData.humidity && (
                        <div>💧 {sensorData.humidity}%</div>
                    )}
                    {sensorData.weight && (
                        <div>⚖️ {sensorData.weight}kg</div>
                    )}
                </div>
            )}
        </div>
    );
}

// GLB dosyasını preload et
useGLTF.preload('/models/base_basic_shaded.glb');

export default HiveModel3D;
