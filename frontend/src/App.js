import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import LandingPage from './components/LandingPage';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import PrivateRoute from './components/PrivateRoute';
import Profile from './components/Profile';
import Navbar from './components/Navbar';
import ExerciseDetection from './components/ExerciseDetection';
import Challenges from './components/Challenges';
import NotFound from './components/NotFound';
import ScrollToTop from './components/ScrollToTop';

// Signed-in visitors skip the marketing page and the auth forms, landing on
// the page they were sent away from (if any) or the dashboard.
function PublicOnly({ children }) {
  const { currentUser } = useAuth();
  const location = useLocation();
  const from = location.state?.from;
  const target = from ? `${from.pathname}${from.search || ''}` : '/home';
  return currentUser ? <Navigate to={target} replace state={from?.state} /> : children;
}

const guard = (el) => <PrivateRoute>{el}</PrivateRoute>;

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Router>
            <ScrollToTop />
            <div className="min-h-screen bg-bg text-ink">
              <Navbar />
              <Routes>
                <Route path="/" element={<PublicOnly><LandingPage /></PublicOnly>} />
                <Route path="/login" element={<PublicOnly><Auth /></PublicOnly>} />
                <Route path="/signup" element={<PublicOnly><Auth /></PublicOnly>} />
                <Route path="/home" element={guard(<Dashboard />)} />
                <Route path="/exercise" element={guard(<ExerciseDetection />)} />
                <Route path="/challenges" element={guard(<Challenges />)} />
                <Route path="/profile" element={guard(<Profile />)} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </div>
          </Router>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
