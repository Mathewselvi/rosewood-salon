# Rosewood Beauty Studio – Salon Booking Management

A React + JSON Server web app for booking appointments at a ladies beauty parlour in Kakkanad, Kochi.

**Live site:** https://rosewood-salon.vercel.app (admin: `admin@rosewood.com` / `admin123`)

Customers can browse salon services, filter and search them, pick a stylist, choose a date and a free time slot, apply a coupon and book. The app blocks any time slot that overlaps another booking of the same stylist. Customers can track the booking status, cancel upcoming appointments and print them. The admin can confirm, complete or cancel bookings, see dashboard stats, and add, edit or delete services.

## Project topics covered

| Topic | Where |
|---|---|
| Salon service listing | `pages/Services.jsx`, `components/ServiceCard.jsx` (search, category, price, duration, sort, wishlist) |
| Book appointments | `pages/ServiceDetails.jsx` (booking form with stylist, validation, coupon, WhatsApp option) |
| Choose date and time | Date input (no past dates) + `components/TimeSlots.jsx` (booked and past slots disabled) |
| Manage bookings | `pages/MyBookings.jsx` (Upcoming / Past / Cancelled, cancel, print) and `pages/Admin.jsx` |
| Booking status | Pending → Confirmed → Completed, or Cancelled. Admin changes it with a PATCH request; customers see a status tracker |

## Run locally

```bash
# 1. backend
cd server
npm install
npm start            # http://localhost:3000

# 2. frontend (new terminal)
cd client
npm install
npm run dev          # http://localhost:5173
```

**Demo logins**
- Customer: `user@test.com` / `user123`
- Admin: `admin@rosewood.com` / `admin123`

**Coupons:** `GLOW10` (10%), `FIRST20` (20%), `BRIDE15` (15%)

**Try the slot clash check:** log in, open *Haircut & Blow Dry*, choose *Anjali Menon* and **5 Dec 2026**. The 10:30, 11:00 and 11:30 slots are disabled because Anjali already has a 45-minute booking at 11:00.

## Features

