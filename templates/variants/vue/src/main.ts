import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import './app/auth.css';

createApp(App).use(router).mount('#root');
