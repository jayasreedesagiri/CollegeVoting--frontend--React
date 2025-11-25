import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../services/api';
import type { UserDto, LoginDto } from '../types/index';
import '../styles/single-page-login.css';

interface SinglePageLoginProps {
  onLogin: (user: UserDto) => void;
}

export default function SinglePageLogin({ onLogin }: SinglePageLoginProps) {
  const [formData, setFormData] = useState<LoginDto>({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!formData.email || !formData.password) {
      setError('Please fill in all fields');
      return;
    }

    try {
      setLoading(true);
      const response = await authService.login(formData);
      
      localStorage.setItem('user', JSON.stringify(response.user));
      localStorage.setItem('token', response.token);
      
      setToast({message: 'Login successful! Welcome back.', type: 'success'});
      setTimeout(() => {
        onLogin(response.user);
      }, 1500);
    } catch (err: any) {
      setToast({message: err.response?.data?.message || err.response?.data || 'Login failed', type: 'error'});
      setTimeout(() => setToast(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="professional-login-container">
      {/* Toast Notification */}
      {toast && (
        <div className="toast-notification">
          <div className={`toast-content ${toast.type}`}>
            <span className="toast-icon">{toast.type === 'success' ? '✓' : '⚠'}</span>
            <span className="toast-message">{toast.message}</span>
            <button className="toast-close" onClick={() => setToast(null)}>×</button>
          </div>
        </div>
      )}

      {/* Navigation Bar */}
      <nav className="top-nav">
        <div className="nav-container">
          <div className="nav-brand">
            <div className="brand-logo">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <rect width="32" height="32" rx="8" fill="#2563eb"/>
                <path d="M8 12h16v2H8v-2zm0 4h16v2H8v-2zm0 4h12v2H8v-2z" fill="white"/>
                <circle cx="20" cy="20" r="3" fill="white" fillOpacity="0.3"/>
              </svg>
            </div>
            <div className="brand-text">
              <h1>Excellence University</h1>
              <span>Student Voting Portal</span>
            </div>
          </div>
          <div className="nav-contact">
            <span>📞 (555) 123-4567</span>
            <span>✉️ voting@college.edu</span>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="hero-section">
        <div className="hero-content">
          <div className="hero-text">
            <h2>Secure Digital Voting Platform</h2>
            <p>Empowering student democracy through secure, transparent, and accessible online voting</p>
            <div className="hero-features">
              <div className="feature-item">
                <span className="feature-icon">🔒</span>
                <span>Secure & Encrypted</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">📊</span>
                <span>Real-time Results</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">✅</span>
                <span>Verified Voting</span>
              </div>
            </div>
          </div>
          
          {/* Login Card */}
          <div className="login-card-modern">
            <div className="card-header">
              <h3>Login</h3>
              <p>Access your voting dashboard</p>
            </div>
            
            <div className="card-body">
              {error && (
                <div className="error-alert">
                  <span className="error-icon">⚠</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="login-form">
                <div className="input-group">
                  <label>College Email Address</label>
                  <div className="input-wrapper">
                    <span className="input-icon">📧</span>
                    <input
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="student@excellence.edu"
                      required
                    />
                  </div>
                </div>

                <div className="input-group">
                  <label>Password</label>
                  <div className="input-wrapper">
                    <span className="input-icon">🔑</span>
                    <input
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? '👁️' : '👁️🗨️'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="login-button"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="loading-spinner"></span>
                      Signing In...
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <span className="button-arrow">→</span>
                    </>
                  )}
                </button>
              </form>

              <div className="card-footer">
                <p>New to the portal?</p>
                <Link to="/register" className="register-link">
                  Create Student Account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Information Section */}
      <div className="info-section">
        <div className="info-container">
          <div className="info-grid">
            <div className="info-card">
              <div className="info-icon">🗳️</div>
              <h4>How to Vote</h4>
              <ul>
                <li>Sign in with your college credentials</li>
                <li>Browse active elections and candidates</li>
                <li>Cast your secure ballot</li>
                <li>View confirmation of your vote</li>
              </ul>
            </div>
            
            <div className="info-card">
              <div className="info-icon">📋</div>
              <h4>Voting Requirements</h4>
              <ul>
                <li>Currently enrolled student status</li>
                <li>Valid college email verification</li>
                <li>One vote per election per student</li>
                <li>Voting during election periods only</li>
              </ul>
            </div>
            
            <div className="info-card">
              <div className="info-icon">🏛️</div>
              <h4>Candidate Information</h4>
              <ul>
                <li>4th year students eligible to run</li>
                <li>Registration during nomination period</li>
                <li>Administrative approval required</li>
                <li>Campaign guidelines compliance</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="page-footer">
        <div className="footer-content">
          <p>&copy; 2024 Excellence University. All rights reserved.</p>
          <div className="footer-links">
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
            <a href="#">Help & Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}