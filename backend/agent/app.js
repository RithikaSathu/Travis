// Shared JavaScript for agent login and chat pages

// Voice recognition setup
/*const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;

if (recognition) {
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'en-US';
} else {
  console.warn('Speech Recognition API not supported in this browser.');
}

// WebSocket connection for agent
let ws = null;
function connectWebSocket() {
  ws = new WebSocket('ws://localhost:8000/ws/agent?client_type=agent');

  ws.onopen = () => {
    console.log('WebSocket connected for agent');
  };

  ws.onmessage = (event) => {
    try {
      const message = JSON.parse(event.data);
      if (message.type === 'user_message') {
        appendMessage(message.text, 'customer');
        // Optionally, use speech synthesis to read user message aloud
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(message.text);
          window.speechSynthesis.speak(utterance);
        }
      } else if (message.type === 'chat_history') {
        // Load chat history
        message.messages.forEach(msg => {
          appendMessage(msg.text, msg.sender === 'user' ? 'customer' : 'agent');
        });
      }
    } catch (error) {
      console.error('Error parsing WebSocket message', error);
    }
  };

  ws.onclose = () => {
    console.log('WebSocket disconnected for agent');
    // Optionally try to reconnect after delay
    setTimeout(connectWebSocket, 5000);
  };
}

connectWebSocket();

// Login page logic
if (document.getElementById('start-login')) {
  const startLoginBtn = document.getElementById('start-login');
  const loginStatus = document.getElementById('login-status');

  startLoginBtn.addEventListener('click', () => {
    if (!recognition) {
      loginStatus.textContent = 'Speech recognition not supported in this browser.';
      return;
    }
    loginStatus.textContent = 'Listening... Please say your username.';
    recognition.start();

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim();
      loginStatus.textContent = `You said: "${transcript}". Logging in...`;
      // Simulate login success after short delay
      setTimeout(() => {
        // Save username in sessionStorage for chat page
        sessionStorage.setItem('agentUsername', transcript);
        window.location.href = 'chat.html';
      }, 1500);
    };

    recognition.onerror = (event) => {
      loginStatus.textContent = `Error occurred: ${event.error}`;
    };

    recognition.onend = () => {
      if (!loginStatus.textContent.startsWith('You said')) {
        loginStatus.textContent = 'Click "Start Voice Login" to try again.';
      }
    };
  });
}

// Chat page logic
if (document.getElementById('chat-window')) {
  const chatWindow = document.getElementById('chat-window');
  const startCustomerVoiceBtn = document.getElementById('start-customer-voice');
  const startAgentVoiceBtn = document.getElementById('start-agent-voice');

  // Helper to append message bubble
  function appendMessage(text, sender) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('chat-message', sender);
    msgDiv.textContent = text;
    chatWindow.appendChild(msgDiv);
    chatWindow.scrollTop = chatWindow.scrollHeight;
  }

  // Voice recognition instance for chat (separate to avoid conflicts)
  const chatRecognition = SpeechRecognition ? new SpeechRecognition() : null;
  if (chatRecognition) {
    chatRecognition.continuous = false;
    chatRecognition.interimResults = false;
    chatRecognition.lang = 'en-US';
  }

  // Customer voice input
  startCustomerVoiceBtn.addEventListener('click', () => {
    if (!chatRecognition) {
      appendMessage('Speech recognition not supported in this browser.', 'agent');
      return;
    }
    appendMessage('Listening for customer voice input...', 'agent');
    chatRecognition.start();

    chatRecognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim();
      appendMessage(transcript, 'customer');
      // Send customer voice input to backend as user_message
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'user_message', text: transcript }));
      }
    };

    chatRecognition.onerror = (event) => {
      appendMessage(`Error: ${event.error}`, 'agent');
    };
  });

  // Agent voice input
  startAgentVoiceBtn.addEventListener('click', () => {
    if (!chatRecognition) {
      appendMessage('Speech recognition not supported in this browser.', 'agent');
      return;
    }
    appendMessage('Listening for your voice input...', 'agent');
    chatRecognition.start();

    chatRecognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim();
      appendMessage(transcript, 'agent');
      // Send agent voice input to backend as agent_message
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'agent_message', text: transcript }));
      }
    };

    chatRecognition.onerror = (event) => {
      appendMessage(`Error: ${event.error}`, 'agent');
    };
  });
}
*/

const socket = new WebSocket('ws://localhost:8000/ws/agent?client_type=agent');

let lastModelResponse = '';
let lastSpokenText = '';

socket.onopen = () => {
  console.log("✅ Agent WebSocket connected.");
};

socket.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log("📦 WebSocket received:", data);

  if (data.type === 'query') {
    document.getElementById('customer-query').textContent = data.query;
    document.getElementById('model-response').textContent = data.model_response;

    speakText("Customer asked: " + data.query);
    setTimeout(() => {
      speakText("Model suggests: " + data.model_response);
    }, 1500);

    lastModelResponse = data.model_response;

  } else if (data.type === 'customer_unsatisfied') {
    document.getElementById('alert-box').style.display = 'block';
    document.getElementById('alert-box').textContent =
      "⚠ Customer is NOT satisfied. Press V to speak a reply.";
    speakText("Customer is not satisfied. Press V to speak a reply.");
  }
};

// ✅ Click on Send button = Send model response
document.getElementById('send-btn').addEventListener('click', () => {
  sendModelResponse();
});

// ✅ Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  // ALT + TAB = Send model response
  if (e.code === 'Tab' && e.altKey) {
    e.preventDefault();
    sendModelResponse();
  }

  // SPACEBAR = Send model response
  if (e.code === 'Space') {
    e.preventDefault();
    sendModelResponse();
  }

  // V = Agent speaks a custom voice message
  if (e.key === 'v' || e.key === 'V') {
    const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.start();
    speakText("🎤 Listening...");

    recognition.onresult = function (event) {
      const transcript = event.results[0][0].transcript.trim();
      lastSpokenText = transcript;

      document.getElementById('agent-reply').textContent = transcript;

      socket.send(JSON.stringify({
        type: 'agent_message',
        text: transcript
      }));

      speakText("✅ Your message has been sent to the customer.");
    };

    recognition.onerror = function (err) {
      console.error("Speech recognition error:", err.error);
      speakText("⚠ Voice input failed. Please try again.");
    };

    recognition.onend = function () {
      console.log("🎤 Voice input ended.");
    };
  }
});

// ✅ Function to send model response
function sendModelResponse() {
  if (lastModelResponse) {
    socket.send(JSON.stringify({
      type: 'agent_approve',
      text: lastModelResponse
    }));
    speakText("Model response sent to customer.");
  } else {
    alert("❗ No model response available to send.");
  }
}

// ✅ Text-to-speech helper
function speakText(text) {
  const utter = new SpeechSynthesisUtterance(text);
  speechSynthesis.speak(utter);
}