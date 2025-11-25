import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/api';
import type { UserDto, CompleteRegistrationDto } from '../types/index';
import { Department, DepartmentNames, Year } from '../types/index';
import '../styles/register-page.css';

interface RegisterProps {
  onRegister: (user: UserDto) => void;
  onBackToLogin: () => void;
}

export default function Register({ onRegister }: RegisterProps) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<CompleteRegistrationDto>({
    userName: '',
    email: '',
    password: '',
    collegeId: '',
    department: Department.CSE,
    year: Year.First,
    profileImagePath: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.userName || !formData.email || !formData.password || !formData.collegeId) {
      setToast({message: 'Please fill in all required fields', type: 'error'});
      setTimeout(() => setToast(null), 5000);
      return;
    }

    if (!formData.email.endsWith('@college.edu')) {
      setToast({message: 'Please use a valid college email address (@college.edu)', type: 'error'});
      setTimeout(() => setToast(null), 5000);
      return;
    }

    if (formData.password.length < 6) {
      setToast({message: 'Password must be at least 6 characters long', type: 'error'});
      setTimeout(() => setToast(null), 5000);
      return;
    }

    // Validate college ID format based on department and year
    if (!isValidCollegeId(formData.collegeId, formData.department, formData.year)) {
      const deptCode = getDepartmentCode(formData.department);
      const yearDigit = getYearDigit(formData.year);
      setToast({message: `College ID must follow format: ${deptCode}${yearDigit}XXX (e.g., ${deptCode}${yearDigit}001)`, type: 'error'});
      setTimeout(() => setToast(null), 5000);
      return;
    }

    try {
      setLoading(true);
      await authService.register(formData);
      
      setToast({message: 'Account created successfully! Redirecting to login...', type: 'success'});
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err: any) {
      setToast({message: err.response?.data?.Message || err.response?.data?.message || 'Registration failed. Please try again.', type: 'error'});
      setTimeout(() => setToast(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  const getDepartmentCode = (department: Department): string => {
    switch (department) {
      case Department.CSE: return 'CSE';
      case Department.ECE: return 'ECE';
      case Department.EEE: return 'EEE';
      case Department.MECH: return 'MECH';
      case Department.CIVIL: return 'CIVIL';
      case Department.IT: return 'IT';
      default: return 'CSE';
    }
  };

  const getYearDigit = (year: Year): string => {
    switch (year) {
      case Year.First: return '1';
      case Year.Second: return '2';
      case Year.Third: return '3';
      case Year.Fourth: return '4';
      default: return '1';
    }
  };

  const isValidCollegeId = (collegeId: string, department: Department, year: Year): boolean => {
    if (!collegeId || collegeId.length !== 7) return false;
    
    const deptCode = getDepartmentCode(department);
    const yearDigit = getYearDigit(year);
    const expectedPrefix = deptCode + yearDigit;
    
    if (!collegeId.startsWith(expectedPrefix)) return false;
    
    const rollNumber = collegeId.substring(expectedPrefix.length);
    return rollNumber.length === 3 && /^\d{3}$/.test(rollNumber);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'department' || name === 'year' ? Number(value) : value
    }));
  };

  return (
    <div className="register-page-container">
      {/* Toast Notification */}
      {toast && (
        <div className={`register-toast ${toast.type === 'success' ? 'register-toast-success' : 'register-toast-error'}`}>
          <span>{toast.type === 'success' ? '✅' : '❌'}</span>
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} className="register-toast-close">
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="register-header">
        <div className="register-header-content">
          <div className="register-logo">
            <div className="register-logo-icon">CVP</div>
            <div className="register-logo-text">
              <h1>Excellence University</h1>
              <p>Student Registration Portal</p>
            </div>
          </div>
          <div className="register-header-info">
            <p>Phone: (555) 123-4567</p>
            <p>Email: admissions@excellence.edu</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="register-main-content">
        <div className="register-layout">
          {/* Information Panel */}
          <div className="register-info-panel">
            <h2>Registration Information</h2>
            
            <div className="register-info-card">
              <h3>📝 Registration Process</h3>
              <ul className="register-info-list">
                <li>Fill in all required personal information</li>
                <li>Use your official college email address</li>
                <li>Create a secure password (min 6 characters)</li>
                <li>Provide valid College ID and department</li>
              </ul>
            </div>

            <div className="register-info-card">
              <h3>🎓 Academic Requirements</h3>
              <ul className="register-info-list">
                <li>Must be a currently enrolled student</li>
                <li>Valid college ID required for verification</li>
                <li>Department and year information needed</li>
                <li>Only 4th year students can run for office</li>
              </ul>
            </div>

            <div className="register-info-card">
              <h3>🔒 Account Security</h3>
              <ul className="register-info-list">
                <li>Use a strong, unique password</li>
                <li>Keep your login credentials secure</li>
                <li>Account will be verified by administration</li>
                <li>Contact support for any issues</li>
              </ul>
            </div>
          </div>

          {/* Registration Panel */}
          <div className="register-form-panel">
            <div className="register-form-card">
              <div className="register-form-header">
                <h3>Create Account</h3>
              </div>
              
              <div className="register-form-body">
                {error && (
                  <div className="register-alert register-alert-error">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="register-form-group-grid">
                    <div>
                      <label className="register-form-label">Full Name</label>
                      <input
                        className="register-form-input"
                        name="userName"
                        type="text"
                        value={formData.userName}
                        onChange={handleChange}
                        placeholder="Enter your full name"
                        required
                      />
                    </div>
                    <div>
                      <label className="register-form-label">College ID</label>
                      <input
                        className="register-form-input"
                        name="collegeId"
                        type="text"
                        value={formData.collegeId}
                        onChange={handleChange}
                        placeholder={`${getDepartmentCode(formData.department)}${getYearDigit(formData.year)}001`}
                        required
                      />
                    </div>
                  </div>

                  <div className="register-form-group">
                    <label className="register-form-label">College Email</label>
                    <input
                      className="register-form-input"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="yourname@college.edu"
                      required
                    />
                  </div>

                  <div className="register-form-group">
                    <label className="register-form-label">Password</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        className="register-form-input"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Create a strong password"
                        required
                        style={{ paddingRight: '45px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#6b7280',
                          fontSize: '14px'
                        }}
                      >
                        {showPassword ? '👁️' : '👁️🗨️'}
                      </button>
                    </div>
                  </div>

                  <div className="register-form-group-grid">
                    <div>
                      <label className="register-form-label">Department</label>
                      <select
                        className="register-form-select"
                        name="department"
                        value={formData.department}
                        onChange={(e) => setFormData(prev => ({ ...prev, department: Number(e.target.value) as Department }))}
                        required
                      >
                        {Object.entries(DepartmentNames).map(([key, name]) => (
                          <option key={key} value={key}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="register-form-label">Academic Year</label>
                      <select
                        className="register-form-select"
                        name="year"
                        value={formData.year}
                        onChange={(e) => setFormData(prev => ({ ...prev, year: Number(e.target.value) as Year }))}
                        required
                      >
                        <option value={Year.First}>1st Year</option>
                        <option value={Year.Second}>2nd Year</option>
                        <option value={Year.Third}>3rd Year</option>
                        <option value={Year.Fourth}>4th Year</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="register-btn register-btn-primary register-w-full"
                    disabled={loading}
                  >
                    {loading ? 'Creating Account...' : 'Create Account'}
                  </button>
                </form>

                <div className="register-text-center" style={{marginTop: '15px'}}>
                  <Link to="/login" style={{ color: '#667eea', textDecoration: 'none', fontSize: '13px' }}>
                    Already have an account? Sign in here
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}