const STORAGE_KEY = 'payguard_za_shifts_v1';

let shifts = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

const shiftForm = document.getElementById('shiftForm');
const employeeNameInput = document.getElementById('employeeName');
const shiftDateInput = document.getElementById('shiftDate');
const hourlyRateInput = document.getElementById('hourlyRate');
const hoursWorkedInput = document.getElementById('hoursWorked');
const dayTypeInput = document.getElementById('dayType');
const nightShiftInput = document.getElementById('nightShift');

const ledgerBody = document.getElementById('ledgerBody');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');

const loadDemoBtn = document.getElementById('loadDemoBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const clearAllBtn = document.getElementById('clearAllBtn');

shiftDateInput.valueAsDate = new Date();

function calculateShiftMetrics(shift) {
  const { hours, rate, dayType, nightShift } = shift;
  const nightMultiplier = nightShift ? 1.10 : 1.00;
  const effectiveBaseRate = rate * nightMultiplier;

  let normalHours = 0;
  let overtimeHours = 0;
  let multiplierLabel = '1.0x';
  let grossPay = 0;
  const flags = [];

  if (dayType === 'weekday') {
    normalHours = Math.min(hours, 9);
    overtimeHours = Math.max(0, hours - 9);
    grossPay = (normalHours * effectiveBaseRate) + (overtimeHours * effectiveBaseRate * 1.5);
    multiplierLabel = overtimeHours > 0 ? '1.0x + 1.5x OT' : '1.0x Normal';
  } else if (dayType === 'sunday_normal') {
    normalHours = hours;
    grossPay = hours * effectiveBaseRate * 1.5;
    multiplierLabel = '1.5x Sunday';
  } else if (dayType === 'sunday_ot') {
    overtimeHours = hours;
    grossPay = hours * effectiveBaseRate * 2.0;
    multiplierLabel = '2.0x Sunday';
  } else if (dayType === 'holiday') {
    overtimeHours = hours;
    grossPay = hours * effectiveBaseRate * 2.0;
    multiplierLabel = '2.0x Holiday';
  }

  if (nightShift) {
    multiplierLabel += ' +10% Night';
  }

  if (hours > 12) {
    flags.push('Exceeds 12h daily BCEA limit');
  }

  return { normalHours, overtimeHours, multiplierLabel, grossPay, flags };
}

function saveShifts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(shifts));
}

