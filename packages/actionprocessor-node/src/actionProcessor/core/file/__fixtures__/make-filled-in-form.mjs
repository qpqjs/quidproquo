// Writes filled-in-form.pdf: one page with a label drawn as text and a small form on it. One text field is filled in,
// one is empty, one is a password, and a checkbox is ticked. Run with: node make-filled-in-form.mjs
import { writeFileSync } from 'node:fs';

const objects = [
  '<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [6 0 R 7 0 R 8 0 R 9 0 R] /DA (/Helv 12 Tf 0 g) /DR << /Font << /Helv 5 0 R >> >> >> >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] /Contents 4 0 R /Resources << /Font << /Helv 5 0 R >> >> /Annots [6 0 R 7 0 R 8 0 R 9 0 R] >>',
  null,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  '<< /Type /Annot /Subtype /Widget /FT /Tx /T (first_name) /V (Marty) /Rect [100 200 300 220] /P 3 0 R /F 4 /DA (/Helv 12 Tf 0 g) >>',
  '<< /Type /Annot /Subtype /Widget /FT /Tx /T (middle_name) /V () /Rect [100 170 300 190] /P 3 0 R /F 4 /DA (/Helv 12 Tf 0 g) >>',
  '<< /Type /Annot /Subtype /Widget /FT /Tx /Ff 8192 /T (pin) /V (1234) /Rect [100 140 300 160] /P 3 0 R /F 4 /DA (/Helv 12 Tf 0 g) >>',
  '<< /Type /Annot /Subtype /Widget /FT /Btn /T (is_joint) /V /Yes /AS /Yes /Rect [100 110 112 122] /P 3 0 R /F 4 >>',
];
const stream = 'BT /Helv 12 Tf 100 240 Td (First name) Tj ET';
objects[3] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;

let pdf = '%PDF-1.4\n';
const offsets = objects.map((body, index) => {
  const offset = pdf.length;
  pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  return offset;
});
const xref = pdf.length;
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`;
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
writeFileSync(new URL('./filled-in-form.pdf', import.meta.url), pdf, 'latin1');
