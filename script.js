// Helper maps
const gradeBounds = [
  { min: 90, grade: 'O', point: 10 },
  { min: 80, grade: 'A+', point: 9 },
  { min: 70, grade: 'A', point: 8 },
  { min: 60, grade: 'B+', point: 7 },
  { min: 50, grade: 'B', point: 6 },
  { min: 40, grade: 'C', point: 5 },
  { min: 30, grade: 'D', point: 4 },
  { min: 0, grade: 'F', point: 0 }
];

let courses = JSON.parse(localStorage.getItem('courses')) || [];
let terms = [...new Set(courses.map(c => c.term))];
updateTermDropdown();
renderCourses();
renderCharts();

document.getElementById('course-form').addEventListener('submit', e => {
  e.preventDefault();
  
  const data = {
    term: document.getElementById('term-select').value,
    course: document.getElementById('course-name').value,
    credits: +document.getElementById('course-credits').value,
    gradeManual: document.getElementById('course-grade').value,
    caScores: [+document.getElementById('ca1').value || 0, +document.getElementById('ca2').value || 0, +document.getElementById('ca3').value || 0],
    weight: {
      attendance: +document.getElementById('w-att').value,
      ca: +document.getElementById('w-ca').value,
      mid: +document.getElementById('w-mid').value,
      end: +document.getElementById('w-end').value
    },
    score: {
      attendance: +document.getElementById('s-att').value,
      mid: +document.getElementById('s-mid').value,
      end: +document.getElementById('s-end').value
    },
  };

  const caAvg = data.caScores.filter(v => v).reduce((a,b)=>a+b,0) / data.caScores.filter(v => v).length || 0;
  const total = data.score.attendance + (caAvg * data.weight.ca / 100) + (data.score.mid * data.weight.mid / 100) + (data.score.end * data.weight.end / 100);
  const percent = Math.min((total / (data.weight.attendance + data.weight.ca + data.weight.mid + data.weight.end)) * 100, 100);

  const est = gradeBounds.find(g => percent >= g.min);

  data.percent = +percent.toFixed(2);
  data.estimatedGrade = data.gradeManual || est.grade;
  data.gradePoint = gradeBounds.find(g => g.grade === data.estimatedGrade).point;

  courses.push(data);
  localStorage.setItem('courses', JSON.stringify(courses));

  if (!terms.includes(data.term)) {
    terms.push(data.term);
    updateTermDropdown();
  }

  renderCourses();
  renderCharts();
  document.getElementById('course-form').reset();
});

document.getElementById('reset-btn').onclick = () => document.getElementById('course-form').reset();

function updateTermDropdown(){
  const sel = document.getElementById('term-select');
  sel.innerHTML = '<option value="">-- Select Term --</option>';
  terms.forEach(t => sel.innerHTML += `<option>${t}</option>`);
}

function renderCourses(){
  const tbody = document.querySelector('#course-table tbody');
  tbody.innerHTML = '';
  courses.forEach(c => {
    tbody.innerHTML += `<tr>
      <td>${c.term}</td>
      <td>${c.course}</td>
      <td>${c.credits}</td>
      <td>${c.percent}%</td>
      <td>${c.estimatedGrade}</td>
    </tr>`;
  });
}

function renderCharts(){
  const byTerm = {};
  courses.forEach(c => {
    byTerm[c.term] ??= { totalPoints: 0, totalCredits: 0 };
    byTerm[c.term].totalPoints += c.gradePoint * c.credits;
    byTerm[c.term].totalCredits += c.credits;
  });
  const termKeys = Object.keys(byTerm).sort();
  const tgpas = termKeys.map(t => +(byTerm[t].totalPoints / byTerm[t].totalCredits).toFixed(2));
  const cgpas = tgpas.map((_, i) => +(tgpas.slice(0, i+1).reduce((a,b)=>a+b,0)/(i+1)).toFixed(2));

  drawChart('tgpa-chart', termKeys, tgpas, 'TGPA Trend');
  drawChart('cgpa-chart', termKeys, cgpas, 'CGPA Progress');
}

function drawChart(id, labels, data, label){
  const ctx = document.getElementById(id).getContext('2d');
  if (window[id]) window[id].destroy();
  window[id] = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets: [{ label, data, borderColor: '#4F46E5', backgroundColor: 'rgba(79,70,229,0.3)', fill: true }] },
    options: { scales: { y: { beginAtZero: true, max:10 } } }
  });
}