function formatZAR(amount) {
  return 'R ' + amount.toLocaleString('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function getDayTypeLabel(type) {
  const labels = {
    weekday: 'Weekday / Sat',
    sunday_normal: 'Sunday (Scheduled)',
    sunday_ot: 'Sunday (Unscheduled)',
    holiday: 'Public Holiday'
  };
  return labels[type] || type;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderDashboard() {
  const query = searchInput.value.trim().toLowerCase();
  const filteredShifts = shifts.filter(s =>
    s.employee.toLowerCase().includes(query)
  );

  const employeeTotals = {};
  let totalHours = 0;
  let totalNormal = 0;
  let totalOt = 0;
  let totalPay = 0;
  let totalFlags = 0;

  shifts.forEach(s => {
    const calc = calculateShiftMetrics(s);
    totalHours += s.hours;
    totalNormal += calc.normalHours;
    totalOt += calc.overtimeHours;
    totalPay += calc.grossPay;
    totalFlags += calc.flags.length;

    if (!employeeTotals[s.employee]) {
      employeeTotals[s.employee] = { normal: 0, ot: 0, total: 0 };
    }
    employeeTotals[s.employee].normal += calc.normalHours;
    employeeTotals[s.employee].ot += calc.overtimeHours;
    employeeTotals[s.employee].total += s.hours;
  });

  const weeklyBreaches = [];
  Object.entries(employeeTotals).forEach(([emp, stats]) => {
    if (stats.ot > 10) {
      weeklyBreaches.push(`${emp} exceeded 10h weekly OT (${stats.ot.toFixed(1)}h)`);
      totalFlags++;
    }
    if (stats.normal > 45) {
      weeklyBreaches.push(`${emp} exceeded 45h normal week (${stats.normal.toFixed(1)}h)`);
      totalFlags++;
    }
  });

  document.getElementById('kpiTotalHours').textContent = `${totalHours.toFixed(1)} hrs`;
  document.getElementById('kpiHourSplit').textContent = `${totalNormal.toFixed(1)} normal · ${totalOt.toFixed(1)} overtime`;

  const maxEmployeeOt = Object.values(employeeTotals).reduce((max, e) => Math.max(max, e.ot), 0);
  document.getElementById('kpiOtCap').textContent = `${maxEmployeeOt.toFixed(1)} / 10.0 hrs`;

  const otPct = Math.min((maxEmployeeOt / 10) * 100, 100);
  const progressBar = document.getElementById('otProgressBar');
  progressBar.style.width = `${otPct}%`;
  progressBar.style.backgroundColor = maxEmployeeOt > 10 ? '#dc2626' : (maxEmployeeOt >= 8 ? '#d97706' : '#0f766e');

  document.getElementById('kpiTotalPay').textContent = formatZAR(totalPay);
  document.getElementById('kpiAlerts').textContent = `${totalFlags} ${totalFlags === 1 ? 'Flag' : 'Flags'}`;

  const banner = document.getElementById('complianceBanner');
  const bannerIcon = document.getElementById('bannerIcon');
  const bannerTitle = document.getElementById('bannerTitle');
  const bannerText = document.getElementById('bannerText');

  if (totalFlags > 0) {
    banner.className = 'banner banner-warn';
    bannerIcon.textContent = '!';
    bannerTitle.textContent = `BCEA Compliance Alert (${totalFlags} ${totalFlags === 1 ? 'Issue' : 'Issues'} Detected)`;
    bannerText.textContent = weeklyBreaches.length > 0
      ? weeklyBreaches.join(' · ')
      : 'One or more shifts exceed the 12-hour statutory daily working limit under Section 10.';
  } else {
    banner.className = 'banner banner-ok';
    bannerIcon.textContent = '✓';
    bannerTitle.textContent = 'BCEA Status: Compliant';
    bannerText.textContent = 'All logged shifts are within the statutory 45-hour normal week and 10-hour weekly overtime cap.';
  }

  ledgerBody.innerHTML = '';
  emptyState.style.display = filteredShifts.length === 0 ? 'block' : 'none';

  filteredShifts.forEach(shift => {
    const calc = calculateShiftMetrics(shift);
    const empStats = employeeTotals[shift.employee];
    const hasWeeklyWarn = empStats.ot > 10 || empStats.normal > 45;
    const hasDailyDanger = calc.flags.length > 0;

    let badgeHtml = '<span class="pill pill-ok">Compliant</span>';
    if (hasDailyDanger) {
      badgeHtml = `<span class="pill pill-danger" title="${calc.flags.join(', ')}">&gt;12h Daily Cap</span>`;
    } else if (hasWeeklyWarn) {
      badgeHtml = '<span class="pill pill-warn">Weekly Cap Alert</span>';
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <span class="emp-name">${escapeHtml(shift.employee)}</span>
        <span class="meta-sub">Base: ${formatZAR(shift.rate)}/hr</span>
      </td>
      <td>
        <span>${shift.date}</span>
        <span class="meta-sub">${getDayTypeLabel(shift.dayType)}</span>
      </td>
      <td>
        <strong>${shift.hours.toFixed(1)}h</strong>
        <span class="meta-sub">${calc.normalHours.toFixed(1)}n / ${calc.overtimeHours.toFixed(1)}ot</span>
      </td>
      <td><span class="meta-sub">${calc.multiplierLabel}</span></td>
      <td><strong>${formatZAR(calc.grossPay)}</strong></td>
      <td>${badgeHtml}</td>
      <td>
        <button class="delete-btn" data-id="${shift.id}" title="Remove shift" aria-label="Remove shift">✕</button>
      </td>
    `;
    ledgerBody.appendChild(tr);
  });
}

shiftForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const newShift = {
    id: Date.now().toString(),
    employee: employeeNameInput.value.trim(),
    date: shiftDateInput.value,
    rate: parseFloat(hourlyRateInput.value),
    hours: parseFloat(hoursWorkedInput.value),
    dayType: dayTypeInput.value,
    nightShift: nightShiftInput.checked
  };
  shifts.unshift(newShift);
  saveShifts();
  renderDashboard();
  hoursWorkedInput.value = '';
  nightShiftInput.checked = false;
});

ledgerBody.addEventListener('click', (e) => {
  const btn = e.target.closest('.delete-btn');
  if (!btn) return;
  const id = btn.getAttribute('data-id');
  shifts = shifts.filter(s => s.id !== id);
  saveShifts();
  renderDashboard();
});

searchInput.addEventListener('input', renderDashboard);

clearAllBtn.addEventListener('click', () => {
  if (shifts.length === 0) return;
  shifts = [];
  saveShifts();
  renderDashboard();
});

loadDemoBtn.addEventListener('click', () => {
  const today = new Date().toISOString().slice(0, 10);
  shifts = [
    { id: '101', employee: 'Thabo Mokoena', date: today, rate: 95.00, hours: 11, dayType: 'weekday', nightShift: false },
    { id: '102', employee: 'Naledi Khumalo', date: today, rate: 110.00, hours: 8, dayType: 'holiday', nightShift: true },
    { id: '103', employee: 'Liam van der Merwe', date: today, rate: 80.00, hours: 9, dayType: 'weekday', nightShift: false },
    { id: '104', employee: 'Thabo Mokoena', date: today, rate: 95.00, hours: 13, dayType: 'sunday_ot', nightShift: false }
  ];
  saveShifts();
  renderDashboard();
});

exportCsvBtn.addEventListener('click', () => {
  if (shifts.length === 0) {
    alert('Add at least one shift or load sample data before exporting.');
    return;
  }
  const headers = ['Employee', 'Date', 'Day Type', 'Night Shift', 'Base Rate (ZAR)', 'Total Hours', 'Normal Hours', 'Overtime Hours', 'Multiplier', 'Gross Pay (ZAR)'];
  const rows = shifts.map(s => {
    const calc = calculateShiftMetrics(s);
    return [
      `"${s.employee.replace(/"/g, '""')}"`,
      s.date,
      `"${getDayTypeLabel(s.dayType)}"`,
      s.nightShift ? 'Yes' : 'No',
      s.rate.toFixed(2),
      s.hours.toFixed(1),
      calc.normalHours.toFixed(1),
      calc.overtimeHours.toFixed(1),
      `"${calc.multiplierLabel}"`,
      calc.grossPay.toFixed(2)
    ].join(',');
  });
  const csvContent = [headers.join(','), ...rows].join(String.fromCharCode(10));
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const todayStr = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `PayGuard_ZA_Payroll_${todayStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
});

renderDashboard();
