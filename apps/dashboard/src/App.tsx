import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout.js';
import { Dashboard } from './pages/Dashboard.js';
import { JobDetail } from './pages/JobDetail.js';
import { Anomalies } from './pages/Anomalies.js';
import { Settings } from './pages/Settings.js';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/anomalies" element={<Anomalies />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Layout>
  );
}
