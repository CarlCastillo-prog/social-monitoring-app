import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';

const Profile = () => {
  const [nickname, setNickname] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          setNickname(userDoc.data().name || '');
        }
      }
    });
    return unsubscribe;
  }, []);

  const updateNickname = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        name: nickname
      });
      // Aesthetic notification
      const notification = document.createElement('div');
      notification.innerHTML = `
        <div style="
          position: fixed;
          top: 20px;
          right: 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 15px 25px;
          border-radius: 25px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
          backdrop-filter: blur(10px);
          z-index: 1000;
          font-weight: bold;
          animation: slideIn 0.5s ease-out;
        ">
          ✨ Nickname updated successfully! ✨
        </div>
      `;
      document.body.appendChild(notification);
      setTimeout(() => {
        notification.remove();
      }, 3000);
      // Update the display name in Firebase Auth
      await updateProfile(user, {
        displayName: nickname
      });
    } catch (error) {
      console.error('Error updating nickname:', error);
      if (error.code === 'not-found') {
        // Document doesn't exist, create it
        try {
          await setDoc(doc(db, 'users', user.uid), {
            email: user.email,
            name: nickname
          });
          alert('Nickname updated successfully!');
          // Update the display name in Firebase Auth
          await updateProfile(user, {
            displayName: nickname
          });
        } catch (createError) {
          alert(`Error creating user document: ${createError.message}`);
        }
      } else {
        alert(`Error updating nickname: ${error.message}`);
      }
    }
  };

  if (!user) return <div>Loading...</div>;

  return (
    <div style={{ padding: '20px' }}>
      <h2>Profile</h2>
      <div style={{ marginBottom: '20px' }}>
        <label>Nickname:</label>
        <input
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          style={{ marginLeft: '10px', padding: '5px' }}
        />
        <button onClick={updateNickname} style={{ marginLeft: '10px', padding: '5px 10px' }}>
          Update
        </button>
      </div>
      <p>Email: {user.email}</p>
    </div>
  );
};

export default Profile;
