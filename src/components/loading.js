// src/components/loading.js
const Loading = {
    show() {
      if (document.getElementById('loading-overlay')) return;
      const overlay = document.createElement('div');
      overlay.id = 'loading-overlay';
      overlay.innerHTML = `
        <div class="loader"></div>
        <style>
          #loading-overlay {
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(255,255,255,0.8);
            display: flex; justify-content: center; align-items: center;
            z-index: 9999;
          }
          .loader {
            width: 40px; height: 40px;
            border: 4px solid #2196f3;
            border-bottom-color: transparent;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        </style>
      `;
      document.body.appendChild(overlay);
    },
    hide() {
      const overlay = document.getElementById('loading-overlay');
      if (overlay) overlay.remove();
    },
  };
  
  export default Loading;
  