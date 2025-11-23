// src/lib/socket.js
import { io } from "socket.io-client";

// ⚠️ Backend signaling server ka URL yahan do:
const URL = import.meta.env.VITE_SIGNALING_URL || "http://localhost:5000";

// Single shared connection
let socket;
export function getSocket() {
  if (!socket) {
    socket = io(URL, {
      transports: ["websocket"],
      autoConnect: true,
      withCredentials: true,
    });
  }
  return socket;
}