- Services list with debounced search, category filter, max price slider, duration filter, sorting, and a wishlist saved in localStorage
- Service details with what's included, stylist choice (only stylists who do that category), date picker, time slots and price summary
- Slot clash check: two appointments of the same stylist can't overlap. Checked when slots are shown and again just before saving
- Past time slots for today are disabled; slots that would end after closing time (8 PM) are not shown
- Coupon codes, "Book on WhatsApp" button with booking details filled in
- Reviews with star rating; the service rating is recalculated as the average
- My Appointments: Upcoming / Past / Cancelled tabs, status tracker, cancel, print
- Admin: dashboard (total, pending, today, earned, expected, bookings by category bar chart, today's list), appointments table with status and date filters, add / edit / delete services, pause a service
- Login / Register with validation, protected routes, admin-only route, redirect back after login
- Dark mode, responsive layout, 404 page

## Class concepts → files (for viva)

| Concept | File(s) |
|---|---|
| Components, props, JSX | `Navbar`, `Footer`, `ServiceCard`, `FilterPanel`, `TimeSlots`, `StarRating`, `Loader` |
| useState | All forms, filters, tabs |
| useEffect | Loading data on page open, page titles, loading slots when stylist/date changes, auto-hide message |
| useMemo | Filtered + sorted services, slots, price summary, dashboard stats |
| useCallback + memo | `toggleWish` in `Services.jsx` with `memo(ServiceCard)` |
| useRef | Focus search box (`Services.jsx`), scroll to booking form, uncontrolled coupon input (`ServiceDetails.jsx`) |
| Custom hooks | `hooks/useLocalStorage.js` (wishlist), `hooks/useDebounce.js` (search) |
| Conditional rendering | Login/Logout, admin link, "Not available" badge, disabled slots, discount row |
| List rendering + keys | Services, slots, bookings, reviews, table rows |
| Controlled forms + validation | Booking form, Login, Register, Admin service form |
| Uncontrolled form (useRef) | Coupon field |
| Routing | `App.jsx`: `/`, `/services`, `/services/:id`, `/my-bookings`, `/admin`, `/login`, `/register`, `*` |
| useParams, useNavigate, useLocation, useSearchParams | `ServiceDetails.jsx`, `Login.jsx`, `Services.jsx` (`?category=Hair`) |
| State lifting | Filters live in `Services.jsx`, changed by `FilterPanel` |
| Context API | `context/AuthContext.jsx`, `context/ThemeContext.jsx` |
| Redux Toolkit | `redux/store.js`, `serviceSlice.js`, `bookingSlice.js` |
| createAsyncThunk + extraReducers | pending / fulfilled / rejected in both slices |
| useSelector, useDispatch, unwrap() | All pages |
| Axios instance + interceptors | `api/axiosInstance.js` |
| Common API function | `api/axiosService.js` |
| API service layer | `services/apiService.js` |
| HTTP methods | GET, POST (booking, review, service), PUT (edit service), PATCH (booking status), DELETE (service) |
| JSON Server query params | `/bookings?stylistId=1&date=2026-12-05`, `/users?email=...` |
| localStorage, JSON.stringify/parse | Login session, wishlist, theme |
| Array methods | filter, map, sort, reduce, some, find, findIndex, includes |
| Bootstrap | Grid, navbar, cards, forms, tables, badges, dark mode (`data-bs-theme`) |
| CSS Module | `components/ServiceCard.module.css` |
| CSS Grid, keyframes, media queries | `index.css` (`.slot-grid`, `@keyframes fadeUp`, breakpoints, print styles) |

## Folder structure

```
rosewood-salon/
├── server/              JSON Server (db.json + index.js for deployment)
└── client/src/
    ├── api/             axiosInstance.js, axiosService.js
    ├── services/        apiService.js
    ├── redux/           store.js, serviceSlice.js, bookingSlice.js
    ├── context/         AuthContext.jsx, ThemeContext.jsx
    ├── hooks/           useLocalStorage.js, useDebounce.js
    ├── components/      Navbar, Footer, ServiceCard, FilterPanel, TimeSlots, ProtectedRoute, Loader, StarRating
    ├── pages/           Home, Services, ServiceDetails, MyBookings, Login, Register, Admin, NotFound
    └── utils/           helpers.js (formatting, slot logic, coupons, WhatsApp)
```

## Data (db.json)

- `users` – name, email, password, phone, role
- `services` – name, category, price, duration (minutes), rating, image, includes, description, available
- `stylists` – name, role, experience, specialties (categories)
- `bookings` – customer, service, stylist, date, time, duration, price, discount, total, coupon, notes, status
- `reviews` – serviceId, userName, rating, comment, date

## Deployment (Vercel)

The whole project (website + API) runs on one Vercel project.

- Vercel can't save changes to `db.json` (its servers forget every write), so online the data is kept in a free **Upstash Redis** database connected to the Vercel project.
- `api/db.js` is a small Vercel function that answers the same URLs as JSON Server (`/services`, `/bookings?userId=2`, PATCH, PUT, DELETE...). The first time it runs it copies `server/db.json` into Redis. After that, every booking, account and admin change is saved there and stays after logout, restarts and new deploys.
- `vercel.json` builds the client (`client/dist`), sends `/api/...` to `api/db.js`, and sends every other path to `index.html` so refreshing `/services/1` works.
- `client/.env.production` sets `VITE_API_URL=/api` for the online build. `npm run dev` on a computer still uses JSON Server on port 3000.
- The online API never sends passwords back. Login asks the server for a user with that email **and** password (`loginUser` in `apiService.js`).

To redeploy: `vercel --prod` in the project folder (needs the Vercel CLI and the Upstash Redis database connected under the project's **Storage** tab).

> Note: this login is for learning only. Passwords are stored as plain text; a real app would use hashed passwords and tokens, and protect the admin API.
