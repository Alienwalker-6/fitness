// js/meals.js
// Requires: js/supabaseClient.js exporting `db` (Supabase client instance)
// Usage: <script type="module" src="js/meals.js"></script>

import { db } from './supabaseClient.js';

const form = document.getElementById('meal-form');
const tableContainer = document.getElementById('meals-table-container');
const statusMessage = document.getElementById('status-message');
const submitBtn = document.getElementById('submit-btn');

// Inputs
const mealNameInput = document.getElementById('Meal_Name');
const mealTimeInput = document.getElementById('Meal_Time');
const dietPlanSelect = document.getElementById('DietPlan_ID');
const workoutSelect = document.getElementById('Workout_ID');
const hiddenIdInput = document.getElementById('Meal_ID'); // hidden for edit mode

let isEditMode = false;
let editMealId = null;

const safeRender = (v) => (v === null || v === undefined || v === '') ? '—' : v;

// Populate dropdowns dynamically
async function populateDropdowns() {
  const [dietPlansRes, workoutsRes] = await Promise.all([
    db.from('diet_plans').select('dietplan_id, goal'),
    db.from('workouts').select('workout_id, name')
  ]);

  if (dietPlansRes.error || workoutsRes.error) {
    console.error('Dropdown fetch error:', dietPlansRes.error || workoutsRes.error);
    return;
  }

  // Populate Diet Plan
  dietPlanSelect.innerHTML = '<option value="">Select Diet Plan</option>';
  dietPlansRes.data.forEach(plan => {
    const opt = document.createElement('option');
    opt.value = plan.dietplan_id;
    opt.textContent = `#${plan.dietplan_id} - ${plan.goal}`;
    dietPlanSelect.appendChild(opt);
  });

  // Populate Workout
  workoutSelect.innerHTML = '<option value="">Optional: Link to Workout</option>';
  workoutsRes.data.forEach(work => {
    const opt = document.createElement('option');
    opt.value = work.workout_id;
    opt.textContent = `#${work.workout_id} - ${work.name}`;
    workoutSelect.appendChild(opt);
  });
}

// Fetch all meals
export async function fetchMeals() {
  tableContainer.innerHTML = '<div class="loading-ring"></div>';

  const { data, error } = await db
    .from('meals')
    .select('meal_id, name, time, dietplan_id, workout_id')
    .order('meal_id', { ascending: true });

  if (error) {
    console.error('fetchMeals error:', error);
    tableContainer.innerHTML = `<p class="text-red-600">❌ Error: ${error.message}</p>`;
    return;
  }

  if (!data.length) {
    tableContainer.innerHTML = '<p class="text-gray-500 italic">No meals found.</p>';
    return;
  }

  let tableHtml = `
    <table class="min-w-full divide-y divide-gray-200">
      <thead class="bg-gray-50">
        <tr>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">ID</th>
          <th class="px-4 py-2 text-xs font-bold text-gray-600">Meal Name</th>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">Time</th>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">Diet Plan</th>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">Workout</th>
          <th class="px-4 py-2 text-xs font-bold text-gray-600">Actions</th>
        </tr>
      </thead>
      <tbody class="bg-white divide-y divide-gray-200">
  `;

  data.forEach(m => {
    tableHtml += `
      <tr>
        <td class="px-3 py-2 text-sm">${safeRender(m.meal_id)}</td>
        <td class="px-4 py-2 text-sm">${escapeHtml(m.name)}</td>
        <td class="px-3 py-2 text-sm">${safeRender(m.time)}</td>
        <td class="px-3 py-2 text-sm">${safeRender(m.dietplan_id)}</td>
        <td class="px-3 py-2 text-sm">${safeRender(m.workout_id)}</td>
        <td class="px-4 py-2 text-sm">
          <button onclick="window.__meal_edit(${m.meal_id})" class="text-blue-600 hover:underline">Edit</button>
          <button onclick="window.__meal_delete(${m.meal_id})" class="text-red-600 hover:underline ml-2">Delete</button>
        </td>
      </tr>
    `;
  });

  tableHtml += `</tbody></table>`;
  tableContainer.innerHTML = tableHtml;
}

// Edit meal
window.__meal_edit = async function (meal_id) {
  const { data, error } = await db.from('meals').select('*').eq('meal_id', meal_id).single();
  if (error) {
    alert('Failed to fetch meal data.');
    console.error(error);
    return;
  }

  hiddenIdInput.value = data.meal_id;
  mealNameInput.value = data.name ?? '';
  mealTimeInput.value = data.time ?? '';
  dietPlanSelect.value = data.dietplan_id ?? '';
  workoutSelect.value = data.workout_id ?? '';

  isEditMode = true;
  editMealId = meal_id;

  submitBtn.textContent = 'Update Meal';
  statusMessage.className = 'text-blue-500';
  statusMessage.textContent = 'Editing meal. Make changes and click "Update Meal".';
};

// Delete meal
window.__meal_delete = async function (meal_id) {
  if (!confirm('Are you sure you want to delete this meal?')) return;

  const { error } = await db.from('meals').delete().eq('meal_id', meal_id);
  if (error) {
    alert('Error deleting meal: ' + error.message);
  } else {
    statusMessage.className = 'text-green-600';
    statusMessage.textContent = '✅ Meal deleted successfully.';
    fetchMeals();
  }
};

// Submit or update
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = mealNameInput.value.trim();
    const time = mealTimeInput.value;
    const dietplan_id = parseInt(dietPlanSelect.value) || null;
    const workout_id = parseInt(workoutSelect.value) || null;

    if (!name || !dietplan_id) {
      statusMessage.className = 'text-red-600';
      statusMessage.textContent = '❌ Please provide meal name and diet plan.';
      return;
    }

    const payload = { name, time, dietplan_id, workout_id };

    submitBtn.disabled = true;
    submitBtn.textContent = isEditMode ? 'Updating...' : 'Submitting...';
    statusMessage.className = 'text-blue-500';
    statusMessage.textContent = isEditMode ? 'Updating meal...' : 'Adding meal...';

    let error;
    if (isEditMode) {
      ({ error } = await db.from('meals').update(payload).eq('meal_id', editMealId));
    } else {
      ({ error } = await db.from('meals').insert([payload]));
    }

    if (error) {
      console.error(error);
      statusMessage.className = 'text-red-600';
      statusMessage.textContent = '❌ ' + error.message;
    } else {
      statusMessage.className = 'text-green-600';
      statusMessage.textContent = isEditMode ? '✅ Meal updated!' : '✅ Meal added!';
      form.reset();
      hiddenIdInput.value = '';
      isEditMode = false;
      editMealId = null;
      submitBtn.textContent = 'Submit Meal';
      fetchMeals();
    }

    submitBtn.disabled = false;
  });
}

// Utility
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Initialize
(async function init() {
  await populateDropdowns();
  await fetchMeals();

  document.addEventListener('click', function (e) {
    if (isEditMode && form && !form.contains(e.target)) {
      form.reset();
      hiddenIdInput.value = '';
      submitBtn.textContent = 'Submit Meal';
      isEditMode = false;
      editMealId = null;
      statusMessage.textContent = '';
    }
  });
})();
