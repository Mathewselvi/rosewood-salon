import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getBookings, getBookingsByUser, addBooking, patchBooking } from "../services/apiService";

// ---------- Async thunks ----------
export const fetchAllBookings = createAsyncThunk("bookings/fetchAll", async (_, { rejectWithValue }) => {
  try {
    return await getBookings();
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const fetchUserBookings = createAsyncThunk("bookings/fetchUser", async (userId, { rejectWithValue }) => {
  try {
    return await getBookingsByUser(userId);
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const createBooking = createAsyncThunk("bookings/create", async (booking, { rejectWithValue }) => {
  try {
    return await addBooking(booking);
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

// used for status change (Pending -> Confirmed -> Completed / Cancelled)
export const updateBookingStatus = createAsyncThunk(
  "bookings/updateStatus",
  async ({ id, status }, { rejectWithValue }) => {
    try {
      return await patchBooking(id, { status });
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// ---------- Slice ----------
const bookingSlice = createSlice({
  name: "bookings",
  initialState: {
    list: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearBookings: (state) => {
      state.list = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchAllBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchUserBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchUserBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createBooking.fulfilled, (state, action) => {
        state.list.push(action.payload);
      })
      .addCase(updateBookingStatus.fulfilled, (state, action) => {
        const index = state.list.findIndex((b) => b.id === action.payload.id);
        if (index !== -1) state.list[index] = action.payload;
      });
  },
});

export const { clearBookings } = bookingSlice.actions;
export default bookingSlice.reducer;
