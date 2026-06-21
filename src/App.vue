<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { auth, db, googleProvider } from './firebase';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, query, where, onSnapshot, doc, deleteDoc } from 'firebase/firestore';

const user = ref(null);
const loading = ref(true);
const todos = ref([]);
const newTodoText = ref('');
const isSubmitting = ref(false);

let unsubscribeTodos = null;

// Theo dõi auth state
onMounted(() => {
  onAuthStateChanged(auth, (currentUser) => {
    user.value = currentUser;
    loading.value = false;
    
    if (currentUser) {
      loadTodosRealtime(currentUser.uid);
    } else {
      todos.value = [];
      if (unsubscribeTodos) {
        unsubscribeTodos();
        unsubscribeTodos = null;
      }
    }
  });
});

onUnmounted(() => {
  if (unsubscribeTodos) unsubscribeTodos();
});

// Đăng nhập Google
const loginWithGoogle = async () => {
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (err) {
    alert("Đăng nhập thất bại: " + err.message);
  }
};

// Đăng xuất
const logout = async () => {
  try {
    await signOut(auth);
  } catch (err) {
    console.error("Lỗi đăng xuất:", err);
  }
};

// Lắng nghe dữ liệu realtime
const loadTodosRealtime = (userId) => {
  if (unsubscribeTodos) unsubscribeTodos();
  
  const q = query(collection(db, "todos"), where("userId", "==", userId));
  
  unsubscribeTodos = onSnapshot(q, (snapshot) => {
    const list = [];
    snapshot.forEach((todoDoc) => {
      list.push({
        id: todoDoc.id,
        ...todoDoc.data()
      });
    });
    // Sắp xếp theo thời gian nếu có
    todos.value = list.sort((a, b) => {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA; // Mới nhất lên đầu
    });
  }, (error) => {
    console.error("Lỗi lắng nghe dữ liệu:", error);
  });
};

// Thêm quest mới
const addTodo = async () => {
  const text = newTodoText.value.trim();
  if (!text || !user.value) return;

  isSubmitting.value = true;
  try {
    await addDoc(collection(db, "todos"), {
      userId: user.value.uid,
      task: text,
      createdAt: new Date()
    });
    newTodoText.value = '';
  } catch (error) {
    console.error("Lỗi thêm dữ liệu: ", error);
  } finally {
    isSubmitting.value = false;
  }
};

// Xóa quest
const deleteTodo = async (id) => {
  try {
    await deleteDoc(doc(db, "todos", id));
  } catch (error) {
    console.error("Lỗi xóa dữ liệu: ", error);
  }
};
</script>

<template>
  <div class="app-container">
    <div class="card glassmorphism">
      <header>
        <div class="logo-area">
          <span class="logo-icon">🎮</span>
          <h1>LifeGame</h1>
        </div>
        <p class="subtitle">Biến mỗi nhiệm vụ hàng ngày thành một quest!</p>
      </header>

      <!-- Loading State -->
      <div v-if="loading" class="loading-state">
        <div class="spinner"></div>
        <p>Đang tải dữ liệu...</p>
      </div>

      <!-- Auth State -->
      <div v-else>
        <!-- Chưa đăng nhập -->
        <div v-if="!user" class="login-view">
          <div class="welcome-box">
            <p>Chào mừng chiến binh! Đăng nhập để bắt đầu hành trình của bạn.</p>
          </div>
          <button @click="loginWithGoogle" class="btn btn-google">
            <svg class="google-icon" viewBox="0 0 24 24" width="20" height="20">
              <path fill="#currentColor" d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.866-3.577-7.866-8s3.536-8 7.866-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C17.955 2.192 15.34 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c5.897 0 9.82-4.148 9.82-10 0-.672-.072-1.185-.16-1.695H12.24z"/>
            </svg>
            Đăng nhập bằng Google
          </button>
        </div>

        <!-- Đã đăng nhập -->
        <div v-else class="app-content">
          <div class="user-panel">
            <div class="user-info">
              <img :src="user.photoURL" alt="Avatar" class="avatar" v-if="user.photoURL" />
              <span class="username">Chiến binh: <strong>{{ user.displayName }}</strong></span>
            </div>
            <button @click="logout" class="btn-logout" title="Đăng xuất">
              🚪 Đăng xuất
            </button>
          </div>

          <!-- Nhập quest mới -->
          <form @submit.prevent="addTodo" class="todo-input-group">
            <input 
              v-model="newTodoText"
              type="text" 
              placeholder="Nhận Quest mới (Ví dụ: Chạy bộ 2km, Học Vue 3...)"
              required
              :disabled="isSubmitting"
            />
            <button type="submit" class="btn btn-add" :disabled="isSubmitting">
              {{ isSubmitting ? '...' : 'Nhận' }}
            </button>
          </form>

          <!-- Danh sách quest -->
          <div class="quest-section">
            <h3 class="section-title">🛡️ Bảng Nhiệm Vụ Hoạt Động ({{ todos.length }})</h3>
            
            <transition-group name="list" tag="ul" class="todo-list" v-if="todos.length > 0">
              <li v-for="todo in todos" :key="todo.id" class="todo-item">
                <span class="todo-text">{{ todo.task }}</span>
                <button @click="deleteTodo(todo.id)" class="btn btn-delete" title="Hoàn thành Quest">
                  ✓ Hoàn thành
                </button>
              </li>
            </transition-group>
            
            <div v-else class="empty-state">
              <p>🎉 Chúc mừng! Bạn không còn quest nào đang chờ.</p>
              <p class="hint">Hãy tạo thêm quest mới để tích lũy kinh nghiệm!</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap');

