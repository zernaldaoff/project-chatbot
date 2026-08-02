const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');

// Store conversation history according to API specification
const conversation = [];

// Initialize Theme from localStorage
const currentTheme = localStorage.getItem('theme') || 'light';
if (currentTheme === 'dark') {
  document.documentElement.setAttribute('data-theme', 'dark');
  if (themeIcon) themeIcon.textContent = '☀️';
}

// Dark Mode Toggle Listener
if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
      if (themeIcon) themeIcon.textContent = '🌙';
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
      if (themeIcon) themeIcon.textContent = '☀️';
    }
  });
}

chatForm.addEventListener('submit', function (e) {
  e.preventDefault();
  const userMessage = userInput.value.trim();
  if (!userMessage) return;

  userInput.value = '';
  sendMessage(userMessage);
});

/**
 * Sends a user message to the API and processes AI response.
 * @param {string} userMessage 
 */
async function sendMessage(userMessage) {
  // Add user message to UI and history
  appendMessage('user', userMessage);
  conversation.push({ role: 'user', text: userMessage });

  // Disable submit button while processing
  const submitBtn = chatForm.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;

  // Append animated typing loading message
  const loadingMsgElement = appendLoadingMessage();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ conversation })
    });

    if (!response.ok) {
      throw new Error(`Server status: ${response.status}`);
    }

    const data = await response.json();

    if (data && data.result) {
      // Check if AI is asking for user profile metrics
      if (isAskingForUserData(data.result)) {
        renderProfileFormMessage(loadingMsgElement, data.result);
      } else {
        loadingMsgElement.textContent = data.result;
      }
      conversation.push({ role: 'model', text: data.result });
    } else {
      loadingMsgElement.textContent = 'Sorry, no response received.';
      conversation.pop();
    }
  } catch (error) {
    console.error('Chat API Error:', error);
    loadingMsgElement.textContent = 'Failed to get response from server.';
    conversation.pop();
  } finally {
    if (submitBtn) submitBtn.disabled = false;
    userInput.focus();
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}

/**
 * Checks whether the model response is asking for user profile metrics.
 * @param {string} text 
 * @returns {boolean}
 */
function isAskingForUserData(text) {
  const lower = text.toLowerCase();
  return lower.includes('umur') && (lower.includes('berat') || lower.includes('tinggi') || lower.includes('jenis kelamin'));
}

/**
 * Renders an interactive input form inside the bot message bubble.
 * @param {HTMLElement} msgElement 
 * @param {string} text 
 */
function renderProfileFormMessage(msgElement, text) {
  msgElement.innerHTML = '';
  
  const introP = document.createElement('p');
  introP.style.margin = '0 0 10px 0';
  introP.textContent = 'Halo! Silakan isi data diri Anda di bawah ini agar saya dapat memberikan rekomendasi olahraga yang tepat:';
  msgElement.appendChild(introP);

  const form = document.createElement('form');
  form.className = 'user-data-form';
  form.innerHTML = `
    <div class="form-group">
      <label for="input-age">Umur (tahun):</label>
      <input type="number" id="input-age" placeholder="Contoh: 25" min="1" max="120" required />
    </div>
    <div class="form-group">
      <label for="input-weight">Berat Badan (kg):</label>
      <input type="number" id="input-weight" placeholder="Contoh: 70" min="1" max="300" required />
    </div>
    <div class="form-group">
      <label for="input-height">Tinggi Badan (cm):</label>
      <input type="number" id="input-height" placeholder="Contoh: 175" min="1" max="250" required />
    </div>
    <div class="form-group">
      <label for="input-gender">Jenis Kelamin:</label>
      <select id="input-gender" required>
        <option value="">-- Pilih Jenis Kelamin --</option>
        <option value="Laki-laki">Laki-laki</option>
        <option value="Perempuan">Perempuan</option>
      </select>
    </div>
    <button type="submit">Kirim Data Diri</button>
  `;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const age = form.querySelector('#input-age').value;
    const weight = form.querySelector('#input-weight').value;
    const height = form.querySelector('#input-height').value;
    const gender = form.querySelector('#input-gender').value;

    const formattedAnswer = `Umur: ${age} tahun, Berat badan: ${weight} kg, Tinggi badan: ${height} cm, Jenis kelamin: ${gender}`;
    
    // Disable inputs after submitting
    const inputs = form.querySelectorAll('input, select, button');
    inputs.forEach(el => el.disabled = true);
    
    sendMessage(formattedAnswer);
  });

  msgElement.appendChild(form);
}

/**
 * Appends a regular text message element to the chat box.
 * @param {string} role - 'user' or 'model'
 * @param {string} text - Message text
 * @returns {HTMLElement}
 */
function appendMessage(role, text) {
  const msgElement = document.createElement('div');
  msgElement.classList.add('message', role);
  msgElement.textContent = text;
  chatBox.appendChild(msgElement);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msgElement;
}

/**
 * Appends an animated typing dots indicator for bot responses.
 * @returns {HTMLElement}
 */
function appendLoadingMessage() {
  const msgElement = document.createElement('div');
  msgElement.classList.add('message', 'model');
  
  const typingIndicator = document.createElement('div');
  typingIndicator.className = 'typing-indicator';
  typingIndicator.innerHTML = `<span></span><span></span><span></span>`;
  
  msgElement.appendChild(typingIndicator);
  chatBox.appendChild(msgElement);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msgElement;
}
