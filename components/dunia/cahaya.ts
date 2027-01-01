import { ShaderChunk } from "three";

/**
 * three.js menghitung setiap lampu di setiap titik, juga kalau cahayanya tidak sampai ke sana atau permukaannya
 * membelakangi lampu. Hitungan yang hasilnya pasti nol itu dilewati, begitu juga pemeriksaan bayangan di titik yang
 * tidak kena cahaya dari roster. Gambarnya tetap sama persis.
 *
 * Potongan shader ini dipakai semua bahan, jadi harus diganti sebelum bahan pertama dirakit. Kalau tulisan aslinya
 * berubah di versi three.js yang baru, penggantian ini tidak berpengaruh: tokonya tetap benar, hanya lebih berat.
 */
const KENA =
  "directLight.color != vec3( 0.0 ) && max( dot( geometryNormal, directLight.direction ), dot( geometryClearcoatNormal, directLight.direction ) ) > 0.0";
const ARAH = "vec3 lVector = pointLight.position - geometryPosition;";

ShaderChunk.lights_fragment_begin = ShaderChunk.lights_fragment_begin
  .replaceAll("RE_Direct( directLight,", `if ( ${KENA} ) RE_Direct( directLight,`)
  .replaceAll("( directLight.visible && receiveShadow )", `( ${KENA} && receiveShadow )`);

ShaderChunk.lights_pars_begin = ShaderChunk.lights_pars_begin.replace(
  ARAH,
  `${ARAH}
		if ( pointLight.distance > 0.0 && dot( lVector, lVector ) >= pointLight.distance * pointLight.distance ) {
			light.direction = vec3( 0.0 );
			light.color = vec3( 0.0 );
			light.visible = false;
			return;
		}`,
);