:root {
  --font-primary: 'Outfit', sans-serif;
  --bg-gradient: radial-gradient(circle at top, #1e1e2f 0%, #11111b 100%);
  --card-bg: rgba(30, 30, 46, 0.65);
  --border-color: rgba(255, 255, 255, 0.08);
  --text-main: #cdd6f4;
  --text-muted: #a6adc8;
  --accent-color: #cba6f7;
  --accent-glow: rgba(203, 166, 247, 0.3);
  --success-color: #a6e3a1;
  --danger-color: #f38ba8;
}

body {
  margin: 0;
  font-family: var(--font-primary);
  background: #11111b;
  color: var(--text-main);
  min-height: 100vh;
}

.app-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-gradient);
  padding: 20px;
  box-sizing: border-box;
}

.glassmorphism {
  background: var(--card-bg);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--border-color);
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.5);
}

.card {
  width: 100%;
  max-width: 540px;
  border-radius: 24px;
  padding: 35px 30px;
  box-sizing: border-box;
}

header {
  text-align: center;
  margin-bottom: 30px;
}

.logo-area {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.logo-icon {
  font-size: 32px;
}

h1 {
  font-size: 36px;
  font-weight: 700;
  margin: 0;
  background: linear-gradient(135deg, #cba6f7 0%, #89b4fa 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.subtitle {
  color: var(--text-muted);
  font-size: 15px;
  margin: 8px 0 0 0;
  font-weight: 300;
}

/* Loading State */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 0;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid rgba(255, 255, 255, 0.1);
  border-left-color: var(--accent-color);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 15px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Auth View */
.login-view {
  text-align: center;
  padding: 20px 0;
}

.welcome-box {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 14px;
  padding: 20px;
  margin-bottom: 30px;
  color: var(--text-muted);
  font-weight: 300;
  line-height: 1.5;
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px 24px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  transition: all 0.25s ease;
  font-family: var(--font-primary);
}

.btn-google {
  background: #ffffff;
  color: #11111b;
  width: 100%;
  box-shadow: 0 4px 15px rgba(255, 255, 255, 0.1);
}

.btn-google:hover {
  background: #f1f1f1;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 255, 255, 0.15);
}

.btn-google:active {
  transform: translateY(0);
}

.google-icon {
  fill: #11111b;
}

/* User Panel */
.user-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  padding: 10px 16px;
  border-radius: 16px;
  margin-bottom: 25px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid var(--accent-color);
}

.username {
  font-size: 14px;
  color: var(--text-muted);
}

.username strong {
  color: var(--text-main);
}

.btn-logout {
  background: transparent;
  border: none;
  color: var(--danger-color);
  font-size: 13px;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 8px;
  transition: background 0.2s;
  font-family: var(--font-primary);
}

.btn-logout:hover {
  background: rgba(243, 139, 168, 0.1);
}

/* Input group */
.todo-input-group {
  display: flex;
  gap: 12px;
  margin-bottom: 30px;
}

.todo-input-group input {
  flex: 1;
  padding: 15px 20px;
  border-radius: 14px;
  border: 1px solid var(--border-color);
  background: rgba(17, 17, 27, 0.5);
  color: var(--text-main);
  font-size: 15px;
  font-family: var(--font-primary);
  transition: all 0.25s ease;
}

.todo-input-group input:focus {
  outline: none;
  border-color: var(--accent-color);
  box-shadow: 0 0 10px var(--accent-glow);
  background: rgba(17, 17, 27, 0.7);
}

.btn-add {
  background: linear-gradient(135deg, #cba6f7 0%, #89b4fa 100%);
  color: #11111b;
  min-width: 80px;
}

.btn-add:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px var(--accent-glow);
}

.btn-add:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Quest List */
.quest-section {
  display: flex;
  flex-direction: column;
}

.section-title {
  font-size: 15px;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: var(--text-muted);
  margin: 0 0 15px 0;
  font-weight: 500;
}

.todo-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.todo-item {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.04);
  padding: 14px 18px;
  border-radius: 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border-left: 4px solid var(--accent-color);
}

.todo-item:hover {
  background: rgba(255, 255, 255, 0.04);
  transform: translateX(4px);
  border-left-color: #89b4fa;
}

.todo-text {
  font-size: 15px;
  line-height: 1.5;
  color: var(--text-main);
  word-break: break-word;
}

.btn-delete {
  background: rgba(166, 227, 161, 0.1);
  color: var(--success-color);
  padding: 8px 16px;
  font-size: 13px;
  border-radius: 8px;
  border: 1px solid rgba(166, 227, 161, 0.2);
}

.btn-delete:hover {
  background: var(--success-color);
  color: #11111b;
  box-shadow: 0 4px 12px rgba(166, 227, 161, 0.2);
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 40px 20px;
  background: rgba(255, 255, 255, 0.01);
  border: 1px dashed rgba(255, 255, 255, 0.08);
  border-radius: 18px;
}

.empty-state p {
  margin: 0;
  font-size: 15px;
  color: var(--text-muted);
}

.empty-state .hint {
  font-size: 13px;
  margin-top: 8px;
  opacity: 0.7;
}

/* Animations */
.list-enter-active,
.list-leave-active {
  transition: all 0.4s ease;
}

.list-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.list-leave-to {
  opacity: 0;
  transform: scale(0.9) translateY(-10px);
}
</style>
