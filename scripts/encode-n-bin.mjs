import fs from 'node:fs';
import draco3d from 'draco3d';

// N mesh from the .json we generated (position/normal/uv triangle soup)
const g = JSON.parse(
  fs.readFileSync('mirror/activetheory.net/assets/geometry/logo/AT_logo.json', 'utf8')
);
const position = Float32Array.from(g.position);
const normal = Float32Array.from(g.normal);
const uv = Float32Array.from(g.uv);
const numPoints = position.length / 3;
const indices = new Uint32Array(numPoints); // triangle soup -> sequential
for (let i = 0; i < numPoints; i++) indices[i] = i;
const numFaces = numPoints / 3;

const enc = await draco3d.createEncoderModule({});
const encoder = new enc.Encoder();
const mb = new enc.MeshBuilder();
const mesh = new enc.Mesh();

mb.AddFacesToMesh(mesh, numFaces, indices);
mb.AddFloatAttributeToMesh(mesh, enc.POSITION, numPoints, 3, position);
mb.AddFloatAttributeToMesh(mesh, enc.NORMAL, numPoints, 3, normal);
mb.AddFloatAttributeToMesh(mesh, enc.TEX_COORD, numPoints, 2, uv);

encoder.SetSpeedOptions(5, 5);
encoder.SetAttributeQuantization(enc.POSITION, 14);
encoder.SetAttributeQuantization(enc.NORMAL, 10);
encoder.SetAttributeQuantization(enc.TEX_COORD, 12);

const out = new enc.DracoInt8Array();
const len = encoder.EncodeMeshToDracoBuffer(mesh, out);
if (len <= 0) throw new Error('Draco encode failed');
const draco = Buffer.alloc(len);
for (let i = 0; i < len; i++) draco[i] = out.GetValue(i);

enc.destroy(out);
enc.destroy(mesh);
enc.destroy(mb);
enc.destroy(encoder);

// wrap: [u16 count][8 zero bytes] + JSON meta + draco
const meta = JSON.stringify({
  name: 'AT_logo',
  type: 0,
  attributes: [['position', 7], ['normal', 7], ['uv', 7]],
});
const header = Buffer.alloc(10);
header.writeUInt16LE(numPoints & 0xffff, 0);
const metaBuf = Buffer.from(meta, 'latin1');
const final = Buffer.concat([header, metaBuf, draco]);

fs.writeFileSync('mirror/activetheory.net/assets/geometry/logo/AT_logo.bin', final);
console.log(`wrote AT_logo.bin: ${final.length} bytes (draco ${len}, verts ${numPoints}, faces ${numFaces})`);
