import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand">MediSlot Clinic</div>
        <div className="navbar-links">
          {!token ? (
            <Link to="/" className={pathname === '/' ? 'nav-link active' : 'nav-link'}>
              Sign In
            </Link>
          ) : (
            <>
              <Link
                to="/book"
                className={pathname === '/book' ? 'nav-link active' : 'nav-link'}
              >
                Book Visit
              </Link>
              <Link
                to="/my-appointments"
                className={pathname === '/my-appointments' ? 'nav-link active' : 'nav-link'}
              >
                My Appointments
              </Link>
              {role === 'doctor' && (
                <Link
                  to="/doctor"
                  className={pathname === '/doctor' ? 'nav-link active' : 'nav-link'}
                >
                  Doctor Panel
                </Link>
              )}
              <span className="nav-user">
                {user?.name} ({role})
              </span>
              <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                Sign Out
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
