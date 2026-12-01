import commonAPI from "../api/axiosService";

// ---------- Users ----------
export const getUserByEmail = (email) => commonAPI("GET", `/users?email=${encodeURIComponent(email)}`);
// login: the server looks for a user with this email AND password
// (the online API never sends passwords back, so the check happens on the server)
export const loginUser = (email, password) =>
  commonAPI("GET", `/users?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`);
export const registerUser = (user) => commonAPI("POST", "/users", user);

// ---------- Services ----------
export const getServices = () => commonAPI("GET", "/services");
export const getServiceById = (id) => commonAPI("GET", `/services/${id}`);
export const addService = (service) => commonAPI("POST", "/services", service);
export const updateService = (id, service) => commonAPI("PUT", `/services/${id}`, service);
export const deleteService = (id) => commonAPI("DELETE", `/services/${id}`);

// ---------- Stylists ----------
export const getStylists = () => commonAPI("GET", "/stylists");

// ---------- Bookings ----------
export const getBookings = () => commonAPI("GET", "/bookings");
export const getBookingsByUser = (userId) => commonAPI("GET", `/bookings?userId=${userId}`);
export const getBookingsByStylistDate = (stylistId, date) =>
  commonAPI("GET", `/bookings?stylistId=${stylistId}&date=${date}`);
export const addBooking = (booking) => commonAPI("POST", "/bookings", booking);
export const patchBooking = (id, changes) => commonAPI("PATCH", `/bookings/${id}`, changes);

// ---------- Reviews ----------
export const getReviewsByService = (serviceId) => commonAPI("GET", `/reviews?serviceId=${serviceId}`);
export const addReview = (review) => commonAPI("POST", "/reviews", review);
