import React, { useState, useEffect } from 'react';
import { collection, addDoc, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db, auth } from '../firebase';

const Notes = () => {
  const [notes, setNotes] = useState({});
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    fetchNotes();
  }, [selectedDate]);

  const fetchNotes = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(collection(db, 'notes'), where('userId', '==', user.uid), where('date', '==', selectedDate));
    const querySnapshot = await getDocs(q);
    const noteData = {};
    querySnapshot.forEach((doc) => {
      noteData[doc.id] = doc.data().text;
    });
    setNotes(noteData);
    setNoteText(Object.values(noteData)[0] || '');
  };

  const handleSaveNote = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const noteId = Object.keys(notes)[0];
    if (noteId) {
      // Update existing note
      await updateDoc(doc(db, 'notes', noteId), { text: noteText });
    } else {
      // Add new note
      await addDoc(collection(db, 'notes'), {
        userId: user.uid,
        date: selectedDate,
        text: noteText,
        timestamp: new Date()
      });
    }
    fetchNotes();
  };

  return (
    <div style={{ padding: '20px' }}>
      <h3>Notes</h3>
      <input
        type="date"
        value={selectedDate}
        onChange={(e) => setSelectedDate(e.target.value)}
        style={{ marginBottom: '10px' }}
      />
      <textarea
        value={noteText}
        onChange={(e) => setNoteText(e.target.value)}
        placeholder="Write your note for this date..."
        rows="5"
        style={{ width: '100%', marginBottom: '10px' }}
      />
      <button onClick={handleSaveNote}>Save Note</button>
    </div>
  );
};

export default Notes;
