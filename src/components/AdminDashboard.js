import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, getDocs, onSnapshot } from 'firebase/firestore';

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [allMoodData, setAllMoodData] = useState({});

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Check if user is admin (you can set this in Firestore or hardcode for demo)
        // For demo, assume admin email is 'admin@moodtinficator.com'
        setIsAdmin(currentUser.email === 'admin@moodtinficator.com');
        if (currentUser.email === 'admin@moodtinficator.com') {
          fetchAllUsers();
          fetchAllMoodData();
        }
      }
    });
    return unsubscribe;
  }, []);

  const fetchAllUsers = async () => {
    const usersSnapshot = await getDocs(collection(db, 'users'));
    const usersList = [];
    usersSnapshot.forEach((doc) => {
      usersList.push({ id: doc.id, ...doc.data() });
    });
    setUsers(usersList);
  };

  const fetchAllMoodData = () => {
    const unsubscribe = onSnapshot(collection(db, 'moodLocation'), (querySnapshot) => {
      const data = {};
      querySnapshot.forEach((doc) => {
        const mood = doc.data();
        if (!data[mood.userId]) {
          data[mood.userId] = [];
        }
        data[mood.userId].push(mood);
      });
      setAllMoodData(data);
    });
    return unsubscribe;
  };

  if (!user) return <div>Loading...</div>;
  if (!isAdmin) return <div>Access denied. Admin only.</div>;

  return (
    <div style={{ padding: '20px' }}>
      <h2>Admin Dashboard</h2>
      <h3>All Users and Their Status</h3>
      {users.map((u) => {
        const moodData = allMoodData[u.id] || [];
        return (
          <div key={u.id} style={{ border: '1px solid #ccc', padding: '10px', marginBottom: '10px' }}>
            <h4>{u.name} ({u.email})</h4>
            {moodData.length > 0 ? (
              moodData.map((mood, index) => (
                <p key={index}>
                  Mood: {mood.mood}, Location: {mood.location ? `${mood.location.lat}, ${mood.location.lng}` : 'Unknown'}
                </p>
              ))
            ) : (
              <p>No mood/location data</p>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default AdminDashboard;
