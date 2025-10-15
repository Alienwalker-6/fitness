// users.js
import { db } from './supabaseClient.js';

/**
 * Fetch all userss from Supabase
 * @returns {Promise<Array>}
 */
export async function fetchuserss() {
  const { data, error } = await db.from('userss').select('*').order('users_id', { ascending: true });
  if (error) throw new Error(error.message);
  return data;
}

/**
 * Add a new users
 * @param {Object} payload - { name, age, weight, height, goal }
 */
export async function addusers(payload) {
  const { error } = await db.from('userss').insert([payload]);
  if (error) throw new Error(error.message);
  return true;
}

/**
 * Update an existing users
 * @param {number} id - users_id
 * @param {Object} payload - { name, age, weight, height, goal }
 */
export async function updateusers(id, payload) {
  const { error } = await db.from('userss').update(payload).eq('users_id', id);
  if (error) throw new Error(error.message);
  return true;
}

/**
 * Delete a users by ID
 * @param {number} id - users_id
 */
export async function deleteusers(id) {
  const { error } = await db.from('userss').delete().eq('users_id', id);
  if (error) throw new Error(error.message);
  return true;
}

/**
 * Get a single users by ID
 * @param {number} id - users_id
 * @returns {Promise<Object>}
 */
export async function getusersById(id) {
  const { data, error } = await db.from('userss').select('*').eq('users_id', id).single();
  if (error) throw new Error(error.message);
  return data;
}
