import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import Notes from './components/Notes';
import MoodLocation from './components/MoodLocation';
import Friends from './components/Friends';
import Profile from './components/Profile';
import AdminDashboard from './components/AdminDashboard';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <Router>
      <div className="App">
        {user ? (
          <div>
            <nav style={{ padding: '10px', backgroundColor: '#f0f0f0' }}>
              <a href="/" style={{ marginRight: '20px', textDecoration: 'none' }}>Home</a>
              <a href="/friends" style={{ marginRight: '20px', textDecoration: 'none' }}>Friends</a>
              <a href="/mood" style={{ marginRight: '20px', textDecoration: 'none' }}>Mood</a>
              <a href="/profile" style={{ marginRight: '20px', textDecoration: 'none' }}>Profile</a>
              {user.email === 'admin@moodtinficator.com' && (
                <a href="/admin" style={{ marginRight: '20px', textDecoration: 'none' }}>Admin</a>
              )}
              <button onClick={() => auth.signOut()}>Logout</button>
            </nav>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/friends" element={<Friends />} />
              <Route path="/notes" element={<Notes />} />
              <Route path="/mood" element={<MoodLocation />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </div>
        ) : (
          <Auth onAuthSuccess={() => setUser(auth.currentUser)} />
        )}
      </div>
    </Router>
  );
}

export default App;
