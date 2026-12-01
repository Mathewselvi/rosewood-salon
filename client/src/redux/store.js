import { configureStore } from "@reduxjs/toolkit";
import serviceReducer from "./serviceSlice";
import bookingReducer from "./bookingSlice";

// Redux store: combines all slices
const store = configureStore({
  reducer: {
    services: serviceReducer,
    bookings: bookingReducer,
  },
});

export default store;
