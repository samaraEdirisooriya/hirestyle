// App.js — Root router (no Three.js imports needed anymore)
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import LandingPage    from './pages/LandingPage';
import DesignerPage   from './pages/DesignerPage';
import AdminPage      from './pages/AdminPage';
import './index.css';

function App() {
  return (
    <AppProvider>
      <Router>
        <div className="app-wrapper">
          <Routes>
            <Route path="/"         element={<LandingPage />}  />
            <Route path="/designer" element={<DesignerPage />} />
            <Route path="/admin"    element={<AdminPage />}    />
          </Routes>
        </div>
      </Router>
    </AppProvider>
  );
}

export default App;
