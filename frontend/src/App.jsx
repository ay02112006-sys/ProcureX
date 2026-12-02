import React from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Catalog from './pages/Catalog';
import RfqHistory from './pages/RfqHistory';
import CreateRfq from './pages/CreateRfq';
import PublicQuote from './pages/PublicQuote';
import Comparison from './pages/Comparison';
import Orders from './pages/Orders';
import PriceHistory from './pages/PriceHistory';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Auth key="login" />} />
      <Route path="/signup" element={<Auth key="signup" signup />} />
      <Route path="/q/:token" element={<PublicQuote />} />
      <Route path="/app" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="suppliers" element={<Catalog key="suppliers" kind="suppliers" />} />
        <Route path="items" element={<Catalog key="items" kind="items" />} />
        <Route path="rfqs" element={<RfqHistory />} />
        <Route path="rfqs/new" element={<CreateRfq />} />
        <Route path="rfqs/:id" element={<Comparison />} />
        <Route path="orders" element={<Orders />} />
        <Route path="prices" element={<PriceHistory />} />
      </Route>
      <Route
        path="*"
        element={
          <main className="standalone">
            <h1>Page not found</h1>
            <Link to="/">Return home</Link>
          </main>
        }
      />
    </Routes>
  );
}
