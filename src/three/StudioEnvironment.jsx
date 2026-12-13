import { Environment, Lightformer } from '@react-three/drei';
import { colors } from '../design/tokens.js';

/*
 * Procedural studio reflections: no HDR download. A deep navy room with a
 * large overhead softbox, a warm-white key strip, a cool fill strip, a
 * royal-blue floor bounce (industrial red in Phase 1) and one thin warm strip
 * that puts controlled gold glints on the orbs and the camera's edges.
 * Rendered once into a cube map (frames = 1).
 */
export default function StudioEnvironment({ resolution = 256 }) {
  return (
    <Environment frames={1} resolution={resolution} environmentIntensity={1}>
      <color attach="background" args={['#040a15']} />
      <Lightformer form="rect" intensity={2.2} color="#f3f6fc" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[9, 5, 1]} />
      <Lightformer form="rect" intensity={3.1} color="#fff1df" position={[-7, 1.5, 2]} rotation-y={Math.PI / 2} scale={[10, 0.7, 1]} />
      <Lightformer form="rect" intensity={1.4} color="#d8e5f5" position={[7, 0, 1]} rotation-y={-Math.PI / 2} scale={[10, 1.6, 1]} />
      <Lightformer form="rect" intensity={0.9} color="#ffffff" position={[0, 1, -9]} scale={[14, 0.35, 1]} />
      <Lightformer form="ring" intensity={1.2} color="#ffffff" position={[4, 4, 6]} scale={1.6} />
      {/* Broad and dim: a small bright patch reflects as a neon-blue spot on the orbs' clearcoat. */}
      <Lightformer form="rect" intensity={0.16} color={colors.blue500} position={[-2, -6, 3]} rotation-x={-Math.PI / 2} scale={[14, 7, 1]} />
      <Lightformer form="rect" intensity={2.6} color={colors.gold300} position={[6.5, -2.2, -4]} rotation-y={-Math.PI / 3} scale={[9, 0.32, 1]} />
    </Environment>
  );
}
