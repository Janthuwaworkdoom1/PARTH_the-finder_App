import { SERVER_URL } from "@/src/config/api";
import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { getAuthToken } from "../services/authService";

const SOCKET_URL = SERVER_URL;

export interface LiveVehicleData {
  speed?: number;
  fuel?: number;
  ignition?: boolean;
  latitude?: number;
  longitude?: number;
  status?: string;
}

export function useVehicleSocket(vehicleId?: string) {
  const socketRef = useRef<Socket | null>(null);
  const [snapshot, setSnapshot] = useState<{ vehicleId: string; data: LiveVehicleData } | null>(null);
  const [connectedVehicle, setConnectedVehicle] = useState<string | null>(null);

  useEffect(() => {
    if (!vehicleId) return;

    let isMounted = true;

    const connectSocket = async () => {
      
      const token = await getAuthToken();
        //const token = await AsyncStorage.getItem("auth_token");
      if (!token) {
        console.warn("No auth token found for socket");
        return;
      }

      if (!isMounted) return;
      socketRef.current = io(SOCKET_URL, {
        transports: ["websocket"],
        auth: {
          token,
        },
      });

      socketRef.current.on("connect", () => {
        if (!isMounted) return;
        setConnectedVehicle(vehicleId);
        console.log("🔌 Socket connected");
        socketRef.current?.emit("join_vehicle", vehicleId);
      });

      socketRef.current.on("vehicle_update", (data) => {
        if (!isMounted || String(data.vehicle_id) !== String(vehicleId)) return;
        setSnapshot({ vehicleId, data });
      });

      socketRef.current.on("disconnect", () => {
        if (!isMounted) return;
        setConnectedVehicle(null);
        console.log("🔴 Socket disconnected");
      });

      socketRef.current.on("connect_error", (err) => {
        console.error("Socket error:", err.message);
      });
    };

    connectSocket();

    return () => {
      isMounted = false;
      socketRef.current?.emit("leave_vehicle", vehicleId);
      socketRef.current?.disconnect();
    };
  }, [vehicleId]);

  return {
    liveData: snapshot && snapshot.vehicleId === vehicleId ? snapshot.data : null,
    connected: connectedVehicle !== null && connectedVehicle === vehicleId,
  };
}
