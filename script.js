const classes = [
  { id: 'x1', name: 'X RPL 1' },
  { id: 'x2', name: 'X RPL 2' },
  { id: 'xtkr', name: 'X TKR' },
  { id: 'xi1', name: 'XI RPL 1' },
  { id: 'xi2', name: 'XI RPL 2' },
  { id: 'xitkr', name: 'XI TKR' },
  { id: 'xii1', name: 'XII RPL 1' },
  { id: 'xii2', name: 'XII RPL 2' },
  { id: 'xiitkr', name: 'XII TKR' }
];

const accounts = {};
classes.forEach(c => {
  accounts[c.id] = { password: 'kelas123', role: 'class', classId: c.id };
});
accounts.piket = { password: 'piket123', role: 'piket' };
accounts.kesiswaan = { password: 'kes123', role: 'kesiswaan' };

const demoNames = [
  'Andi Pratama',
  'Budi Santoso',
  'Citra Lestari',
  'Dewi Anggraini',
  'Eko Saputra',
  'Fajar Ramadhan',
  'Gita Permata',
  'Hendra Wijaya'
];

const statusOptions = ['Hadir', 'Izin', 'Sakit', 'Alpa'];

let records = JSON.parse(localStorage.getItem('absensi9_records') || '[]');
let current = null;

const $ = id => document.getElementById(id);

function persist() {
  localStorage.setItem('absensi9_records', JSON.stringify(records));
}

function login() {
  const u = $('username').value.trim().toLowerCase();
  const p = $('password').value;

  if (!accounts[u] || accounts[u].password !== p) {
    $('loginError').textContent = 'Username atau password tidak sesuai.';
    return;
  }

  current = { username: u, ...accounts[u] };
  $('loginError').textContent = '';
  $('loginView').classList.add('hidden');
  $('appView').classList.remove('hidden');
  $('session').classList.remove('hidden');

  $('who').textContent = u;
  $('roleTag').textContent =
    current.role === 'class'
      ? 'Akun ' + classes.find(c => c.id === current.classId).name
      : current.role === 'piket'
      ? 'Petugas Piket'
      : 'Kesiswaan';

  $('attendanceDate').value = new Date().toISOString().slice(0, 10);
  $('filterMonth').value = new Date().toISOString().slice(0, 7);

  if (current.role === 'class') {
    $('pageTitle').textContent = 'Absensi ' + classes.find(c => c.id === current.classId).name;
    $('pageSub').textContent = 'Input kehadiran siswa setiap pagi';
    $('classInputArea').classList.remove('hidden');
    $('managerArea').classList.add('hidden');
    renderStudents();
  } else {
    $('pageTitle').textContent = 'Dashboard ' + (current.role === 'piket' ? 'Petugas Piket' : 'Kesiswaan');
    $('pageSub').textContent = 'Pemantauan absensi seluruh kelas';
    $('classInputArea').classList.add('hidden');
    $('managerArea').classList.remove('hidden');
    $('filterClass').innerHTML =
      '<option value="all">Semua kelas</option>' +
      classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    renderManager();
  }
  renderStats();
}

function logout() {
  current = null;
  $('appView').classList.add('hidden');
  $('session').classList.add('hidden');
  $('loginView').classList.remove('hidden');
  $('password').value = '';
}

function renderStats() {
  const selectedDate = $('attendanceDate').value || new Date().toISOString().slice(0, 10);
  const data =
    current.role === 'class'
      ? records.filter(r => r.classId === current.classId && r.date === selectedDate)
      : records;

  const count = s => data.filter(r => r.status === s).length;
  const bolosCount = data.filter(r => r.bolos || r.status === 'Bolos').length;

  $('stats').innerHTML = [
    ['Total catatan', data.length],
    ['Hadir', count('Hadir')],
    ['Izin', count('Izin')],
    ['Sakit', count('Sakit')],
    ['Alpa', count('Alpa')],
    ['Bolos', bolosCount]
  ]
    .map(([k, v]) => `<div class="stat"><span class="muted">${k}</span><b>${v}</b></div>`)
    .join('');
}

