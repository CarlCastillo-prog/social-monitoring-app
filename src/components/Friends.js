import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, query, where, getDocs, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

const Friends = () => {
  const [friends, setFriends] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [searchEmail, setSearchEmail] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchFriends(currentUser.uid);
        fetchFriendRequests(currentUser.uid);
      }
    });
    return unsubscribe;
  }, []);

  const fetchFriends = (userId) => {
    const q = query(collection(db, 'friends'), where('userId', '==', userId));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const friendsList = [];
      querySnapshot.forEach((doc) => {
        friendsList.push({ id: doc.id, ...doc.data() });
      });
      setFriends(friendsList);
    });
    return unsubscribe;
  };

  const fetchFriendRequests = (userId) => {
    const q = query(collection(db, 'friendRequests'), where('toUserId', '==', userId), where('status', '==', 'pending'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const requestsList = [];
      querySnapshot.forEach((doc) => {
        requestsList.push({ id: doc.id, ...doc.data() });
      });
      setFriendRequests(requestsList);
    });
    return unsubscribe;
  };

  const acceptFriendRequest = async (requestId, fromUserId, fromUserName, fromUserEmail) => {
    try {
      // Update request status to accepted
      await updateDoc(doc(db, 'friendRequests', requestId), { status: 'accepted' });

      // Add to friends for both users
      await addDoc(collection(db, 'friends'), {
        userId: user.uid,
        friendId: fromUserId,
        friendName: fromUserName,
        friendEmail: fromUserEmail
      });
      await addDoc(collection(db, 'friends'), {
        userId: fromUserId,
        friendId: user.uid,
        friendName: user.displayName || user.email,
        friendEmail: user.email
      });
      alert('Friend request accepted!');
    } catch (error) {
      console.error('Error accepting friend request:', error);
      alert('Error accepting friend request.');
    }
  };

  const rejectFriendRequest = async (requestId) => {
    try {
      await updateDoc(doc(db, 'friendRequests', requestId), { status: 'rejected' });
      alert('Friend request rejected.');
    } catch (error) {
      console.error('Error rejecting friend request:', error);
      alert('Error rejecting friend request.');
    }
  };

  const sendFriendRequest = async () => {
    if (!searchEmail.trim()) return;

    try {
      // Find user by email
      const usersQuery = query(collection(db, 'users'), where('email', '==', searchEmail));
      const userSnapshot = await getDocs(usersQuery);

      if (!userSnapshot.empty) {
        const friendData = userSnapshot.docs[0].data();
        const friendId = userSnapshot.docs[0].id;

        // Check if already friends or request exists
        const existingFriendQuery = query(collection(db, 'friends'), where('userId', '==', user.uid), where('friendId', '==', friendId));
        const existingFriendSnapshot = await getDocs(existingFriendQuery);

        if (!existingFriendSnapshot.empty) {
          alert('You are already friends with this user.');
          return;
        }

        // Send friend request
        await addDoc(collection(db, 'friendRequests'), {
          fromUserId: user.uid,
          toUserId: friendId,
          fromUserEmail: user.email,
          toUserEmail: friendData.email,
          fromUserName: user.displayName || user.email,
          toUserName: friendData.name || friendData.email,
          status: 'pending',
          timestamp: new Date()
        });
        setSearchEmail('');
        alert('Friend request sent!');
      } else {
        alert('User not found with that email.');
      }
    } catch (error) {
      console.error('Error sending friend request:', error);
      alert('Error sending friend request.');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  if (!user) return <div>Loading...</div>;

  return (
    <div style={{ padding: '20px' }}>
      <h2>Friends</h2>
      <div style={{ marginBottom: '20px' }}>
        <input
          type="email"
          placeholder="Enter friend's email"
          value={searchEmail}
          onChange={(e) => setSearchEmail(e.target.value)}
          style={{ padding: '10px', marginRight: '10px', width: '250px' }}
        />
        <button onClick={sendFriendRequest} style={{ padding: '10px 20px' }}>Send Friend Request</button>
      </div>
      <div>
        <h3>Friend Requests:</h3>
        {friendRequests.length === 0 ? (
          <p>No pending friend requests.</p>
        ) : (
          <ul>
            {friendRequests.map((request) => (
              <li key={request.id} style={{ marginBottom: '10px' }}>
                {request.fromUserName} ({request.fromUserEmail})
                <button onClick={() => acceptFriendRequest(request.id, request.fromUserId, request.fromUserName, request.fromUserEmail)} style={{ marginLeft: '10px', padding: '5px 10px' }}>Accept</button>
                <button onClick={() => rejectFriendRequest(request.id)} style={{ marginLeft: '10px', padding: '5px 10px' }}>Reject</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3>Your Friends:</h3>
        {friends.length === 0 ? (
          <p>No friends added yet.</p>
        ) : (
          <ul>
            {friends.map((friend) => (
              <li key={friend.id} style={{ marginBottom: '10px' }}>
                {friend.friendName} ({friend.friendEmail})
              </li>
            ))}
          </ul>
        )}
      </div>
      <button onClick={handleLogout} style={{ marginTop: '20px', padding: '10px 20px' }}>Logout</button>
    </div>
  );
};

export default Friends;
