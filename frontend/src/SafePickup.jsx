import React, { useState, useEffect } from 'react';

export default function SafePickup({ role = 'parent' }) {
  const [pickups, setPickups] = useState([]);
  const [childName, setChildName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [relation, setRelation] = useState('Uncle');
  const [otpInputs, setOtpInputs] = useState({});

  const getHeaders = () => {
    const token = localStorage.getItem('token') || localStorage.getItem('sb_token') || '';
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  };

  const fetchPickups = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/pickup', { headers: getHeaders() });
      const data = await res.json();
      setPickups(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPickups();
  }, []);

  const handleGenerateOtp = async (e) => {
    e.preventDefault();
    const res = await fetch('http://localhost:5000/api/pickup', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ child_name: childName, guardian_name: guardianName, relation })
    });
    const data = await res.json();
    if (data.otp_code) {
      alert(`Safe Pickup OTP Generated: ${data.otp_code}`);
      setChildName('');
      setGuardianName('');
      fetchPickups();
    } else {
      alert(`Error: ${data.error || 'Failed to generate OTP'}`);
    }
  };

  const handleVerify = async (id) => {
    const entered_otp = otpInputs[id] || '';
    const res = await fetch('http://localhost:5000/api/pickup/verify', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ id, entered_otp })
    });
    const data = await res.json();
    alert(data.message || data.error);
    if (data.success) fetchPickups();
  };

  return (
    <div style={{ padding: '20px', background: '#fff', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', marginTop: '20px' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '15px' }}>🔐 Safe Pickup Verification</h2>

      {role === 'parent' && (
        <form onSubmit={handleGenerateOtp} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
          <input type="text" placeholder="Child Name" value={childName} onChange={(e) => setChildName(e.target.value)} required style={{ padding: '8px', border: '1px solid #ccc', borderRadius: '6px' }} />
          <input type="text" placeholder="Pickup Person Name" value={guardianName} onChange={(e) => setGuardianName(e.target.value)} required style={{ padding: '8px', border: '1px solid #ccc', borderRadius: '6px' }} />
          <select value={relation} onChange={(e) => setRelation(e.target.value)} style={{ padding: '8px', border: '1px solid #ccc', borderRadius: '6px' }}>
            <option value="Uncle">Uncle</option>
            <option value="Aunt">Aunt</option>
            <option value="Grandparent">Grandparent</option>
            <option value="Driver">Driver</option>
          </select>
          <button type="submit" style={{ padding: '8px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
            Generate Pickup OTP
          </button>
        </form>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ background: '#f3f4f6' }}>
            <th style={{ padding: '10px', border: '1px solid #e5e7eb' }}>Child</th>
            <th style={{ padding: '10px', border: '1px solid #e5e7eb' }}>Authorized Person</th>
            <th style={{ padding: '10px', border: '1px solid #e5e7eb' }}>Status</th>
            <th style={{ padding: '10px', border: '1px solid #e5e7eb' }}>{role === 'parent' ? 'Secret OTP' : 'Verify OTP'}</th>
          </tr>
        </thead>
        <tbody>
          {pickups.map((item) => (
            <tr key={item.id}>
              <td style={{ padding: '10px', border: '1px solid #e5e7eb', fontWeight: 'bold' }}>{item.child_name}</td>
              <td style={{ padding: '10px', border: '1px solid #e5e7eb' }}>{item.guardian_name} ({item.relation})</td>
              <td style={{ padding: '10px', border: '1px solid #e5e7eb' }}>
                <span style={{ padding: '4px 8px', borderRadius: '4px', background: item.status === 'Verified' ? '#dcfce7' : '#fef9c3', color: item.status === 'Verified' ? '#166534' : '#854d0e', fontWeight: 'bold' }}>
                  {item.status}
                </span>
              </td>
              <td style={{ padding: '10px', border: '1px solid #e5e7eb' }}>
                {role === 'parent' ? (
                  <strong style={{ fontSize: '18px', color: '#2563eb', letterSpacing: '2px' }}>{item.otp_code}</strong>
                ) : item.status === 'Verified' ? (
                  <span style={{ color: 'green', fontWeight: 'bold' }}>✅ Handed Over</span>
                ) : (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <input
                      type="text"
                      placeholder="4-digit OTP"
                      maxLength={4}
                      value={otpInputs[item.id] || ''}
                      onChange={(e) => setOtpInputs({ ...otpInputs, [item.id]: e.target.value })}
                      style={{ width: '90px', padding: '5px', border: '1px solid #ccc', borderRadius: '4px' }}
                    />
                    <button onClick={() => handleVerify(item.id)} style={{ padding: '5px 10px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                      Verify
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
