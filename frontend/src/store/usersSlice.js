import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api } from '../api/client';

export const fetchUsers = createAsyncThunk('users/fetch', async (_, { rejectWithValue }) => {
  try {
    return await api.get('/accounts/users/');
  } catch (err) {
    return rejectWithValue(err);
  }
});

export const deleteUser = createAsyncThunk('users/delete', async (id, { dispatch, rejectWithValue }) => {
  try {
    await api.delete(`/accounts/users/${id}/`);
    dispatch(fetchUsers());
  } catch (err) {
    return rejectWithValue(err);
  }
});

export const toggleAdmin = createAsyncThunk(
  'users/toggleAdmin',
  async ({ id, is_admin }, { dispatch, rejectWithValue }) => {
    try {
      await api.patch(`/accounts/users/${id}/`, { is_admin });
      dispatch(fetchUsers());
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

const usersSlice = createSlice({
  name: 'users',
  initialState: { items: [], status: 'idle' },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = 'ready';
      })
      .addCase(fetchUsers.rejected, (state) => {
        state.status = 'error';
      });
  },
});

export default usersSlice.reducer;
