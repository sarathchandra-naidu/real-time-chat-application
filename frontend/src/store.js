// frontend/src/store.js
import { atom } from 'recoil';

export const messagesState = atom({
  key: 'messagesState', 
  default: [], 
});

export const typingState = atom({
  key: 'typingState',
  default: false, 
})