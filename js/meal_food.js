// js/meal_food.js
import { db } from './supabaseClient.js';

/**
 * Fetch all meal-food links with names
 */
export async function fetchMealFoods() {
  const { data, error } = await db
    .from('meal_food')
    .select(`
      id,
      meal_id,
      food_id,
      meals(name),
      foods(name)
    `)
    .order('id', { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Add a new meal-food link
 * @param {number} meal_id
 * @param {number} food_id
 */
export async function addMealFood(meal_id, food_id) {
  const { error } = await db.from('meal_food').insert([{ meal_id, food_id }]);
  if (error) throw new Error(error.message);
  return true;
}

/**
 * Delete a meal-food link
 * @param {number} id
 */
export async function deleteMealFood(id) {
  const { error } = await db.from('meal_food').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return true;
}

/**
 * Fetch all meals for dropdown
 */
export async function fetchMealsDropdown() {
  const { data, error } = await db.from('meals').select('meal_id, name');
  if (error) throw new Error(error.message);
  return data;
}

/**
 * Fetch all foods for dropdown
 */
export async function fetchFoodsDropdown() {
  const { data, error } = await db.from('foods').select('food_id, name');
  if (error) throw new Error(error.message);
  return data;
}
