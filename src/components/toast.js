// src/components/toast.js
const Toast = {
    show(message, type = 'success') {
      const toast = document.createElement('div');
      toast.className = `toast ${type}`;
      toast.textContent = message;
      document.body.appendChild(toast);
  
      setTimeout(() => toast.classList.add('show'), 100);
      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
      }, 3000);
  
      // CSS inline
      const style = document.createElement('style');
      style.textContent = `
        .toast {
          position: fixed;
          bottom: 20px; right: 20px;
          background: #323232;
          color: #fff;
          padding: 10px 16px;
          border-radius: 6px;
          opacity: 0;
          transition: all .3s ease;
          z-index: 99999;
          font-size: 14px;
        }
        .toast.show { opacity: 1; transform: translateY(-10px); }
        .toast.success { background: #4caf50; }
        .toast.error { background: #f44336; }
      `;
      document.head.appendChild(style);
    },
  };
  
  export default Toast;
  