function renderStudents() {
  const c = current.classId;
  const d = $('attendanceDate').value;
  const existing = records.filter(r => r.classId === c && r.date === d);

  $('studentRows').innerHTML = demoNames
    .map((n, i) => {
      const old = existing.find(r => r.student === n);
      const rawStatus = old?.status === 'Bolos' ? 'Alpa' : old?.status || '';
      const isBolos = Boolean(old?.bolos || old?.status === 'Bolos');
      const isLate = Boolean(old?.late);

      return `<tr>
        <td>${i + 1}</td>
        <td>${n}</td>
        <td>
          <select class="status" id="s${i}">
            <option value="" ${!rawStatus ? 'selected' : ''}>-- Pilih status --</option>
            ${statusOptions
              .map(s => `<option value="${s}" ${rawStatus === s ? 'selected' : ''}>${s}</option>`)
              .join('')}
          </select>
        </td>
        <td><input type="checkbox" id="l${i}" ${isLate ? 'checked' : ''} title="Terlambat"></td>
        <td><input type="checkbox" id="b${i}" ${isBolos ? 'checked' : ''} title="Bolos"></td>
      </tr>`;
    })
    .join('');
}

function resetToday() {
  demoNames.forEach((_, i) => {
    $('s' + i).value = '';
    $('l' + i).checked = false;
    $('b' + i).checked = false;
  });
}

function saveAttendance() {
  const c = classes.find(x => x.id === current.classId);
  const date = $('attendanceDate').value;

  if (!date) {
    alert('Pilih tanggal absensi.');
    return;
  }

  for (let i = 0; i < demoNames.length; i++) {
    if (!$('s' + i).value) {
      alert('Pilih status untuk ' + demoNames[i] + ' terlebih dahulu.');
      return;
    }
  }

  demoNames.forEach((name, i) => {
    records = records.filter(r => !(r.classId === c.id && r.date === date && r.student === name));
    const status = $('s' + i).value;
    let late = $('l' + i).checked;
    const bolos = $('b' + i).checked;

    if (status !== 'Hadir') late = false;

    records.push({
      id: c.id + '-' + date + '-' + i,
      classId: c.id,
      className: c.name,
      date,
      student: name,
      status,
      late,
      bolos,
      note: ''
    });
  });

  persist();
  renderStats();
  alert('Absensi ' + c.name + ' berhasil disimpan ke data pusat pada browser ini.');
}

function formatNote(r) {
  const notes = [];
  if (r.late) notes.push('Terlambat');
  if (r.bolos || r.status === 'Bolos') notes.push('Bolos');
  if (r.note) notes.push(r.note);
  return notes.length ? notes.join(', ') : '-';
}

function renderManager() {
  const f = $('filterClass').value;
  const m = $('filterMonth').value;
  const data = records
    .filter(r => (f === 'all' || r.classId === f) && (!m || r.date.startsWith(m)))
    .sort((a, b) => b.date.localeCompare(a.date));

  $('allRows').innerHTML = data.length
    ? data
        .map(
          r => `<tr>
          <td>${r.date}</td>
          <td>${r.className}</td>
          <td>${r.student}</td>
          <td>
            <select class="status" onchange="changeStatus('${r.id}', this.value)" ${
            current.role !== 'piket' ? 'disabled' : ''
          }>
              ${statusOptions
                .map(s => `<option ${(r.status === 'Bolos' ? 'Alpa' : r.status) === s ? 'selected' : ''}>${s}</option>`)
                .join('')}
            </select>
          </td>
          <td>${formatNote(r)}</td>
        </tr>`
        )
        .join('')
    : `<tr><td colspan="5" class="muted">Belum ada data untuk filter ini.</td></tr>`;

  renderStats();
}

function changeStatus(id, status) {
  if (current.role !== 'piket') return;
  const r = records.find(x => x.id === id);
  if (!r) return;
  r.status = status;
  r.late = false;
  persist();
  renderManager();
}

function exportCSV() {
  const f = $('filterClass').value;
  const m = $('filterMonth').value;
  const data = records.filter(r => (f === 'all' || r.classId === f) && (!m || r.date.startsWith(m)));

  const rows = [
    ['Tanggal', 'Kelas', 'Nama', 'Status', 'Terlambat', 'Bolos', 'Catatan'],
    ...data.map(r => [
      r.date,
      r.className,
      r.student,
      r.status === 'Bolos' ? 'Alpa' : r.status,
      r.late ? 'Ya' : 'Tidak',
      r.bolos || r.status === 'Bolos' ? 'Ya' : 'Tidak',
      r.note
    ])
  ];

  const csv = rows
    .map(row => row.map(v => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(','))
    .join('\n');

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = 'rekap-absensi.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

$('attendanceDate').addEventListener('change', () => {
  if (current?.role === 'class') {
    renderStudents();
    renderStats();
  }
});

$('username').addEventListener('keydown', e => {
  if (e.key === 'Enter') login();
});

$('password').addEventListener('keydown', e => {
  if (e.key === 'Enter') login();
});