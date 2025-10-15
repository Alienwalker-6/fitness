// js/workout.js
import { db } from './supabaseClient.js';

const form = document.getElementById('workout-form');
const usersSelect = document.getElementById('users-select');
const tableContainer = document.getElementById('workouts-table');
const status = document.getElementById('w-status');
const submitBtn = document.getElementById('w-submit');

let editMode = false;
let editId = null;

async function loaduserss() {
  const { data, error } = await db.from('userss').select('users_id, name').order('users_id');
  if (error) { usersSelect.innerHTML = '<option value="">Error loading userss</option>'; return; }
  usersSelect.innerHTML = data.map(u => `<option value="${u.users_id}">${u.name} (${u.users_id})</option>`).join('');
}

async function fetchWorkouts() {
  tableContainer.innerHTML = '<div class="loading-ring"></div>';
  const [{ data: workouts, error: wErr }, { data: userss, error: uErr }] = await Promise.all([
    db.from('workouts').select('*').order('workout_id', { ascending: true }),
    db.from('userss').select('users_id, name')
  ]);
  if (wErr) return tableContainer.innerHTML = `<p class="text-red-600">Error: ${wErr.message}</p>`;
  const usersMap = (userss || []).reduce((m,u) => { m[u.users_id] = u.name; return m; }, {});
  if (!workouts.length) return tableContainer.innerHTML = '<p class="italic text-gray-500">No workouts yet.</p>';

  let html = `<table class="min-w-full"><thead><tr>
    <th class="px-3 py-2 text-left">ID</th>
    <th class="px-3 py-2 text-left">users</th>
    <th class="px-3 py-2 text-left">Name</th>
    <th class="px-3 py-2 text-left">Type</th>
    <th class="px-3 py-2 text-left">Duration</th>
    <th class="px-3 py-2 text-left">Calories</th>
    <th class="px-3 py-2 text-left">Actions</th>
  </tr></thead><tbody>`;

  workouts.forEach(w => {
    html += `<tr>
      <td class="px-3 py-2">${w.workout_id}</td>
      <td class="px-3 py-2">${usersMap[w.users_id] ?? '—'}</td>
      <td class="px-3 py-2">${w.name}</td>
      <td class="px-3 py-2">${w.type ?? '—'}</td>
      <td class="px-3 py-2">${w.duration ?? '—'}</td>
      <td class="px-3 py-2">${w.calories_burned ?? '—'}</td>
      <td class="px-3 py-2">
        <button onclick="editWorkout(${w.workout_id})" class="text-blue-600">Edit</button>
        <button onclick="deleteWorkout(${w.workout_id})" class="text-red-600 ml-2">Delete</button>
      </td>
    </tr>`;
  });
  html += `</tbody></table>`;
  tableContainer.innerHTML = html;
}

window.editWorkout = async (id) => {
  const { data, error } = await db.from('workouts').select('*').eq('workout_id', id).single();
  if (error) return alert('Fetch error');
  document.getElementById('users-select').value = data.users_id;
  document.getElementById('w-name').value = data.name;
  document.getElementById('w-type').value = data.type ?? '';
  document.getElementById('w-duration').value = data.duration ?? '';
  document.getElementById('w-cal').value = data.calories_burned ?? '';
  editMode = true; editId = id;
  submitBtn.textContent = 'Update Workout';
  status.textContent = 'Editing...';
  status.className = 'text-blue-600';
};

window.deleteWorkout = async (id) => {
  if (!confirm('Delete workout?')) return;
  const { error } = await db.from('workouts').delete().eq('workout_id', id);
  if (error) return alert('Delete error: ' + error.message);
  status.textContent = 'Deleted.';
  status.className = 'text-green-600';
  fetchWorkouts();
};

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  submitBtn.disabled = true;
  const payload = {
    users_id: parseInt(usersSelect.value),
    name: document.getElementById('w-name').value,
    type: document.getElementById('w-type').value || null,
    duration: parseInt(document.getElementById('w-duration').value) || null,
    calories_burned: parseFloat(document.getElementById('w-cal').value) || null
  };
  if (editMode) {
    const { error } = await db.from('workouts').update(payload).eq('workout_id', editId);
    if (error) status.innerText = 'Error: ' + error.message, status.className = 'text-red-600';
    else {
      status.innerText = 'Workout updated ✔'; status.className = 'text-green-600';
      form.reset(); editMode = false; editId = null; submitBtn.textContent = 'Submit Workout';
      fetchWorkouts();
    }
  } else {
    const { error } = await db.from('workouts').insert([payload]);
    if (error) status.innerText = 'Error: ' + error.message, status.className = 'text-red-600';
    else {
      status.innerText = 'Workout added ✔'; status.className = 'text-green-600'; form.reset(); fetchWorkouts();
    }
  }
  submitBtn.disabled = false;
});

// init
loaduserss();
fetchWorkouts();
