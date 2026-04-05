import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './AccountDetails.css';

const AccountDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [name, setName] = useState(location.state?.name || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    // Validation or backend call can go here
    navigate('/query');
  };

  return (
    <div className="account-details-container">
      <div className="account-details-page">
        <h2>
          <img
            src="https://img.icons8.com/color/48/000000/bank-card-back-side.png"
            alt="card"
            className="icon"
          />
          Account Details
        </h2>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Enter your account number"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">Continue</button>
        </form>
      </div>
    </div>
  );
};

export default AccountDetails;