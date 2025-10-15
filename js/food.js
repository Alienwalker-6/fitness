// js/food.js
// Requires: js/supabaseClient.js exporting `db` (Supabase client instance)
// Usage: <script type="module" src="js/food.js"></script>

import { db } from './supabaseClient.js';

const form = document.getElementById('food-form');
const tableContainer = document.getElementById('foods-table-container');
const statusMessage = document.getElementById('status-message');
const submitBtn = document.getElementById('submit-btn');

// Inputs
const nameInput = document.getElementById('Food_Name');
const caloriesInput = document.getElementById('Calories');
const carbsInput = document.getElementById('Carbs');
const proteinInput = document.getElementById('Protein');
const fatInput = document.getElementById('Fat');
const hiddenIdInput = document.getElementById('Food_ID'); // hidden for edit mode

let isEditMode = false;
let editFoodId = null;

const safeRender = (v) => (v === null || v === undefined || v === '') ? '—' : v;

// Fetch foods and render table
export async function fetchFoods() {
  if (!tableContainer) return;
  tableContainer.innerHTML = '<div class="loading-ring"></div>';

  const { data, error } = await db
    .from('foods')
    .select('*')
    .order('food_id', { ascending: true });

  if (error) {
    console.error('fetchFoods error:', error);
    tableContainer.innerHTML = `<p class="text-red-600">❌ Error fetching foods: ${escapeHtml(error.message)}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    tableContainer.innerHTML = '<p class="text-gray-500 italic">No foods found.</p>';
    return;
  }

  let tableHtml = `
    <table class="min-w-full divide-y divide-gray-200">
      <thead class="bg-gray-50">
        <tr>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">ID</th>
          <th class="px-4 py-2 text-xs font-bold text-gray-600">Name</th>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">Calories</th>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">Carbs</th>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">Protein</th>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">Fat</th>
          <th class="px-4 py-2 text-xs font-bold text-gray-600">Actions</th>
        </tr>
      </thead>
      <tbody class="bg-white divide-y divide-gray-200">
  `;

  data.forEach(f => {
    tableHtml += `
      <tr>
        <td class="px-3 py-2 text-sm">${safeRender(f.food_id)}</td>
        <td class="px-4 py-2 text-sm">${escapeHtml(f.name)}</td>
        <td class="px-3 py-2 text-sm">${safeRender(f.calories)}</td>
        <td class="px-3 py-2 text-sm">${safeRender(f.carbs)}</td>
        <td class="px-3 py-2 text-sm">${safeRender(f.protein)}</td>
        <td class="px-3 py-2 text-sm">${safeRender(f.fat)}</td>
        <td class="px-4 py-2 text-sm">
          <button onclick="window.__food_edit(${f.food_id})" class="text-blue-600 hover:underline">Edit</button>
          <button onclick="window.__food_delete(${f.food_id})" class="text-red-600 hover:underline ml-2">Delete</button>
        </td>
      </tr>
    `;
  });

  tableHtml += `</tbody></table>`;
  tableContainer.innerHTML = tableHtml;
}

// Edit food
window.__food_edit = async function (food_id) {
  const { data, error } = await db.from('foods').select('*').eq('food_id', food_id).single();
  if (error) {
    alert('Error fetching food: ' + error.message);
    console.error('__food_edit error:', error);
    return;
  }

  if (!data) return;

  hiddenIdInput.value = data.food_id;
  nameInput.value = data.name ?? '';
  caloriesInput.value = data.calories ?? '';
  carbsInput.value = data.carbs ?? '';
  proteinInput.value = data.protein ?? '';
  fatInput.value = data.fat ?? '';

  isEditMode = true;
  editFoodId = data.food_id;
  submitBtn.textContent = 'Update Food';
  statusMessage.className = 'text-blue-500';
  statusMessage.textContent = 'Editing food — update details and save.';
};

// Delete food
window.__food_delete = async function (food_id) {
  if (!confirm('Are you sure you want to delete this food item?')) return;
  const { error } = await db.from('foods').delete().eq('food_id', food_id);
  if (error) {
    alert('Error deleting food: ' + error.message);
    console.error('__food_delete error:', error);
  } else {
    statusMessage.className = 'text-green-600';
    statusMessage.textContent = '✅ Food deleted successfully.';
    await fetchFoods();
  }
};

// Add / Update food
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const calories = parseFloat(caloriesInput.value);
    const carbs = parseFloat(carbsInput.value);
    const protein = parseFloat(proteinInput.value);
    const fat = parseFloat(fatInput.value);

    if (!name || isNaN(calories)) {
      statusMessage.className = 'text-red-600';
      statusMessage.textContent = '❌ Please enter valid name and calories.';
      return;
    }

    const payload = { name, calories, carbs, protein, fat };

    submitBtn.disabled = true;
    submitBtn.textContent = isEditMode ? 'Updating...' : 'Adding...';
    statusMessage.className = 'text-blue-500';
    statusMessage.textContent = isEditMode ? 'Updating food item...' : 'Adding food item...';

    let resultError = null;

    if (isEditMode && editFoodId) {
      const { error } = await db.from('foods').update(payload).eq('food_id', editFoodId);
      resultError = error;
    } else {
      const { error } = await db.from('foods').insert([payload]);
      resultError = error;
    }

    if (resultError) {
      console.error('Food submit error:', resultError);
      statusMessage.className = 'text-red-600';
      statusMessage.textContent = '❌ ' + resultError.message;
    } else {
      statusMessage.className = 'text-green-600';
      statusMessage.textContent = isEditMode ? '✅ Food updated!' : '✅ Food added!';
      form.reset();
      hiddenIdInput.value = '';
      isEditMode = false;
      editFoodId = null;
      submitBtn.textContent = 'Submit Food';
      await fetchFoods();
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

// Initial load
(async function init() {
  await fetchFoods();

  // Reset edit mode when clicking outside form
  document.addEventListener('click', function (e) {
    if (isEditMode && form && !form.contains(e.target)) {
      form.reset();
      hiddenIdInput.value = '';
      submitBtn.textContent = 'Submit Food';
      isEditMode = false;
      editFoodId = null;
      statusMessage.textContent = '';
    }
  });
})();
