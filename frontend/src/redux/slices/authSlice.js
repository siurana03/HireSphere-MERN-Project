import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { extractErrorMessage } from '../../api/axios';

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/auth/me');
      return res.data.data.user;
    } catch (err) {
      localStorage.removeItem('hiresphere_token');
      return rejectWithValue(extractErrorMessage(err, 'Session expired'));
    }
  }
);

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, { rejectWithValue }) => {
    try {
      const res = await api.post('/auth/login', credentials);
      const { token, user } = res.data.data;
      localStorage.setItem('hiresphere_token', token);
      return { token, user };
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Invalid login credentials'));
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await api.post('/auth/register', payload);
      const { token, user } = res.data.data;
      localStorage.setItem('hiresphere_token', token);
      return { token, user };
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Registration failed'));
    }
  }
);

const initialToken = localStorage.getItem('hiresphere_token');

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: initialToken || null,
    loading: Boolean(initialToken),
    authSubmitting: false,
    error: null,
  },
  reducers: {
    logout: (state) => {
      localStorage.removeItem('hiresphere_token');
      state.user = null;
      state.token = null;
      state.error = null;
    },
    clearAuthError: (state) => {
      state.error = null;
    },
    updateUserField: (state, action) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.error = null;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.token = null;
      })
      .addCase(loginUser.pending, (state) => {
        state.authSubmitting = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.authSubmitting = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.authSubmitting = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.authSubmitting = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.authSubmitting = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.authSubmitting = false;
        state.error = action.payload;
      });
  },
});

export const { logout, clearAuthError, updateUserField } = authSlice.actions;
export default authSlice.reducer;
