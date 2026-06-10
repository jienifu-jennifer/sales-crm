/**
 * App 主控制器 - 路由、导航、全局UI
 */

const app = {
  currentPage: 'customers',

  init() {
    // 底部导航点击
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.dataset.page;
        this.navigate(page);
      });
    });

    // 初始化页面
    this.navigate('customers');
    this.updateTodoBadge();

    // 每天检查一次待办提醒（简单轮询）
    setInterval(() => this.updateTodoBadge(), 60000);
  },

  navigate(page) {
    this.currentPage = page;

    // 更新导航样式
    document.querySelectorAll('.nav-btn').forEach(btn => {
      const isActive = btn.dataset.page === page;
      btn.classList.toggle('active', isActive);
      btn.classList.toggle('text-primary', isActive);
      btn.classList.toggle('text-gray-400', !isActive);
    });

    // 更新标题和头部按钮
    const titles = { customers: '客户', daily: '日报', todos: '待办', dashboard: '数据看板' };
    document.getElementById('page-title').textContent = titles[page] || '';

    const headerAction = document.getElementById('header-action');
    if (page === 'customers') {
      headerAction.classList.remove('hidden');
      headerAction.textContent = '+ 客户';
      headerAction.onclick = () => Customers.showEditForm();
    } else {
      headerAction.classList.add('hidden');
    }

    // 渲染对应页面
    const main = document.getElementById('main-content');
    main.innerHTML = '<div class="flex justify-center py-20"><div class="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div></div>';

    // 小延迟让加载动画可见（实际不需要异步加载）
    setTimeout(() => {
      switch (page) {
        case 'customers': Customers.render(); break;
        case 'daily': Daily.render(); break;
        case 'todos': Todos.render(); break;
        case 'dashboard': Dashboard.render(); break;
      }
    }, 50);

    // 滚动到顶部
    main.scrollTop = 0;
  },

  // === 模态框 ===
  showModal(html) {
    document.getElementById('modal-content').innerHTML = html;
    document.getElementById('modal-overlay').classList.remove('hidden');
    document.getElementById('modal-content').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  },

  closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('modal-content').classList.add('hidden');
    document.body.style.overflow = '';
  },

  // === Toast ===
  showToast(message, duration = 2000) {
    // 移除已有的
    const existing = document.querySelector('.app-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'app-toast fixed top-16 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-sm px-4 py-2 rounded-full shadow-lg z-50 animate-bounce-in';
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      top: 64px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(31, 41, 55, 0.95);
      color: white;
      padding: 10px 20px;
      border-radius: 999px;
      font-size: 14px;
      z-index: 9999;
      animation: toastIn 0.3s ease-out;
      white-space: nowrap;
    `;

    // 添加动画样式
    if (!document.getElementById('toast-style')) {
      const style = document.createElement('style');
      style.id = 'toast-style';
      style.textContent = `
        @keyframes toastIn {
          from { opacity: 0; transform: translateX(-50%) translateY(-10px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  // === 待办Badge ===
  updateTodoBadge() {
    const overdue = Storage.getOverdueTodos().length;
    const today = Storage.getTodayTodos().length;
    const total = overdue + today;
    const badge = document.getElementById('todo-badge');
    if (total > 0) {
      badge.classList.remove('hidden');
      badge.textContent = total > 99 ? '99+' : total;
    } else {
      badge.classList.add('hidden');
    }
  }
};

// === 启动 ===
document.addEventListener('DOMContentLoaded', () => {
  app.init();
});
