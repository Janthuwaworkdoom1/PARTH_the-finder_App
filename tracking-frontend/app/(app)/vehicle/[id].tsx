import { Text } from "@/src/theme/ThemedControls";
import { useAppTheme, useThemedStyles, type ThemeColors } from "@/src/theme/ThemeProvider";
import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import MapView, { Marker, Region } from "react-native-maps";
import { getVehicleById } from "@/src/services/vehicleService";
import { useVehicleSocket } from "@/src/hooks/useVehicleSocket";

/* ================= TYPES ================= */

interface VehicleData {
  id: string;
  plate: string;
  model: string;
  status: string;
  ignition: boolean;
  fuel: number;
  speed: number;
  liveCoords: {
    latitude: number;
    longitude: number;
  };
}

interface StatusCardProps {
  iconName: keyof typeof Ionicons.glyphMap;
  title: string;
  value: string;
  color: string;
}

/* ================= HELPERS ================= */

const createEmptyVehicle = (id: string): VehicleData => ({
  id,
  plate: "",
  model: "",
  status: "Offline",
  ignition: false,
  fuel: 0,
  speed: 0,
  liveCoords: {
    latitude: 6.9271,     // Colombo default
    longitude: 79.8612,
  },
});

/* ================= SCREEN ================= */

export default function VehicleDetailScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, isDark } = useAppTheme();

  const { id } = useLocalSearchParams<{ id: string }>();
  const { liveData, connected } = useVehicleSocket(id);

  const [storedVehicle, setVehicle] = useState<VehicleData | null>(null);
  const vehicle = storedVehicle && {
    ...storedVehicle,
    speed: liveData?.speed ?? storedVehicle.speed,
    fuel: liveData?.fuel ?? storedVehicle.fuel,
    ignition: liveData?.ignition ?? storedVehicle.ignition,
    status: liveData ? (connected ? "Online" : "Offline") : storedVehicle.status,
    liveCoords: {
      latitude: liveData?.latitude ?? storedVehicle.liveCoords.latitude,
      longitude: liveData?.longitude ?? storedVehicle.liveCoords.longitude,
    },
  };
  const [loading, setLoading] = useState(true);

  /* -------- LOAD STATIC VEHICLE DATA -------- */
  useEffect(() => {
    if (!id) return;

    const loadVehicle = async () => {
      try {
        setLoading(true);
        setVehicle(createEmptyVehicle(id));


        const data =await getVehicleById(id);


        console.log(data.license_plate);

        setVehicle({
      id: String(data.vehicle_id),
      plate: data.license_plate,
      model: data.make_model,
      status: data.online ? "Online" : "Offline",
      ignition: Boolean(data.ignition_status),
      fuel: data.fuel,
      speed: data.speed,
      liveCoords: {
        latitude: data.lat,
        longitude: data.lng,
      },
    });

        setLoading(false);
      } catch (err) {
        console.error("Failed to load vehicle", err);
        setLoading(false);
      }
    };

    loadVehicle();
  }, [id]);

/* ================= UI ================= */

  if (loading || !vehicle) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loading}>Loading vehicle...</Text>
      </View>
    );
  }

  const mapRegion: Region = {
    latitude: vehicle.liveCoords.latitude,
    longitude: vehicle.liveCoords.longitude,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  return (
    <ScrollView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.plate}>
          {vehicle.plate || "Vehicle"}
        </Text>
        <Text style={styles.model}>
          {vehicle.model || "Unknown Model"}
        </Text>
      </View>

      {/* STATUS */}
      <View style={styles.statusRow}>
        <StatusCard
          iconName={vehicle.ignition ? "flash" : "flash-off"}
          title="Ignition"
          value={vehicle.ignition ? "ON" : "OFF"}
          color={vehicle.ignition ? "#4CAF50" : "#FF5722"}
        />

        <StatusCard
          iconName="speedometer"
          title="Speed"
          value={`${vehicle.speed} km/h`}
          color={colors.primary}
        />

        <StatusCard
          iconName="water"
          title="Fuel"
          value={`${vehicle.fuel}%`}
          color={vehicle.fuel < 20 ? "#FFC107" : "#00BCD4"}
        />
      </View>

      {/* MAP */}
      <View style={styles.mapWrapper}>
        <Text style={styles.mapHeader}>Live Location</Text>
        <MapView userInterfaceStyle={isDark ? "dark" : "light"} style={styles.map} region={mapRegion}>
          <Marker coordinate={vehicle.liveCoords}>
            <Ionicons name="car" size={32} color={colors.primary} />
          </Marker>
        </MapView>
      </View>
    </ScrollView>
  );
}

/* ================= COMPONENTS ================= */

const StatusCard: React.FC<StatusCardProps> = ({ iconName, title, value, color }) => {
  const styles = useThemedStyles(createStyles);
  return (
  <View style={styles.card}>
    <Ionicons name={iconName} size={26} color={color} />
    <Text style={styles.cardTitle}>{title}</Text>
    <Text style={[styles.cardValue, { color }]}>{value}</Text>
  </View>
);
};

/* ================= STYLES ================= */

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  loading: { marginTop: 10, color: colors.muted },

  header: {
    padding: 20,
    backgroundColor: colors.surface,
  },

  plate: {
    fontSize: 24,
    fontWeight: "bold",
  },

  model: {
    fontSize: 16,
    color: colors.muted,
  },

  statusRow: {
    flexDirection: "row",
    padding: 10,
  },

  card: {
    flex: 1,
    backgroundColor: colors.surface,
    marginHorizontal: 5,
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    elevation: 3,
  },

  cardTitle: { fontSize: 13, color: colors.muted },
  cardValue: { fontSize: 18, fontWeight: "700" },

  mapWrapper: {
    margin: 10,
    backgroundColor: colors.surface,
    borderRadius: 8,
    overflow: "hidden",
  },

  mapHeader: {
    padding: 10,
    fontWeight: "600",
  },

  map: {
    height: 400,
  },
});
