// Values every shader of the battlefield looks at.
import * as THREE from 'three';

export const shared = { uTime: { value: 0 }, uRim: { value: new THREE.Color(0.55, 0.62, 0.9) }, uKeyDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, uLava: { value: new THREE.Vector4(0, 6.5, 0.55, 0) }, uAO: { value: 1 }, uDetail: { value: null as any } };
