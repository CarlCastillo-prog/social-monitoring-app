import React, { useState, useEffect } from 'react';
import { collection, addDoc, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db, auth } from '../firebase';

const MoodLocation = () => {
  const [mood, setMood] = useState('');
  const [location, setLocation] = useState(null);
  const [currentMood, setCurrentMood] = useState('');
  const [currentLocation, setCurrentLocation] = useState(null);
  const [watchId, setWatchId] = useState(null);

  useEffect(() => {
    fetchCurrentStatus();
    startLocationTracking();

    return () => {
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  const startLocationTracking = () => {
    if (navigator.geolocation) {
      const id = navigator.geolocation.watchPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const newLocation = { lat, lng };

          // Get place name using reverse geocoding
          try {
            const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
            const data = await response.json();
            const placeName = data.city || data.locality || `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
            newLocation.name = placeName;
          } catch (error) {
            console.error('Error getting place name:', error);
            newLocation.name = `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
          }

          setLocation(newLocation);

          // Auto-update status if user has selected a mood
          if (mood) {
            const user = auth.currentUser;
            if (user) {
              const statusData = {
                userId: user.uid,
                mood,
                location: newLocation,
                timestamp: new Date()
              };

              const q = query(collection(db, 'status'), where('userId', '==', user.uid));
              const querySnapshot = await getDocs(q);
              if (!querySnapshot.empty) {
                const docId = querySnapshot.docs[0].id;
                await updateDoc(doc(db, 'status', docId), statusData);
              } else {
                await addDoc(collection(db, 'status'), statusData);
              }
              fetchCurrentStatus();
            }
          }
        },
        (error) => {
          console.error('Error getting location:', error);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0
        }
      );
      setWatchId(id);
    }
  };

  const fetchCurrentStatus = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(collection(db, 'status'), where('userId', '==', user.uid));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      const data = querySnapshot.docs[0].data();
      setCurrentMood(data.mood);
      setCurrentLocation(data.location);
    }
  };

  const handleUpdateStatus = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const statusData = {
      userId: user.uid,
      mood,
      location,
      timestamp: new Date()
    };

    const q = query(collection(db, 'status'), where('userId', '==', user.uid));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      const docId = querySnapshot.docs[0].id;
      await updateDoc(doc(db, 'status', docId), statusData);
    } else {
      await addDoc(collection(db, 'status'), statusData);
    }
    fetchCurrentStatus();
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
        ✨ Status updated successfully! ✨
      </div>
    `;
    document.body.appendChild(notification);
    setTimeout(() => {
      notification.remove();
    }, 3000);
  };

  const getMoodEmoji = (moodValue) => {
    const emojis = {
      happy: '😊',
      sad: '😢',
      excited: '🤩',
      tired: '😴',
      angry: '😠'
    };
    return emojis[moodValue] || '';
  };

  return (
    <div style={{ padding: '20px' }}>
      <h3>Mood & Location</h3>
      <select value={mood} onChange={(e) => setMood(e.target.value)} style={{ marginBottom: '10px' }}>
        <option value="">Select Mood</option>
        <option value="happy">😊 Happy</option>
        <option value="sad">😢 Sad</option>
        <option value="excited">🤩 Excited</option>
        <option value="tired">😴 Tired</option>
        <option value="angry">😠 Angry</option>
      </select>
      <button onClick={handleUpdateStatus} disabled={!mood || !location}>Update Status</button>
      {currentMood && (
        <div style={{ marginTop: '20px' }}>
          <p>Current Mood: {getMoodEmoji(currentMood)} {currentMood}</p>
          {currentLocation && <p>Location: {currentLocation.name || `${currentLocation.lat}, ${currentLocation.lng}`}</p>}
        </div>
      )}
    </div>
  );
};

export default MoodLocation;
