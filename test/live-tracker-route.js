// Approximate coastal simulation via Galle Road towns, not a road-snapped route.
const waypoints = [
  [6.9271, 79.8612], // Colombo
  [6.9100, 79.8500], // Kollupitiya
  [6.8900, 79.8560], // Bambalapitiya
  [6.8740, 79.8600], // Wellawatte
  [6.8510, 79.8650], // Dehiwala
  [6.8320, 79.8660], // Mount Lavinia
  [6.8050, 79.8770], // Ratmalana
  [6.7730, 79.8820], // Moratuwa
  [6.7130, 79.9070], // Panadura
  [6.6680, 79.9290], // Wadduwa
  [6.5850, 79.9600], // Kalutara
  [6.5350, 79.9790], // Katukurunda
  [6.4780, 79.9850], // Payagala
  [6.4420, 79.9850], // Maggona
  [6.4100, 79.9840], // Beruwala
  [6.3510, 79.9970], // Aluthgama
  [6.3170, 80.0040], // Bentota
  [6.2730, 80.0240], // Induruwa
  [6.2250, 80.0500], // Kosgoda
  [6.1900, 80.0710], // Ahungalla
  [6.1580, 80.0920], // Balapitiya
  [6.1200, 80.1040], // Ambalangoda
  [6.0860, 80.1180], // Akurala
  [6.0490, 80.1280], // Hikkaduwa
  [6.0190, 80.1460], // Dodanduwa
  [5.9960, 80.1750], // Boossa
  [6.0010, 80.1980], // Gintota
  [6.0320, 80.2170], // Galle
];
const radians = degrees => degrees * Math.PI / 180;
function distance(a, b) {
  const dLat = radians(b[0] - a[0]);
  const dLng = radians(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a[0])) * Math.cos(radians(b[0])) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
function bearing(a, b) {
  const dLng = radians(b[1] - a[1]);
  const lat1 = radians(a[0]);
  const lat2 = radians(b[0]);
  return (Math.atan2(Math.sin(dLng) * Math.cos(lat2), Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng)) * 180 / Math.PI + 360) % 360;
}
const lengths = waypoints.slice(1).map((point, index) => distance(waypoints[index], point));
const totalDistance = lengths.reduce((sum, length) => sum + length, 0);
function sampleRoute(metres) {
  let remaining = Math.max(0, Math.min(totalDistance, metres));
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i] || i === lengths.length - 1) {
      const fraction = remaining / lengths[i];
      const start = waypoints[i];
      const end = waypoints[i + 1];
      return {
        latitude: start[0] + (end[0] - start[0]) * fraction,
        longitude: start[1] + (end[1] - start[1]) * fraction,
        heading: bearing(start, end),
        arrived: metres >= totalDistance,
      };
    }
    remaining -= lengths[i];
  }
}
module.exports = { sampleRoute, totalDistance, waypoints, distance };
