import React, { useState, useRef, useEffect } from 'react';
import './QueryPage.css'; // You can rename to QueryPage.css if needed

const QueryPage = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [responseConfirmed, setResponseConfirmed] = useState(false);
  const chatBoxRef = useRef(null);
  const ws = useRef(null);

  useEffect(() => {
    ws.current = new WebSocket('ws://localhost:8000/ws/agent?client_type=user');

    ws.current.onopen = () => {
      console.log('✅ WebSocket connected (customer)');
    };

    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'model_response') {
        setMessages((prev) => [
          ...prev,
          { sender: 'agent', text: data.text }
        ]);
        setShowFeedback(true);
      }

      if (data.type === 'agent_message') {
  setMessages((prev) => [...prev, { sender: 'agent', text: data.text }]);
  const utter = new SpeechSynthesisUtterance(data.text);
  speechSynthesis.speak(utter);
}

    };

    ws.current.onerror = (err) => {
      console.error('WebSocket error:', err);
    };

    return () => {
      ws.current?.close();
    };
  }, []);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userText = input.trim();
    setMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setInput('');
    setShowFeedback(false);
    setResponseConfirmed(false);

    try {
      await fetch('http://localhost:8000/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: userText }),
      });
    } catch (error) {
      console.error("❌ Failed to send query:", error);
      setMessages((prev) => [
        ...prev,
        { sender: 'system', text: '⚠️ Failed to connect to backend.' }
      ]);
    }
  };

  const handleSatisfied = () => {
    setShowFeedback(false);
    setResponseConfirmed(true);
    setMessages((prev) => [
      ...prev,
      { sender: 'system', text: '✅ You are satisfied with the response.' }
    ]);
  };

  const handleNotSatisfied = () => {
    setShowFeedback(false);
    setMessages((prev) => [
      ...prev,
      { sender: 'system', text: '❌ You are NOT satisfied. Requesting agent...' }
    ]);

    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        type: 'customer_unsatisfied',
        text: 'Customer is not satisfied with the model response.'
      }));
    }
  };

  useEffect(() => {
    chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
  }, [messages]);

  return (
    <div className="query-response-container">
      <h2>Ask Your Bank Query</h2>

      <div className="chat-box" ref={chatBoxRef}>
        {messages.map((msg, idx) => (
          <div key={idx} className={`chat-message ${msg.sender}`}>
            <strong>
              {msg.sender === 'user'
                ? 'You'
                : msg.sender === 'agent'
                ? 'Agent'
                : 'System'}
              :
            </strong>{' '}
            {msg.text}
          </div>
        ))}
      </div>

      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type your query..."
        />
        <button onClick={handleSend}>Send</button>
      </div>

      {showFeedback && !responseConfirmed && (
        <div className="feedback-buttons">
          <p>Are you satisfied with the response?</p>
          <button onClick={handleSatisfied}>Yes ✅</button>
          <button onClick={handleNotSatisfied}>No ❌</button>
        </div>
      )}
    </div>
  );
};

export default QueryPage;
