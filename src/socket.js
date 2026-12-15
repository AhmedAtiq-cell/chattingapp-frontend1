import { io } from "socket.io-client";
import { SERVER_URL } from "./api";

// One shared connection. The chat page sets socket.auth (the login token)
// and then calls socket.connect().
export const socket = io(SERVER_URL, { autoConnect: false });
