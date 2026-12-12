import { Environment, Lightformer } from '@react-three/drei';
import { colors } from '../design/tokens.js';

/*
 * Procedural studio reflections: no HDR download. A dark cube with a large
 * overhead softbox, two vertical strips and a faint industrial-red floor bounce.
 * Rendered once into a cube map (frames = 1).
 */
export default function StudioEnvironment({ resolution = 256 }) {
  return (
    <Environment frames={1} resolution={resolution} environmentIntensity={1}>
      <color attach="background" args={['#070707']} />
      <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[9, 5, 1]} />
      <Lightformer form="rect" intensity={3.2} color="#f4f1ea" position={[-7, 1.5, 2]} rotation-y={Math.PI / 2} scale={[10, 0.7, 1]} />
      <Lightformer form="rect" intensity={1.4} color="#dfe6ee" position={[7, 0, 1]} rotation-y={-Math.PI / 2} scale={[10, 1.6, 1]} />
      <Lightformer form="rect" intensity={0.9} color="#ffffff" position={[0, 1, -9]} scale={[14, 0.35, 1]} />
      <Lightformer form="ring" intensity={1.2} color="#ffffff" position={[4, 4, 6]} scale={1.6} />
      <Lightformer form="rect" intensity={0.7} color={colors.blue500} position={[-2, -6, 3]} rotation-x={-Math.PI / 2} scale={[7, 0.6, 1]} />
    </Environment>
  );
}
