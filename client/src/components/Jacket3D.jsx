import React, { useEffect, useState, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, Edges } from '@react-three/drei';
import * as THREE from 'three';

function EmbroideryPatch({ imageUrl, position, rotation, scale = [0.36, 0.36, 1] }) {
  const [texture, setTexture] = useState(null);

  useEffect(() => {
    if (!imageUrl) return;
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      imageUrl,
      (tex) => {
        if (!active) return;
        tex.colorSpace = THREE.SRGBColorSpace;
        setTexture(tex);
      },
      undefined,
      () => setTexture(null)
    );
    return () => {
      active = false;
    };
  }, [imageUrl]);

  if (!texture) return null;

  return (
    <mesh position={position} rotation={rotation} scale={scale}>
      <planeGeometry args={[1, 1]} />
      <meshStandardMaterial
        map={texture}
        transparent
        alphaTest={0.05}
        roughness={0.6}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

const TORSO_PLACEMENTS = {
  CHEST_LEFT: { pos: [0.24, 0.24, 0.325], rot: [0, 0.22, 0], scale: [0.28, 0.28, 1] },
  CHEST_RIGHT: { pos: [-0.24, 0.24, 0.325], rot: [0, -0.22, 0], scale: [0.28, 0.28, 1] },
  BACK_TOP: { pos: [0, 0.34, -0.35], rot: [0, Math.PI, 0], scale: [0.64, 0.32, 1] },
  BACK_CENTER: { pos: [0, -0.04, -0.355], rot: [0, Math.PI, 0], scale: [0.62, 0.52, 1] },
};

function VarsityJacketMesh({
  chestColor = '#FFFFFF',
  backColor = '#FFFFFF',
  sleevesColor = '#FFFFFF',
  trimColor = '#FFFFFF',
  sleeveIsLeather = false,
  designs = [],
}) {
  const outlineColor = '#111827';
  const sleeveRoughness = sleeveIsLeather ? 0.34 : 0.85;
  const sleeveMetalness = sleeveIsLeather ? 0.14 : 0.02;

  const torsoDesigns = designs.filter((d) => !String(d.placement || '').startsWith('SLEEVE'));
  const leftSleeveDesigns = designs.filter((d) => d.placement === 'SLEEVE_LEFT');
  const rightSleeveDesigns = designs.filter((d) => d.placement === 'SLEEVE_RIGHT');

  return (
    <group position={[0, -0.05, 0]}>
      {/* الصدر (النصف الأمامي المقوس) */}
      <mesh position={[0, 0.06, 0]} scale={[1.12, 1, 0.62]} castShadow receiveShadow>
        <cylinderGeometry args={[0.53, 0.48, 1.32, 32, 1, false, -Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color={chestColor} roughness={0.88} />
        <Edges threshold={18} color={outlineColor} />
      </mesh>

      {/* الظهر (النصف الخلفي المقوس) */}
      <mesh position={[0, 0.06, 0]} scale={[1.12, 1, 0.62]} castShadow receiveShadow>
        <cylinderGeometry args={[0.53, 0.48, 1.32, 32, 1, false, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color={backColor} roughness={0.88} />
        <Edges threshold={18} color={outlineColor} />
      </mesh>

      {/* الياقة العلوية المخططة */}
      <mesh position={[0, 0.77, 0]} scale={[1.05, 1, 0.85]} castShadow>
        <cylinderGeometry args={[0.23, 0.26, 0.14, 32]} />
        <meshStandardMaterial color={trimColor} roughness={0.78} />
        <Edges threshold={20} color={outlineColor} />
      </mesh>
      <mesh position={[0, 0.79, 0]} scale={[1.05, 1, 0.85]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.245, 0.012, 10, 32]} />
        <meshStandardMaterial color={outlineColor} roughness={0.6} />
      </mesh>

      {/* حزام الخصر السفلي المخطط */}
      <mesh position={[0, -0.65, 0]} scale={[1.13, 1, 0.63]} castShadow>
        <cylinderGeometry args={[0.485, 0.46, 0.14, 32]} />
        <meshStandardMaterial color={trimColor} roughness={0.78} />
        <Edges threshold={20} color={outlineColor} />
      </mesh>
      <mesh position={[0, -0.65, 0]} scale={[1.135, 1, 0.635]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.475, 0.01, 10, 32]} />
        <meshStandardMaterial color={outlineColor} roughness={0.6} />
      </mesh>

      {/* خط السحاب / شريط الأزرار الأمامي وأزرار الكبس */}
      <mesh position={[0, 0.05, 0.325]}>
        <boxGeometry args={[0.045, 1.28, 0.02]} />
        <meshStandardMaterial color={chestColor} roughness={0.85} />
        <Edges threshold={15} color={outlineColor} />
      </mesh>
      {[0.54, 0.3, 0.06, -0.18, -0.42].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.018, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
          <Edges threshold={20} color={outlineColor} />
        </mesh>
      ))}

      {/* الجيوب الجانبية المائلة */}
      <mesh position={[0.31, -0.26, 0.27]} rotation={[0, -0.42, 0.35]}>
        <boxGeometry args={[0.05, 0.3, 0.025]} />
        <meshStandardMaterial color={trimColor} roughness={0.75} />
        <Edges threshold={15} color={outlineColor} />
      </mesh>
      <mesh position={[-0.31, -0.26, 0.27]} rotation={[0, 0.42, -0.35]}>
        <boxGeometry args={[0.05, 0.3, 0.025]} />
        <meshStandardMaterial color={trimColor} roughness={0.75} />
        <Edges threshold={15} color={outlineColor} />
      </mesh>

      {/* الكم الأيسر */}
      <group position={[0.62, 0.54, 0]} rotation={[0, 0, 0.28]}>
        <mesh position={[0.1, -0.5, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.19, 0.145, 1.18, 28]} />
          <meshStandardMaterial
            color={sleevesColor}
            roughness={sleeveRoughness}
            metalness={sleeveMetalness}
          />
          <Edges threshold={18} color={outlineColor} />
        </mesh>
        <mesh position={[0.08, 0.04, 0]} castShadow>
          <sphereGeometry args={[0.195, 24, 24]} />
          <meshStandardMaterial
            color={sleevesColor}
            roughness={sleeveRoughness}
            metalness={sleeveMetalness}
          />
        </mesh>
        {/* أسوارة الكم الأيسر */}
        <mesh position={[0.1, -1.14, 0]} castShadow>
          <cylinderGeometry args={[0.145, 0.132, 0.13, 24]} />
          <meshStandardMaterial color={trimColor} roughness={0.78} />
          <Edges threshold={20} color={outlineColor} />
        </mesh>
        {leftSleeveDesigns.map((d, i) => (
          <EmbroideryPatch
            key={`ls-${d.id}-${i}`}
            imageUrl={d.imageUrl}
            position={[0.275, -0.28 - i * 0.26, 0.02]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[0.26, 0.26, 1]}
          />
        ))}
      </group>

      {/* الكم الأيمن */}
      <group position={[-0.62, 0.54, 0]} rotation={[0, 0, -0.28]}>
        <mesh position={[-0.1, -0.5, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.19, 0.145, 1.18, 28]} />
          <meshStandardMaterial
            color={sleevesColor}
            roughness={sleeveRoughness}
            metalness={sleeveMetalness}
          />
          <Edges threshold={18} color={outlineColor} />
        </mesh>
        <mesh position={[-0.08, 0.04, 0]} castShadow>
          <sphereGeometry args={[0.195, 24, 24]} />
          <meshStandardMaterial
            color={sleevesColor}
            roughness={sleeveRoughness}
            metalness={sleeveMetalness}
          />
        </mesh>
        {/* أسوارة الكم الأيمن */}
        <mesh position={[-0.1, -1.14, 0]} castShadow>
          <cylinderGeometry args={[0.145, 0.132, 0.13, 24]} />
          <meshStandardMaterial color={trimColor} roughness={0.78} />
          <Edges threshold={20} color={outlineColor} />
        </mesh>
        {rightSleeveDesigns.map((d, i) => (
          <EmbroideryPatch
            key={`rs-${d.id}-${i}`}
            imageUrl={d.imageUrl}
            position={[-0.275, -0.28 - i * 0.26, 0.02]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[0.26, 0.26, 1]}
          />
        ))}
      </group>

      {/* تطريزات الصدر والظهر */}
      {torsoDesigns.map((d, i) => {
        const slot = TORSO_PLACEMENTS[d.placement] || TORSO_PLACEMENTS.BACK_CENTER;
        const offset = (i % 3) * 0.035;
        return (
          <EmbroideryPatch
            key={`t-${d.id}-${i}`}
            imageUrl={d.imageUrl}
            position={[
              slot.pos[0] + (d.placement?.includes('BACK') ? offset : 0),
              slot.pos[1] - offset,
              slot.pos[2] + (slot.pos[2] > 0 ? 0.01 : -0.01),
            ]}
            rotation={slot.rot}
            scale={slot.scale}
          />
        );
      })}
    </group>
  );
}

export default function Jacket3D({
  chestColor = '#FFFFFF',
  backColor = '#FFFFFF',
  sleevesColor = '#FFFFFF',
  trimColor = '#FFFFFF',
  sleeveIsLeather = false,
  designs = [],
  heightClass = 'h-[400px] sm:h-[480px]',
}) {
  const controlsRef = useRef();

  const moveCamera = (x, y, z) => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    controls.object.position.set(x, y, z);
    controls.target.set(0, 0, 0);
    controls.update();
  };

  return (
    <div className="relative bg-gradient-to-b from-slate-100 to-slate-200 rounded-2xl border border-navy-900/15 overflow-hidden">
      <div className={`w-full ${heightClass}`}>
        <Canvas shadows camera={{ position: [0, 0.2, 3.5], fov: 42 }}>
          <ambientLight intensity={0.85} />
          <directionalLight position={[4, 6, 5]} intensity={0.95} castShadow />
          <directionalLight position={[-4, 3, -5]} intensity={0.6} />
          <Environment preset="city" />
          <VarsityJacketMesh
            chestColor={chestColor}
            backColor={backColor}
            sleevesColor={sleevesColor}
            trimColor={trimColor}
            sleeveIsLeather={sleeveIsLeather}
            designs={designs}
          />
          <ContactShadows position={[0, -0.9, 0]} opacity={0.3} scale={5} blur={2.4} />
          <OrbitControls
            ref={controlsRef}
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={1.9}
            maxDistance={6.5}
          />
        </Canvas>
      </div>

      <div className="p-2.5 bg-white/95 backdrop-blur border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => moveCamera(0, 0.2, 3.5)} className="px-2.5 py-1.5 rounded-lg bg-navy-900 text-white font-bold">
            الأمام
          </button>
          <button type="button" onClick={() => moveCamera(0, 0.2, -3.5)} className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 font-bold">
            الخلف
          </button>
          <button type="button" onClick={() => moveCamera(3.5, 0.2, 0)} className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 font-bold">
            الجانب الأيسر
          </button>
          <button type="button" onClick={() => moveCamera(-3.5, 0.2, 0)} className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 font-bold">
            الجانب الأيمن
          </button>
        </div>
        <span className="text-slate-500">اسحب للتدوير 360° • قرّب وأبعد وحرّك بحرية</span>
      </div>
    </div>
  );
}