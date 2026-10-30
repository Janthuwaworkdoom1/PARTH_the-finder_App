import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { LatLng, Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';

import { animateCoordinate } from '@/src/utils/animateCoordinate';

type Props = {
  coordinate: LatLng;
  color: string;
  isDark: boolean;
};

// Keep animation state inside the map so telemetry cards do not render each frame.
export default function LiveVehicleMap({ coordinate, color, isDark }: Props) {
  const map = useRef<MapView>(null);
  const [initialCoordinate] = useState(() => ({ ...coordinate }));
  const [position, setPosition] = useState(initialCoordinate);
  const displayed = useRef(initialCoordinate);
  const previous = useRef({ ...initialCoordinate });
  const lastUpdate = useRef<number | null>(null);
  const animation = useRef<(() => void) | null>(null);
  const ready = useRef(false);
  const following = useRef(true);

  const { latitude, longitude } = coordinate;

  useEffect(() => {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return;
    if (latitude === previous.current.latitude && longitude === previous.current.longitude) return;

    const now = Date.now();
    const gap = lastUpdate.current === null ? 1000 : now - lastUpdate.current;
    lastUpdate.current = now;
    // Long outages should catch up promptly rather than imply a known route.
    const duration = gap > 15000 ? 800 : Math.min(5000, Math.max(500, gap));
    previous.current = { latitude, longitude };
    animation.current?.();
    animation.current = animateCoordinate(displayed.current, { latitude, longitude }, duration, point => {
      displayed.current = point;
      setPosition(point);
    });
    if (ready.current && following.current) {
      // Update only the center so the user's zoom level is preserved.
      map.current?.animateCamera({ center: { latitude, longitude } }, { duration });
    }
  }, [latitude, longitude]);

  useEffect(() => () => animation.current?.(), []);

  return (
    <MapView
      ref={map}
      userInterfaceStyle={isDark ? 'dark' : 'light'}
      style={styles.map}
      initialRegion={{ ...initialCoordinate, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
      onMapReady={() => {
        ready.current = true;
        map.current?.animateCamera({ center: previous.current }, { duration: 500 });
      }}
      onPanDrag={() => { following.current = false; }}
    >
      <Marker
        coordinate={position}
        anchor={{ x: 0.5, y: 0.5 }}
        title="Vehicle"
        description="Tap to follow live location"
        onPress={() => {
          following.current = true;
          map.current?.animateCamera({ center: previous.current }, { duration: 600 });
        }}
      >
        <Ionicons name="car" size={32} color={color} />
      </Marker>
    </MapView>
  );
}

const styles = StyleSheet.create({ map: { height: 400 } });
