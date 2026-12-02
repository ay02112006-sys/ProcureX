# ProcureX

A quotation and purchase-order app for restaurants, cafés and hostel messes. A buyer shares one request for quotation (RFQ) with existing suppliers. Suppliers open the link on a phone, enter unit prices and delivery time, and submit without an account.

## Run it locally

Use Node.js **22.12 or newer**, npm and MongoDB. Extract the ZIP and open two terminals in the `procurex` folder. The commands below use Windows PowerShell. On macOS or Linux, use `cp .env.example .env` in place of `Copy-Item`.

**1. Start MongoDB.** For a local installation, install MongoDB Community Server and start its service. On Windows, open Services and start **MongoDB Server**. The default connection is `mongodb://127.0.0.1:27017/procurex`. For Atlas, create a database user, allow your computer's IP address and set `MONGODB_URI` to your driver's connection string with `/procurex` before its query string.

**2. Set up the backend.** Run these commands in the first terminal.

```powershell
cd backend
npm ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Paste the generated value after `JWT_SECRET=` in `backend/.env`. Then run the following commands.

```powershell
npm run seed
npm start
```

The optional seed creates `demo@procurex.example`, three suppliers, six items and five sample RFQs with quotes and orders. On the first run, it prints a generated demo password. You can instead set `DEMO_PASSWORD` in `.env` before seeding. Running the seed again preserves the existing account and its data. You can also sign up with your own email.

**3. Start the frontend.** Use the second terminal.

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm start
```

Open **http://localhost:1234**. The API runs on port 5000. Use `localhost` consistently for both addresses so the browser sends the session cookie. `npm run dev` in `backend` restarts Express when a source file changes.

## Environment settings

| File | Variable | Purpose |
| --- | --- | --- |
| `backend/.env` | `MONGODB_URI` | MongoDB connection string, including database name |
| `backend/.env` | `JWT_SECRET` | Private signing key of at least 32 characters |
| `backend/.env` | `FRONTEND_URL` | Exact frontend origin, including scheme and port |
| `backend/.env` | `PORT` | API port, defaults to 5000 |
| `backend/.env` | `DEMO_PASSWORD` | Optional password used only when creating the demo buyer |
| `backend/.env` | `TEST_MONGODB_URI` | Test server connection, defaults to `mongodb://127.0.0.1:27017` |
| `frontend/.env` | `API_BASE_URL` | Public API address ending in `/api`. Parcel reads this at build time. |

For a phone on the same Wi-Fi, use your computer's LAN IP in both URL settings, restart both servers, and open the frontend by that IP before copying the supplier link. Run `npm start -- --host 0.0.0.0` in `frontend` for LAN access. The phone must be able to reach both ports. Clipboard access depends on the browser's secure-context rules. The link field also supports manual copying.

## Try the workflow

1. Sign up, log in, and add suppliers and regular items. A local 10-digit phone number is treated as Indian. International suppliers can enter `+` and their country code.
2. Select **Create RFQ**, choose items and quantities, and enter a deadline. Copy the public link or use **Share on WhatsApp** to open a prefilled message.
3. Open the link in a private browser window. Submit two quotations using different phone numbers. The server uses the stored quantities and rounds each line to the nearest paise before adding the total.
4. Open the RFQ and click **Refresh quotes**. Adjust the sliders, select any supplier, then generate an order. This closes the request to new quotes. One RFQ can have one purchase order.
5. Open **Purchase orders**. Download the PDF, mark the order **Accepted**, then **Delivered**, and save a supplier rating. This sets the current rating for that buyer and supplier phone. Rating a guest supplier also saves their contact.
6. Open the original RFQ and select **Reorder**. It copies the original item and unit snapshots and quantities, even if the catalog has changed. Choose a new title and deadline. The new link starts with zero quotes.
7. Open **Price history** to compare unit prices over time. Each line represents one supplier. A single quotation appears as a point. The table contains the exact values.

## Explain the score in a viva

`backend/quoteScore.js` compares quotes within one RFQ. For price and delivery days, the normalized value is `(maximum − value) / (maximum − minimum)`. For supplier rating it is `(value − minimum) / (maximum − minimum)`. If everyone has the same value, everyone receives 1 for that factor. An unrated supplier starts at 3/5.

**Score = 100 × sum of (normalized value × slider weight) / sum of weights.** At least one weight must be positive. With default weights of 50, 30 and 20, a quote with normalized values of 1, 0 and 0.5 scores **60/100**. Ties use lower price, fewer days, then earlier submission time.

## Code map and API

Start with `frontend/src/App.jsx` to follow the pages. `frontend/src/api/client.js` calls Express with Axios. `backend/routes/api.js` connects each URL to a controller. The four Mongoose models store buyers, suppliers, items and RFQs. Each RFQ holds item snapshots, submitted quotes and its optional order. Keeping these together lets MongoDB reject simultaneous duplicate submissions and orders with one conditional write.

All routes start with `/api`. Only signup, login and the two public RFQ routes are public. Buyer routes use a JWT in an HTTP-only cookie that expires after eight hours. Logout ends the buyer's active sessions. An order's `:id` is its RFQ ID.

| Method | Route | Action |
| --- | --- | --- |
| POST | `/auth/signup`, `/auth/login`, `/auth/logout` | Create account, start session, end sessions |
| GET | `/auth/me` | Current buyer |
| GET, POST | `/suppliers`, `/items` | List or add records |
| PUT, DELETE | `/suppliers/:id`, `/items/:id` | Edit or remove a record |
| GET, POST | `/rfqs` | List or create requests |
| GET | `/rfqs/:id` | Request and ranked quotes. Optional integer weights `price`, `delivery`, `rating` range from 0 to 100. |
| GET | `/public/:token` | Public request items, deadline and availability |
| POST | `/public/:token/quotes` | Submit supplier details, delivery days and unit prices |
| POST | `/rfqs/:id/order`, `/rfqs/:id/reorder` | Select a quote or create a fresh request |
| GET | `/orders`, `/orders/:id/pdf` | List orders or download a PDF |
| PATCH, PUT | `/orders/:id/status` (PATCH), `/orders/:id/rating` (PUT) | Advance delivery status or rate a delivered supplier |
| GET | `/price-history` | Prices grouped by buyer-owned item ID and unit |

## Test and build

Run `npm test` in `backend` with MongoDB running. The suite starts a real Express listener, creates its own randomly named database, and removes that database after the tests. The test database user needs permission to create and drop that temporary database. Tests cover login, isolation, validation, deadline expiry, concurrent duplicates, score changes, order statuses, PDF output, ratings, reorders, history and rate limits.

Run `npm run build` in `frontend` to generate `dist/`. For a public deployment, serve `dist/` with a fallback to `index.html` for React Router links such as `/q/:token`. Run Express separately. Use HTTPS and same-site frontend and API addresses, set `NODE_ENV=production` for secure cookies, and rebuild the frontend with the public API address. A supplier opening a shared link must be able to reach both addresses.
