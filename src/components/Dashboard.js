import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../firebase';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [friends, setFriends] = useState([]);
  const [friendsData, setFriendsData] = useState([]);

  const getMoodEmoji = (mood) => {
    const emojis = {
      happy: '😊',
      sad: '😢',
      excited: '🤩',
      tired: '😴',
      angry: '😠'
    };
    return emojis[mood] || '😐';
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchFriends(currentUser.uid);
      }
    });
    return unsubscribe;
  }, []);

  const fetchFriends = async (userId) => {
    const q = query(collection(db, 'friends'), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    const friendsList = [];
    querySnapshot.forEach((doc) => {
      friendsList.push({ id: doc.id, ...doc.data() });
    });
    setFriends(friendsList);
    // Initialize friendsData with all friends, mood and location as null
    const initialData = friendsList.map(friend => ({
      friendId: friend.friendId,
      name: friend.friendName,
      email: friend.friendEmail,
      mood: null,
      location: null
    }));
    setFriendsData(initialData);
    fetchFriendsData(friendsList);
  };

  const fetchFriendsData = (friendsList) => {
    const unsubscribeFunctions = [];

    friendsList.forEach((friend) => {
      const q = query(collection(db, 'status'), where('userId', '==', friend.friendId));
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        if (!querySnapshot.empty) {
          // Find the document with the latest timestamp
          let latestDoc = null;
          let latestTimestamp = 0;
          querySnapshot.forEach((doc) => {
            const data = doc.data();
            const timestamp = data.timestamp ? data.timestamp.toMillis ? data.timestamp.toMillis() : new Date(data.timestamp).getTime() : 0;
            if (timestamp > latestTimestamp) {
              latestTimestamp = timestamp;
              latestDoc = doc;
            }
          });
          if (latestDoc) {
            const moodData = latestDoc.data();
            setFriendsData(prevData => {
              const existingIndex = prevData.findIndex(item => item.friendId === friend.friendId);
              if (existingIndex >= 0) {
                const newData = [...prevData];
                newData[existingIndex] = {
                  ...newData[existingIndex],
                  mood: moodData.mood,
                  location: moodData.location,
                  timestamp: moodData.timestamp
                };
                return newData;
              } else {
                return [...prevData, {
                  friendId: friend.friendId,
                  name: friend.friendName,
                  email: friend.friendEmail,
                  mood: moodData.mood,
                  location: moodData.location,
                  timestamp: moodData.timestamp
                }];
              }
            });
          }
        }
      });
      unsubscribeFunctions.push(unsubscribe);
    });

    return () => {
      unsubscribeFunctions.forEach((unsub) => unsub());
    };
  };

  if (!user) return <div>Loading...</div>;

  return (
    <div style={{ padding: '20px' }}>
      <h2>Dashboard</h2>
      <p>Welcome, {user.displayName || user.email}!</p>
      <p>You have {friends.length} friend(s).</p>
      <h3>Friends' Status:</h3>
      {friendsData.length === 0 ? (
        <p>No friends' data available.</p>
      ) : (
        <ul>
          {friendsData.map((data, index) => (
            <li key={index} style={{ marginBottom: '10px' }}>
              <strong>{data.name}</strong> ({data.email}): Mood - {data.mood ? `${getMoodEmoji(data.mood)} ${data.mood}` : 'Not set'}, Location - {data.location ? (data.location.name || `${data.location.lat}, ${data.location.lng}`) : 'Not set'}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Dashboard;
