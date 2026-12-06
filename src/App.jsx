
import React, { useState, useEffect } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "firebase/auth";

import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  onSnapshot,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  writeBatch
} from "firebase/firestore";

import { auth, db } from "./firebase";

export default function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);

  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [replies, setReplies] = useState([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [replyText, setReplyText] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    return onAuthStateChanged(auth, setUser);
  }, []);

  // Load all topics
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "topics"),
      orderBy("createdAt", "desc")
    );

    return onSnapshot(
      q,
      (snapshot) => {
        setTopics(snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data()
        })));
      },
      (error) => setMessage(error.message)
    );
  }, [user]);

  // Load replies for selected topic
  useEffect(() => {
    if (!selectedTopic) {
      setReplies([]);
      return;
    }

    const q = query(
      collection(db, "topics", selectedTopic.id, "replies"),
      orderBy("createdAt", "asc")
    );

    return onSnapshot(
      q,
      (snapshot) => {
        setReplies(snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data()
        })));
      },
      (error) => setMessage(error.message)
    );
  }, [selectedTopic]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      if (isSignup) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error) {
      setMessage(error.message);
    }
  };

  const createTopic = async (e) => {
    e.preventDefault();

    if (!title.trim() || !description.trim()) return;

    try {
      await addDoc(collection(db, "topics"), {
        title: title.trim(),
        description: description.trim(),
        ownerId: user.uid,
        author: user.email,
        createdAt: serverTimestamp()
      });

      setTitle("");
      setDescription("");
      setMessage("Topic created successfully!");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const editTopic = async (topic) => {
    const newTitle = window.prompt("Enter new topic title:", topic.title);
    if (newTitle === null || !newTitle.trim()) return;

    const newDescription = window.prompt(
      "Enter new description:",
      topic.description
    );

    if (newDescription === null || !newDescription.trim()) return;

    try {
      await updateDoc(doc(db, "topics", topic.id), {
        title: newTitle.trim(),
        description: newDescription.trim()
      });

      setMessage("Topic updated successfully!");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const removeTopic = async (topic) => {
    if (!window.confirm("Are you sure you want to delete this topic?")) return;

    try {
      const repliesRef = collection(
        db, "topics", topic.id, "replies"
      );

      const snapshot = await getDocs(repliesRef);
      const batch = writeBatch(db);

      snapshot.docs.forEach((reply) => {
        batch.delete(reply.ref);
      });

      await batch.commit();
      await deleteDoc(doc(db, "topics", topic.id));

      if (selectedTopic?.id === topic.id) {
        setSelectedTopic(null);
      }

      setMessage("Topic deleted successfully!");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const addReply = async (e) => {
    e.preventDefault();

    if (!replyText.trim() || !selectedTopic) return;

    try {
      await addDoc(
        collection(db, "topics", selectedTopic.id, "replies"),
        {
          text: replyText.trim(),
          ownerId: user.uid,
          author: user.email,
          createdAt: serverTimestamp()
        }
      );

      setReplyText("");
      setMessage("Reply added successfully!");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const editReply = async (reply) => {
    const newText = window.prompt("Edit your reply:", reply.text);

    if (newText === null || !newText.trim()) return;

    try {
      await updateDoc(
        doc(db, "topics", selectedTopic.id, "replies", reply.id),
        { text: newText.trim() }
      );

      setMessage("Reply updated successfully!");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const removeReply = async (reply) => {
    if (!window.confirm("Delete this reply?")) return;

    try {
      await deleteDoc(
        doc(db, "topics", selectedTopic.id, "replies", reply.id)
      );

      setMessage("Reply deleted successfully!");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#f1f5f9",
      fontFamily: "Arial, sans-serif",
      padding: "25px"
    },
    container: {
      maxWidth: "900px",
      margin: "auto"
    },
    card: {
      background: "white",
      padding: "22px",
      borderRadius: "12px",
      marginBottom: "18px",
      boxShadow: "0 3px 12px #0000000d"
    },
    input: {
      width: "100%",
      padding: "12px",
      marginBottom: "12px",
      border: "1px solid #cbd5e1",
      borderRadius: "7px",
      fontSize: "15px"
    },
    button: {
      padding: "11px 18px",
      background: "#2563eb",
      color: "white",
      border: "none",
      borderRadius: "7px",
      cursor: "pointer",
      marginRight: "8px",
      marginTop: "8px"
    }
  };

  if (!user) {
    return (
      <div style={{
        ...styles.page,
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }}>
        <div style={{ ...styles.card, width: "100%", maxWidth: "400px" }}>
          <h1 style={{ color: "#2563eb", textAlign: "center" }}>
            Mini Discussion Forum
          </h1>

          <h2>{isSignup ? "Create Account" : "Login"}</h2>

          <form onSubmit={handleAuth}>
            <input
              style={styles.input}
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <input
              style={styles.input}
              type="password"
              placeholder="Password (minimum 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />

            <button style={styles.button}>
              {isSignup ? "Sign Up" : "Login"}
            </button>
          </form>

          <p>
            {isSignup ? "Already registered?" : "New user?"}
            <button
              style={{ ...styles.button, background: "#475569" }}
              onClick={() => setIsSignup(!isSignup)}
            >
              {isSignup ? "Login" : "Sign Up"}
            </button>
          </p>

          {message && <p>{message}</p>}
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        <header style={{
          ...styles.card,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap"
        }}>
          <div>
            <h1 style={{ color: "#2563eb", margin: 0 }}>
              Mini Discussion Forum
            </h1>
            <p>Welcome, {user.email}</p>
          </div>

          <button
            style={{ ...styles.button, background: "#dc2626" }}
            onClick={() => signOut(auth)}
          >
            Logout
          </button>
        </header>

        {message && (
          <div style={styles.card}>
            {message}
            <button
              onClick={() => setMessage("")}
              style={{ ...styles.button, background: "#64748b" }}
            >
              Close
            </button>
          </div>
        )}

        <div style={styles.card}>
          <h2>Create New Topic</h2>

          <form onSubmit={createTopic}>
            <input
              style={styles.input}
              placeholder="Topic title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <textarea
              style={{ ...styles.input, minHeight: "100px" }}
              placeholder="Write your topic description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />

            <button style={styles.button}>
              Create Topic
            </button>
          </form>
        </div>

        <h2>Discussion Topics ({topics.length})</h2>

        {topics.length === 0 && (
          <div style={styles.card}>
            No topics yet. Create your first discussion!
          </div>
        )}

        {topics.map((topic) => (
          <div key={topic.id} style={styles.card}>
            <h3>{topic.title}</h3>
            <p>{topic.description}</p>

            <small>Posted by: {topic.author}</small>

            <div>
              <button
                style={styles.button}
                onClick={() => setSelectedTopic(topic)}
              >
                View Replies
              </button>

              {topic.ownerId === user.uid && (
                <>
                  <button
                    style={{ ...styles.button, background: "#d97706" }}
                    onClick={() => editTopic(topic)}
                  >
                    Edit
                  </button>

                  <button
                    style={{ ...styles.button, background: "#dc2626" }}
                    onClick={() => removeTopic(topic)}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>
        ))}

        {selectedTopic && (
          <div style={styles.card}>
            <h2>Replies: {selectedTopic.title}</h2>

            <button
              style={{ ...styles.button, background: "#64748b" }}
              onClick={() => setSelectedTopic(null)}
            >
              Close Discussion
            </button>

            {replies.length === 0 && <p>No replies yet.</p>}

            {replies.map((reply) => (
              <div
                key={reply.id}
                style={{
                  background: "#f8fafc",
                  padding: "15px",
                  borderRadius: "8px",
                  marginTop: "12px"
                }}
              >
                <p>{reply.text}</p>
                <small>{reply.author}</small>

                {reply.ownerId === user.uid && (
                  <div>
                    <button
                      style={{ ...styles.button, background: "#d97706" }}
                      onClick={() => editReply(reply)}
                    >
                      Edit Reply
                    </button>

                    <button
                      style={{ ...styles.button, background: "#dc2626" }}
                      onClick={() => removeReply(reply)}
                    >
                      Delete Reply
                    </button>
                  </div>
                )}
              </div>
            ))}

            <form onSubmit={addReply} style={{ marginTop: "20px" }}>
              <textarea
                style={{ ...styles.input, minHeight: "80px" }}
                placeholder="Write your reply..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                required
              />

              <button style={styles.button}>
                Post Reply
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}
