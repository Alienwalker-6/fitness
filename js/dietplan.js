// js/dietplan.js
// Requires: js/supabaseClient.js exporting `db` (ES module)
// Usage: <script type="module" src="js/dietplan.js"></script>

import { db } from './supabaseClient.js';

const form = document.getElementById('dietplan-form');
const tableContainer = document.getElementById('dietplans-table-container');
const statusMessage = document.getElementById('status-message');
const submitBtn = document.getElementById('submit-btn');

const usersSelect = document.getElementById('users_Select'); // <select> of userss
const goalInput = document.getElementById('Goal'); // e.g., select or input
const startDateInput = document.getElementById('Start_Date'); // <input type="date">
const endDateInput = document.getElementById('End_Date'); // <input type="date">
const hiddenIdInput = document.getElementById('DietPlan_ID'); // hidden input for dietplan_id when editing

let isEditMode = false;
let editDietPlanId = null;

const safeRender = (v) => (v === null || v === undefined || v === '') ? '—' : v;

// Populate userss dropdown for linking diet plans to userss
export async function fetchuserssForSelect() {
  if (!usersSelect) return;
  usersSelect.innerHTML = '<option value="">Loading userss...</option>';
  const { data, error } = await db.from('userss').select('users_id, name').order('name');
  if (error) {
    usersSelect.innerHTML = '<option value="">Failed to load userss</option>';
    console.error('fetchuserssForSelect:', error);
    return;
  }
  if (!data || data.length === 0) {
    usersSelect.innerHTML = '<option value="">No userss found</option>';
    return;
  }
  usersSelect.innerHTML = '<option value="">Select a users</option>' + data.map(u => `<option value="${u.users_id}">${escapeHtml(u.name)} (ID: ${u.users_id})</option>`).join('');
}

// Fetch diet plans and render table
export async function fetchDietPlans() {
  if (!tableContainer) return;
  tableContainer.innerHTML = '<div class="loading-ring"></div>';
  const { data, error } = await db
    .from('diet_plans')
    .select('dietplan_id, users_id, goal, start_date, end_date, userss(name)')
    .order('dietplan_id');

  if (error) {
    tableContainer.innerHTML = `<p class="text-red-600">❌ Error: ${escapeHtml(error.message)}</p>`;
    console.error('fetchDietPlans:', error);
    return;
  }

  if (!data || data.length === 0) {
    tableContainer.innerHTML = '<p class="text-gray-500 italic">No diet plans found.</p>';
    return;
  }

  let tableHtml = `
    <table class="min-w-full divide-y divide-gray-200">
      <thead class="bg-gray-50">
        <tr>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">ID</th>
          <th class="px-4 py-2 text-xs font-bold text-gray-600">users</th>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">Goal</th>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">Start Date</th>
          <th class="px-3 py-2 text-xs font-bold text-gray-600">End Date</th>
          <th class="px-4 py-2 text-xs font-bold text-gray-600">Actions</th>
        </tr>
      </thead>
      <tbody class="bg-white divide-y divide-gray-200">
  `;

  data.forEach(p => {
    const usersName = p.userss?.name ?? `users #${p.users_id}`;
    tableHtml += `
      <tr>
        <td class="px-3 py-2 text-sm">${safeRender(p.dietplan_id)}</td>
        <td class="px-4 py-2 text-sm">${escapeHtml(usersName)}</td>
        <td class="px-3 py-2 text-sm">${safeRender(p.goal)}</td>
        <td class="px-3 py-2 text-sm">${safeRender(formatDateForDisplay(p.start_date))}</td>
        <td class="px-3 py-2 text-sm">${safeRender(formatDateForDisplay(p.end_date))}</td>
        <td class="px-4 py-2 text-sm">
          <button onclick="window.__dietplan_edit(${p.dietplan_id})" class="text-blue-600 hover:underline">Edit</button>
          <button onclick="window.__dietplan_delete(${p.dietplan_id})" class="text-red-600 hover:underline ml-2">Delete</button>
        </td>
      </tr>
    `;
  });

  tableHtml += `</tbody></table>`;
  tableContainer.innerHTML = tableHtml;
}

