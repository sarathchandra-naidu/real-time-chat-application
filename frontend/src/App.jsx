// frontend/src/App.jsx
import { useEffect, useState, useRef } from 'react';
import { useRecoilState } from 'recoil';
import { messagesState, typingState } from './store';

function App() {
  const [username, setUsername] = useState("");
  const [room, setRoom] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [currentMessage, setCurrentMessage] = useState("");

  const [messageList, setMessageList] = useRecoilState(messagesState);
  const [isTyping, setIsTyping] = useRecoilState(typingState);

  // INTERVIEW TALKING POINT: useRef for WebSocket
  // We use useRef so the websocket instance persists across component re-renders
  // without triggering a re-render itself.
  const ws = useRef(null);
  let typingTimeout = useRef(null);

  useEffect(() => {
    // 1. Initialize the native WebSocket connection
    ws.current = new WebSocket("ws://localhost:3001");

    ws.current.onopen = () => {
      console.log("Connected to WebSocket server");
    };

    // 2. Handle incoming messages
    ws.current.onmessage = (event) => {
      // Must manually parse the incoming text string back into a JSON object
      const data = JSON.parse(event.data);

      if (data.type === 'send_message') {
        setMessageList((list) => [...list, data.payload]);
      } else if (data.type === 'typing') {
        setIsTyping(data.payload.isTyping);
      }
    };

    // 3. Cleanup function when component unmounts
    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [setMessageList, setIsTyping]);

  const joinRoom = () => {
    if (username !== "" && room !== "" && ws.current.readyState === WebSocket.OPEN) {
      // Build a standard protocol for our messages
      const payload = {
        type: 'join_room',
        room: room,
      };
      // Must stringify before sending
      ws.current.send(JSON.stringify(payload));
      setShowChat(true);
    }
  };

  const sendMessage = () => {
    if (currentMessage !== "") {
      const messageData = {
        author: username,
        message: currentMessage,
        time: new Date(Date.now()).getHours() + ":" + new Date(Date.now()).getMinutes(),
      };

      const payload = {
        type: 'send_message',
        room: room,
        payload: messageData
      };

      ws.current.send(JSON.stringify(payload));
      
      // Optimistic UI update
      setMessageList((list) => [...list, messageData]);
      setCurrentMessage("");
    }
  };

  const handleTyping = (e) => {
    setCurrentMessage(e.target.value);
    
    // Clear the previous timeout if user is still typing
    if (typingTimeout.current) clearTimeout(typingTimeout.current);

    // Send "is typing: true"
    ws.current.send(JSON.stringify({
      type: 'typing',
      room: room,
      payload: { isTyping: true }
    }));
    
    // Send "is typing: false" after 1 second of inactivity
    typingTimeout.current = setTimeout(() => {
      ws.current.send(JSON.stringify({
        type: 'typing',
        room: room,
        payload: { isTyping: false }
      }));
    }, 1000);
  };

  // ... The return statement (JSX UI) remains exactly the same as the previous version!
  return (
     <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      {!showChat ? (
        <div>
          <h2>Join A Chat</h2>
          <input type="text" placeholder="Your Name..." onChange={(e) => setUsername(e.target.value)} />
          <input type="text" placeholder="Room ID..." onChange={(e) => setRoom(e.target.value)} />
          <button onClick={joinRoom}>Join A Room</button>
        </div>
      ) : (
        <div>
          <div style={{ height: '300px', border: '1px solid black', overflowY: 'scroll', padding: '10px' }}>
            {messageList.map((msg, index) => (
              <div key={index} style={{ textAlign: username === msg.author ? "right" : "left" }}>
                <p><strong>{msg.author}</strong>: {msg.message} <em>({msg.time})</em></p>
              </div>
            ))}
            {isTyping && <p style={{ color: 'gray', fontSize: '12px' }}>Someone is typing...</p>}
          </div>
          <div style={{ marginTop: '10px' }}>
            <input 
              type="text" 
              value={currentMessage} 
              placeholder="Hey..." 
              onChange={handleTyping} 
              onKeyPress={(event) => { event.key === "Enter" && sendMessage(); }}
            />
            <button onClick={sendMessage}>&#9658; Send</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;