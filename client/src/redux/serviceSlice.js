import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getServices, addService, updateService, deleteService } from "../services/apiService";

// ---------- Async thunks (API calls) ----------
export const fetchServices = createAsyncThunk("services/fetchAll", async (_, { rejectWithValue }) => {
  try {
    return await getServices();
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const createService = createAsyncThunk("services/create", async (service, { rejectWithValue }) => {
  try {
    return await addService(service);
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const editService = createAsyncThunk("services/edit", async (service, { rejectWithValue }) => {
  try {
    return await updateService(service.id, service);
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const removeService = createAsyncThunk("services/remove", async (id, { rejectWithValue }) => {
  try {
    await deleteService(id);
    return id;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

// ---------- Slice ----------
const serviceSlice = createSlice({
  name: "services",
  initialState: {
    list: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      // fetch all services
      .addCase(fetchServices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchServices.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchServices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // add service
      .addCase(createService.fulfilled, (state, action) => {
        state.list.push(action.payload);
      })
      // edit service
      .addCase(editService.fulfilled, (state, action) => {
        const index = state.list.findIndex((s) => s.id === action.payload.id);
        if (index !== -1) state.list[index] = action.payload;
      })
      // delete service
      .addCase(removeService.fulfilled, (state, action) => {
        state.list = state.list.filter((s) => s.id !== action.payload);
      });
  },
});

export default serviceSlice.reducer;
