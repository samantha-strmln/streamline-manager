(function() {
  'use strict';

  const STYLES = `
    :host { all: initial; font-family: -apple-system, BlinkMacSystemFont, 'Inter', system-ui, sans-serif; }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    
    .streamline-widget {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 2147483647;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 12px;
    }

    .streamline-toggle {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6c5ce7, #8b5cf6);
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(108,92,231,0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      position: relative;
      color: white;
      font-size: 24px;
    }
    .streamline-toggle:hover {
      transform: scale(1.08);
      box-shadow: 0 6px 28px rgba(108,92,231,0.55);
    }
    .streamline-toggle:active { transform: scale(0.95); }
    .streamline-toggle svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .streamline-toggle .chat-icon { display: block; }
    .streamline-toggle .close-icon { display: none; }
    .streamline-toggle.open .chat-icon { display: none; }
    .streamline-toggle.open .close-icon { display: block; }

    /* Pulse ring */
    .streamline-toggle::after {
      content: '';
      position: absolute;
      inset: -4px;
      border-radius: 50%;
      border: 2px solid rgba(108,92,231,0.3);
      animation: streamPulse 2s ease infinite;
    }
    @keyframes streamPulse {
      0% { transform: scale(1); opacity: 1; }
      100% { transform: scale(1.3); opacity: 0; }
    }

    /* Chat box */
    .streamline-chat {
      width: 380px;
      max-width: calc(100vw - 48px);
      height: 580px;
      max-height: calc(100vh - 120px);
      background: #0d0f13;
      border: 1px solid #1a1d24;
      border-radius: 20px;
      display: none;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 20px 60px rgba(0,0,0,0.5), 0 0 40px rgba(108,92,231,0.08);
      animation: streamSlideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .streamline-chat.open { display: flex; }

    @keyframes streamSlideUp {
      from { opacity: 0; transform: translateY(16px) scale(0.97); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* Header */
    .streamline-header {
      padding: 16px 20px;
      background: linear-gradient(135deg, #6c5ce7, #8b5cf6);
      color: white;
      display: flex;
      align-items: center;
      gap: 12px;
      cursor: pointer;
      user-select: none;
    }
    .streamline-avatar {
      width: 36px; height: 36px;
      border-radius: 50%;
      background: rgba(255,255,255,0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 16px;
    }
    .streamline-header-info { flex: 1; }
    .streamline-header-name { font-weight: 600; font-size: 0.95rem; }
    .streamline-header-status { font-size: 0.75rem; opacity: 0.8; display: flex; align-items: center; gap: 4px; }
    .streamline-header-status::before {
      content: '';
      width: 6px; height: 6px;
      border-radius: 50%;
      background: #00c853;
      display: inline-block;
      animation: streamOnline 1.5s ease infinite;
    }
    @keyframes streamOnline {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.4; }
    }

    /* Messages area */
    .streamline-messages {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      scroll-behavior: smooth;
    }
    .streamline-messages::-webkit-scrollbar { width: 4px; }
    .streamline-messages::-webkit-scrollbar-track { background: transparent; }
    .streamline-messages::-webkit-scrollbar-thumb { background: #1a1d24; border-radius: 4px; }

    .streamline-msg {
      max-width: 85%;
      padding: 10px 14px;
      border-radius: 12px;
      font-size: 0.9rem;
      line-height: 1.55;
      animation: streamMsgIn 0.3s ease;
    }
    @keyframes streamMsgIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .streamline-msg.bot {
      background: rgba(108,92,231,0.12);
      align-self: flex-start;
      border-bottom-left-radius: 4px;
      color: #e8eaed;
    }
    .streamline-msg.user {
      background: rgba(255,255,255,0.06);
      align-self: flex-end;
      border-bottom-right-radius: 4px;
      color: #e8eaed;
    }
    .streamline-msg.time {
      text-align: center;
      font-size: 0.7rem;
      color: #7e8594;
      align-self: center;
      background: none;
      padding: 4px 8px;
      max-width: 100%;
    }

    /* Typing indicator */
    .streamline-typing {
      display: none;
      align-self: flex-start;
      padding: 12px 16px;
      background: rgba(108,92,231,0.12);
      border-radius: 12px;
      border-bottom-left-radius: 4px;
      gap: 4px;
    }
    .streamline-typing.active { display: flex; }
    .streamline-typing span {
      width: 6px; height: 6px;
      border-radius: 50%;
      background: #7e8594;
      animation: streamTyping 1.4s ease infinite;
    }
    .streamline-typing span:nth-child(2) { animation-delay: 0.2s; }
    .streamline-typing span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes streamTyping {
      0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
      30% { opacity: 1; transform: translateY(-4px); }
    }

    /* Input area */
    .streamline-input {
      padding: 12px 16px;
      border-top: 1px solid #1a1d24;
      display: flex;
      gap: 8px;
      align-items: flex-end;
      background: #0d0f13;
    }
    .streamline-input textarea {
      flex: 1;
      background: rgba(255,255,255,0.04);
      border: 1px solid #1a1d24;
      border-radius: 10px;
      padding: 10px 14px;
      color: #e8eaed;
      font-size: 0.9rem;
      font-family: inherit;
      resize: none;
      outline: none;
      min-height: 40px;
      max-height: 120px;
      line-height: 1.5;
      transition: border-color 0.2s;
    }
    .streamline-input textarea:focus {
      border-color: #6c5ce7;
    }
    .streamline-input textarea::placeholder { color: #7e8594; }
    .streamline-send {
      width: 40px; height: 40px;
      border-radius: 10px;
      background: linear-gradient(135deg, #6c5ce7, #8b5cf6);
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      transition: all 0.2s;
      flex-shrink: 0;
    }
    .streamline-send:hover { transform: scale(1.05); }
    .streamline-send:active { transform: scale(0.95); }
    .streamline-send svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }

    /* Responsive */
    @media (max-width: 480px) {
      .streamline-widget { bottom: 16px; right: 16px; }
      .streamline-chat { width: calc(100vw - 32px); height: calc(100vh - 100px); border-radius: 16px; }
    }
  `;

  class StreamlineAgent extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this.messages = [];
      this.isOpen = false;
      this.config = {};
    }

    static get observedAttributes() {
      return ['token', 'theme', 'name', 'server'];
    }

    connectedCallback() {
      this.config.token = this.getAttribute('token') || '';
      this.config.theme = this.getAttribute('theme') || 'dark';
      this.config.name = this.getAttribute('name') || 'Agent';
      this.config.server = this.getAttribute('server') || 'https://api.streamline.ai';
      this.render();
      this.attachEvents();
    }

    render() {
      const shadow = this.shadowRoot;
      shadow.innerHTML = `
        <style>${STYLES}</style>
        <div class="streamline-widget">
          <div class="streamline-chat" id="chat">
            <div class="streamline-header" id="header">
              <div class="streamline-avatar">S</div>
              <div class="streamline-header-info">
                <div class="streamline-header-name">${this.config.name}</div>
                <div class="streamline-header-status">Online</div>
              </div>
            </div>
            <div class="streamline-messages" id="messages">
              <div class="streamline-msg bot">
                Hey! I'm ${this.config.name}. How can I help you today? 👋
              </div>
            </div>
            <div class="streamline-typing" id="typing">
              <span></span><span></span><span></span>
            </div>
            <div class="streamline-input">
              <textarea id="input" placeholder="Type a message..." rows="1"></textarea>
              <button class="streamline-send" id="send">
                <svg viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              </button>
            </div>
          </div>
          <button class="streamline-toggle" id="toggle">
            <svg class="chat-icon" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <svg class="close-icon" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      `;
    }

    attachEvents() {
      const shadow = this.shadowRoot;
      const toggle = shadow.getElementById('toggle');
      const chat = shadow.getElementById('chat');
      const send = shadow.getElementById('send');
      const input = shadow.getElementById('input');
      const messages = shadow.getElementById('messages');
      const typing = shadow.getElementById('typing');

      toggle.addEventListener('click', () => {
        this.isOpen = !this.isOpen;
        chat.classList.toggle('open', this.isOpen);
        toggle.classList.toggle('open', this.isOpen);
        if (this.isOpen) {
          setTimeout(() => input.focus(), 350);
        }
      });

      const sendMessage = () => {
        const text = input.value.trim();
        if (!text) return;

        // Add user message
        const userMsg = document.createElement('div');
        userMsg.className = 'streamline-msg user';
        userMsg.textContent = text;
        messages.appendChild(userMsg);
        input.value = '';
        input.style.height = 'auto';
        messages.scrollTop = messages.scrollHeight;

        // Show typing
        typing.classList.add('active');
        messages.scrollTop = messages.scrollHeight;

        // Simulate response
        setTimeout(() => {
          typing.classList.remove('active');
          const botMsg = document.createElement('div');
          botMsg.className = 'streamline-msg bot';
          botMsg.textContent = `Got it! Let me look into that for you. I've sent your message to the team.`;
          messages.appendChild(botMsg);
          messages.scrollTop = messages.scrollHeight;
        }, 1500);
      };

      send.addEventListener('click', sendMessage);

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendMessage();
        }
      });

      // Auto-resize textarea
      input.addEventListener('input', () => {
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 120) + 'px';
      });
    }

    // Public API
    sendMessage(text) {
      const shadow = this.shadowRoot;
      const msg = document.createElement('div');
      msg.className = 'streamline-msg user';
      msg.textContent = text;
      shadow.getElementById('messages').appendChild(msg);
    }

    addBotMessage(text) {
      const shadow = this.shadowRoot;
      const msg = document.createElement('div');
      msg.className = 'streamline-msg bot';
      msg.textContent = text;
      shadow.getElementById('messages').appendChild(msg);
    }

    open() {
      const shadow = this.shadowRoot;
      shadow.getElementById('chat').classList.add('open');
    }

    close() {
      const shadow = this.shadowRoot;
      shadow.getElementById('chat').classList.remove('open');
    }
  }

  customElements.define('streamline-agent', StreamlineAgent);

  // Auto-mount from script tag config
  const scripts = document.getElementsByTagName('script');
  for (const s of scripts) {
    const token = s.getAttribute('data-token');
    if (token) {
      const el = document.createElement('streamline-agent');
      el.setAttribute('token', token);
      el.setAttribute('name', s.getAttribute('data-name') || 'Streamline Agent');
      el.setAttribute('server', s.getAttribute('data-server') || 'https://api.streamline.ai');
      el.setAttribute('theme', s.getAttribute('data-theme') || 'dark');
      document.body.appendChild(el);
      break;
    }
  }
})();