// Prepare form for editing
window.__dietplan_edit = async function (dietplan_id) {
  const { data, error } = await db.from('diet_plans').select('*').eq('dietplan_id', dietplan_id).single();
  if (error) {
    alert('Failed to fetch diet plan: ' + error.message);
    console.error('__dietplan_edit:', error);
    return;
  }

  if (!data) return;

  hiddenIdInput.value = data.dietplan_id;
  usersSelect.value = data.users_id ?? '';
  goalInput.value = data.goal ?? '';
  startDateInput.value = data.start_date ? data.start_date.split('T')[0] : '';
  endDateInput.value = data.end_date ? data.end_date.split('T')[0] : '';

  isEditMode = true;
  editDietPlanId = data.dietplan_id;
  submitBtn.textContent = 'Update Diet Plan';
  statusMessage.className = 'text-blue-500';
  statusMessage.textContent = 'Editing diet plan. Make changes and click "Update Diet Plan".';
};

// Delete diet plan
window.__dietplan_delete = async function (dietplan_id) {
  if (!confirm('Are you sure you want to delete this diet plan?')) return;
  const { error } = await db.from('diet_plans').delete().eq('dietplan_id', dietplan_id);
  if (error) {
    alert('Error deleting diet plan: ' + error.message);
    console.error('__dietplan_delete:', error);
  } else {
    statusMessage.className = 'text-green-600';
    statusMessage.textContent = '✅ Diet plan deleted.';
    await fetchDietPlans();
  }
};

// Form submit -> Insert / Update
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submitBtn.disabled = true;
    submitBtn.textContent = isEditMode ? 'Updating...' : 'Submitting...';
    statusMessage.className = 'text-blue-500';
    statusMessage.textContent = isEditMode ? 'Updating diet plan...' : 'Adding diet plan...';

    // Basic validation
    const users_id = usersSelect.value ? parseInt(usersSelect.value) : null;
    const goal = goalInput.value?.trim();
    const start_date = startDateInput.value;
    const end_date = endDateInput.value;

    if (!users_id) {
      statusMessage.className = 'text-red-600';
      statusMessage.textContent = '❌ Please select a users.';
      submitBtn.disabled = false;
      submitBtn.textContent = isEditMode ? 'Update Diet Plan' : 'Submit Diet Plan';
      return;
    }
    if (!goal || !start_date || !end_date) {
      statusMessage.className = 'text-red-600';
      statusMessage.textContent = '❌ Please fill all required fields.';
      submitBtn.disabled = false;
      submitBtn.textContent = isEditMode ? 'Update Diet Plan' : 'Submit Diet Plan';
      return;
    }

    const payload = {
      users_id,
      goal,
      start_date,
      end_date
    };

    let resultError = null;
    if (isEditMode && editDietPlanId) {
      const { error } = await db.from('diet_plans').update(payload).eq('dietplan_id', editDietPlanId);
      resultError = error;
    } else {
      const { error } = await db.from('diet_plans').insert([payload]);
      resultError = error;
    }

    if (resultError) {
      statusMessage.className = 'text-red-600';
      statusMessage.textContent = '❌ ' + resultError.message;
      console.error('dietplan submit error:', resultError);
    } else {
      statusMessage.className = 'text-green-600';
      statusMessage.textContent = isEditMode ? '✅ Diet plan updated!' : '✅ Diet plan added!';
      form.reset();
      hiddenIdInput.value = '';
      isEditMode = false;
      editDietPlanId = null;
      submitBtn.textContent = 'Submit Diet Plan';
      await fetchDietPlans();
      await fetchuserssForSelect(); // refresh users list if needed
    }

    submitBtn.disabled = false;
  });
}

// Utility helpers
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatDateForDisplay(dateVal) {
  if (!dateVal) return '';
  // dateVal might be 'YYYY-MM-DD' or a full ISO; extract date part
  return String(dateVal).split('T')[0];
}

// Initial load
(async function init() {
  await fetchuserssForSelect();
  await fetchDietPlans();

  // Optional: reset form if clicking outside (mimics userss module behavior)
  document.addEventListener('click', function (e) {
    if (isEditMode && form && !form.contains(e.target)) {
      form.reset();
      hiddenIdInput.value = '';
      submitBtn.textContent = 'Submit Diet Plan';
      isEditMode = false;
      editDietPlanId = null;
      statusMessage.textContent = '';
    }
  });
})();
