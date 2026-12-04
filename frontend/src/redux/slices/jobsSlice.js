import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { extractErrorMessage } from '../../api/axios';

export const fetchJobs = createAsyncThunk(
  'jobs/fetchJobs',
  async (params = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/jobs', { params });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Failed to fetch jobs'));
    }
  }
);

const jobsSlice = createSlice({
  name: 'jobs',
  initialState: {
    list: [],
    pagination: { page: 1, limit: 9, total: 0, totalPages: 1 },
    loading: false,
    error: null,
  },
  reducers: {
    toggleJobSavedLocal: (state, action) => {
      const { jobId, isSaved } = action.payload;
      const target = state.list.find((j) => j._id === jobId);
      if (target) {
        target.isSaved = isSaved;
      }
    },
    markJobAppliedLocal: (state, action) => {
      const target = state.list.find((j) => j._id === action.payload);
      if (target) {
        target.hasApplied = true;
        target.applicantsCount = (target.applicantsCount || 0) + 1;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchJobs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchJobs.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.jobs || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchJobs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { toggleJobSavedLocal, markJobAppliedLocal } = jobsSlice.actions;
export default jobsSlice.reducer;
