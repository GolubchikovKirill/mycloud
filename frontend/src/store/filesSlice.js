import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api } from '../api/client';

export const fetchFiles = createAsyncThunk('files/fetch', async (ownerId, { rejectWithValue }) => {
  try {
    const query = ownerId ? `?owner=${ownerId}` : '';
    return await api.get(`/storage/files/${query}`);
  } catch (err) {
    return rejectWithValue(err);
  }
});

export const uploadFile = createAsyncThunk(
  'files/upload',
  async ({ file, comment, ownerId }, { dispatch, rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (comment) formData.append('comment', comment);
      await api.postForm('/storage/files/', formData);
      dispatch(fetchFiles(ownerId));
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

export const deleteFile = createAsyncThunk('files/delete', async ({ id, ownerId }, { dispatch, rejectWithValue }) => {
  try {
    await api.delete(`/storage/files/${id}/`);
    dispatch(fetchFiles(ownerId));
  } catch (err) {
    return rejectWithValue(err);
  }
});

export const updateFile = createAsyncThunk(
  'files/update',
  async ({ id, original_name, comment, ownerId }, { dispatch, rejectWithValue }) => {
    try {
      await api.patch(`/storage/files/${id}/`, { original_name, comment });
      dispatch(fetchFiles(ownerId));
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

const filesSlice = createSlice({
  name: 'files',
  initialState: { items: [], status: 'idle' },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFiles.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchFiles.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = 'ready';
      })
      .addCase(fetchFiles.rejected, (state) => {
        state.status = 'error';
      })
      .addCase(uploadFile.rejected, (state) => {
        state.status = 'error';
      });
  },
});

export default filesSlice.reducer;
