import * as THREE from "three";

const loader = new THREE.TextureLoader();
const map = (name: string, color = false) => {
  const texture = loader.load(`/textures/shared_nature_${name}.jpg`);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 2;
  return texture;
};

export function naturePbr(name: "bark" | "leaf" | "rock" | "grass" | "dirt") {
  return {
    map: map(`${name}_diff`, true),
    normalMap: map(`${name}_nor`),
    roughnessMap: map(`${name}_rough`),
  };
}
