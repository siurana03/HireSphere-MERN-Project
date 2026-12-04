import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import notificationsReducer from './slices/notificationsSlice';
import jobsReducer from './slices/jobsSlice';

const store = createStore();

function createStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      notifications: notificationsReducer,
      jobs: jobsReducer,
    },
  });
}

export default store;
