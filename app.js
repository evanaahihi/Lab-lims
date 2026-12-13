const $ = i => document.getElementById(i), C = CONFIG, f = (x, n = 4) => x == null ? '' : +(+x).toFixed(n);
let samples = [], rows = [];
const api = async (action, p = {}) => {
  const r = await fetch(C.API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ key: C.KEY, action, ...p }) });
  const j = await r.json(); if (j.error) throw j.error; return j;
};
async function init() {
  $('ngay').value = new Date().toISOString().slice(0, 10);
  try { samples = (await api('samples', { chitieu: 'S2-' })).samples; } catch (e) { return alert(e); }
  $('smp').innerHTML = '<tr><th>Chọn</th><th>Mã mẫu</th><th>Công ty</th><th>Lặp</th><th>Spike</th></tr>' + samples.map(s =>
    `<tr data-ma="${s.ma}"><td><input type="checkbox" class="use" checked style="width:auto"></td><td>${s.ma}</td><td>${s.cty || ''}</td><td><input type="checkbox" class="lap" style="width:auto"></td><td><input type="checkbox" class="sp" style="width:auto"></td></tr>`).join('');
}
function build() {
  const d = () => ({ vm: 10, amine: 0.5, fecl3: 0.15, phos: 1.6, vdm: 10, cdo: null, ghichu: '' });
  rows = [{ ma: 'Blank', loai: 'blank', ...d() }, { ma: 'CCS 0.1 mg/L\n(1 mL chuẩn 1mg/L)', loai: 'ccs', ...d() }];
  document.querySelectorAll('#smp tr[data-ma]').forEach(tr => {
    if (!tr.querySelector('.use').checked) return; const m = tr.dataset.ma;
    rows.push({ ma: m, loai: 'mau', base: m, ...d() });
    if (tr.querySelector('.lap').checked) rows.push({ ma: m + ' LAP', loai: 'lap', base: m, ...d() });
    if (tr.querySelector('.sp').checked) rows.push({ ma: m + ' +SP 0.1 mg/L', loai: 'sp', base: m, ...d() });
  }); render();
}
function render() {
  const k = ['vm', 'amine', 'fecl3', 'phos', 'vdm', 'cdo'];
  $('bb').innerHTML = '<table><tr><th>Mã mẫu</th><th>Vm (mL)</th><th>Amine-H2SO4</th><th>FeCl3</th><th>(NH4)2HPO4</th><th>Vđm</th><th>C đo (mg/L)</th><th>Ghi chú</th></tr>' +
    rows.map((r, i) => `<tr><td>${r.ma.replace('\n', ' ')}</td>` + k.map(c => `<td><input value="${r[c] ?? ''}" oninput="edit(${i},'${c}',this.value)"></td>`).join('') +
      `<td><input style="width:120px" value="${r.ghichu || ''}" oninput="rows[${i}].ghichu=this.value"></td></tr>`).join('') + '</table>';
  calc();
}
function edit(i, c, v) { const n = parseFloat(v); rows[i][c] = isNaN(n) ? null : n; calc(); }
function calc() {
  const L = C.QC[$('nen').value], num = x => $(x).valueAsNumber;
  const nI = num('a2') * num('a3') / num('a1'); $('nI2').textContent = 'N I2 = ' + f(nI, 5);
  $('cS').textContent = 'C S2- = ' + f((num('b1') * nI - num('b3') * 0.025) * C.EW_S * 1000 / num('b2'), 2) + ' mg/L';
  rows.forEach(r => { r.kq = r.cdo == null ? null : r.cdo * r.vdm / r.vm; r.spike = r.tl = r.rpd = r.bc = r.dg = null; });
  rows.forEach(r => {
    const b = rows.find(x => x.loai === 'mau' && x.ma === r.base), l = rows.find(x => x.loai === 'lap' && x.base === r.base);
    const mean = b && b.kq != null ? (l && l.kq != null ? (b.kq + l.kq) / 2 : b.kq) : null;
    if (r.kq == null) return;
    if (r.loai === 'blank') r.dg = Math.abs(r.kq) <= L.mdl;
    if (r.loai === 'ccs') { r.tl = r.kq * 100 / 0.1; r.dg = Math.abs(r.tl - L.ccs[0]) <= L.ccs[1]; }
    if (r.loai === 'mau') { const v = l && l.kq != null ? mean : r.kq; r.bc = v < C.KPH ? 'KPH' : v; if (l && l.kq != null) r.rpd = Math.abs(r.kq - l.kq) * 100 / mean; }
    if (r.loai === 'lap' && mean != null) r.dg = mean < C.KPH ? true : Math.abs(b.kq - r.kq) * 100 / mean <= L.rpd;
    if (r.loai === 'sp' && mean != null) { r.spike = r.kq - mean; r.tl = r.spike * 100 / 0.1; r.dg = Math.abs(r.tl - L.sp[0]) <= L.sp[1]; }
  });
  $('bc').innerHTML = '<table><tr><th>Mã mẫu</th><th>Kết quả</th><th>Spike thu được</th><th>Thu hồi %</th><th>RPD %</th><th>Kết quả BC</th><th>Đánh giá</th></tr>' +
    rows.map(r => `<tr><td>${r.ma.replace('\n', ' ')}</td><td>${f(r.kq)}</td><td>${f(r.spike, 5)}</td><td>${f(r.tl, 2)}</td><td>${f(r.rpd, 2)}</td><td>${typeof r.bc === 'number' ? f(r.bc) : r.bc || ''}</td><td>${r.dg == null ? '' : r.dg ? '<span class=ok>Đạt</span>' : '<span class=no>Không đạt</span>'}</td></tr>`).join('') + '</table>';
}
$('nen')?.addEventListener('change', calc); ['a1', 'a2', 'a3', 'b1', 'b2', 'b3'].forEach(i => $(i).addEventListener('input', calc));
async function luu() {
  const ngay = $('ngay').value;
  await api('put', { tab: 'S2_BBXLM', ngay, rows: rows.map(r => [ngay, r.ma, r.loai, r.vm, r.amine, r.fecl3, r.phos, r.vdm, r.cdo ?? '', r.ghichu || '']) }); alert('Đã lưu');
}
async function tai() {
  const { rows: v } = await api('get', { tab: 'S2_BBXLM', ngay: $('ngay').value });
  if (!v.length) return alert('Chưa có dữ liệu ngày này');
  rows = v.map(x => ({ ma: x[1], loai: x[2], base: x[1].replace(/ LAP$| \+SP.*$/, ''), vm: +x[3], amine: +x[4], fecl3: +x[5], phos: +x[6], vdm: +x[7], cdo: x[8] === '' ? null : +x[8], ghichu: x[9] })); render();
}
async function loadX(p) { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await (await fetch(p)).arrayBuffer()); return wb; }
async function saveX(wb, n) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()])); a.download = n; a.click(); }
async function xuatBB() {
  const wb = await loadX('templates/BBXLM_S2.xlsx'), ws = wb.worksheets[0], d = new Date($('ngay').value);
  ws.getCell('C4').value = $('chuanbi').value; ws.getCell('C5').value = $('thuchien').value; ws.getCell('C6').value = d;
  [['A', 'a1'], ['C', 'a2'], ['E', 'a3']].forEach(([c, id]) => ws.getCell(c + '23').value = $(id).valueAsNumber);
  ws.getCell('G23').value = +$('nI2').textContent.split('= ')[1];
  [['A', 'b1'], ['C', 'b2'], ['E', 'b3']].forEach(([c, id]) => ws.getCell(c + '28').value = $(id).valueAsNumber);
  ws.getCell('G28').value = +$('cS').textContent.split('= ')[1].split(' ')[0];
  for (let i = 0; i < Math.max(rows.length, 8); i++) {
    const n = 38 + i, r = rows[i];
    if (n > 45) ws.getRow(45).eachCell({ includeEmpty: true }, (c, k) => ws.getCell(n, k).style = { ...c.style });
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach((c, k) => ws.getCell(c + n).value = r ? [r.ma, r.vm, r.amine, r.fecl3, r.phos, r.vdm, r.cdo, r.ghichu || null][k] : null);
  }
  saveX(wb, 'BBXLM_S2_' + $('ngay').value + '.xlsx');
}
async function xuatBC() {
  if (rows.length > 10) return alert('Form BCTN hiện chứa tối đa 10 dòng (Blank, CCS và 8 mẫu).');
  const wb = await loadX('templates/BCTN_S2.xlsx'), ws = wb.getWorksheet('BCTN'), d = new Date($('ngay').value);
  ws.getCell('D6').value = d; ws.getCell('A8').value = $('thuchien').value;
  const codes = [...new Set(rows.filter(r => r.loai === 'mau').map(r => r.base.slice(0, 8)))];
  ['A3', 'B3', 'C3', 'B4'].forEach((c, i) => ws.getCell(c).value = codes[i] || null);
  ws.getCell('H3').value = $('nen').value === 'nt' ? 'Nước thải' : 'Nước ngầm';
  for (let i = 0; i < 10; i++) {
    const r = rows[i], a = 20 + i, e = 42 + i, v = (c, x) => ws.getCell(c).value = r ? x : null;
    ws.getCell('A' + a).value = r ? r.ma : null; ws.getCell('B' + a).value = r ? r.vm : null; ws.getCell('E' + a).value = r ? r.vdm : null; ws.getCell('G' + a).value = r ? r.cdo : null;
    ws.getCell('A' + e).value = r ? r.ma.split('\n')[0] : null; ws.getCell('C' + e).value = r ? r.kq : null; ws.getCell('E' + e).value = r ? r.spike : null;
    ws.getCell('F' + e).value = r ? r.tl : null; ws.getCell('G' + e).value = r ? r.rpd : null; ws.getCell('H' + e).value = r ? r.bc : null;
    ws.getCell('I' + e).value = r && r.dg === true ? 'x' : null; ws.getCell('J' + e).value = r && r.dg === false ? 'x' : null;
  }
  saveX(wb, 'BCTN_S2_' + $('ngay').value + '.xlsx');
}

init();
