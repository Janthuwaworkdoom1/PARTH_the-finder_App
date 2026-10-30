// Colombo → Galle telemetry for a registered vehicle. Stops on arrival or Ctrl+C.
// node test/live-tracker.simulator.js --plate PNC-1266
// Add --time-scale 1 for real-time travel; default 20 speeds up the test journey.
const net = require('net');
const db = require('../tracking-backend/config/db');
const { sampleRoute, totalDistance } = require('./live-tracker-route');
const args = process.argv.slice(2);
function option(name, fallback) { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : fallback; }
const plate = option('--plate', 'PNC-1266');
const duration = Number(option('--duration', '0')); // Seconds; 0 runs until arrival or Ctrl+C.
const period = Number(option('--interval', '1000'));
const cruiseSpeed = Number(option('--speed', '60')); // Simulated km/h.
const timeScale = Number(option('--time-scale', '20')); // 20 simulated seconds per real second.
const host = option('--host', '127.0.0.1');
const port = Number(process.env.TCP_PORT || 5000);
let client, timer, expiry, step = 0, ready = false, stopping = false;
let distanceTravelled = 0, lastSample = null, arrived = false;
function stop() {
  if (stopping) return;
  stopping = true; clearTimeout(timer); clearTimeout(expiry);
  client?.end();
  if (client) { const forced = setTimeout(() => client.destroy(), 2000); forced.unref(); }
  console.log('Simulator stopped.');
}
async function main() {
  if (!Number.isFinite(period) || period < 1000 || !Number.isFinite(duration) || duration < 0) throw new Error('Use interval >=1000 ms and duration >=0 seconds.');
  if (!Number.isFinite(cruiseSpeed) || cruiseSpeed <= 0 || cruiseSpeed > 120 || !Number.isFinite(timeScale) || timeScale <= 0) throw new Error('Use speed >0 and <=120 km/h and time-scale >0.');
  console.log(`Colombo → Galle coastal simulation | ${(totalDistance / 1000).toFixed(1)} km | ${cruiseSpeed} km/h | ${timeScale}x time | approximately ${Math.ceil(totalDistance / (cruiseSpeed / 3.6 * timeScale) / 60)} minutes`);
  const { rows } = await db.query('SELECT imei_number FROM vehicles WHERE license_plate=$1 AND is_deleted=FALSE AND is_active=TRUE', [plate]);
  await db.end();
  if (rows.length !== 1) throw new Error('Specify a plate that identifies exactly one active registered vehicle.');
  client = net.createConnection({ host, port }, () => {
    console.log(`SIMULATION connected for ${plate} on TCP ${port}`);
    client.write(`login,imei:${rows[0].imei_number}\r\n`);
  });
  function sendGps() {
    if (stopping) return;
    const now = performance.now();
    if (lastSample !== null) distanceTravelled = Math.min(totalDistance, distanceTravelled + cruiseSpeed / 3.6 * timeScale * (now - lastSample) / 1000);
    lastSample = now;
    const point = sampleRoute(distanceTravelled);
    arrived = point.arrived;
    const lat = point.latitude.toFixed(6);
    const lng = point.longitude.toFixed(6);
    const speed = arrived ? 0 : cruiseSpeed;
    const fuel = Math.max(50, 80 - Math.floor(distanceTravelled / 10000));
    client.write(`gps,${lat},${lng},${speed},heading:${point.heading.toFixed(0)},${arrived ? 'acc off' : 'acc on'},fuel:${fuel}\r\n`);
    console.log(`SIMULATION ${plate} | Colombo → Galle ${(distanceTravelled / totalDistance * 100).toFixed(1)}% | lat=${lat} lng=${lng} speed=${speed} fuel=${fuel}%`);
    step++;
  }
  client.on('data', data => {
    if (data.includes(0)) { console.error('Tracker server rejected a packet.'); process.exitCode = 1; stop(); return; }
    if (arrived) { console.log('Arrived in Galle. Final parked location acknowledged.'); stop(); return; }
    if (!ready) {
      ready = true;
      console.log('Tracker login acknowledged.');
      if (duration > 0) expiry = setTimeout(stop, duration * 1000);
    }
    // Wait for each ACK before scheduling the next sample; never flood DB writes.
    clearTimeout(timer); timer = setTimeout(sendGps, ready && step === 0 ? 100 : period);
  });
  client.setTimeout(Math.max(15000, period + 15000), () => { console.error('Tracker response timed out.'); stop(); });
  client.on('error', error => { console.error('Simulator connection:', error.message); process.exitCode = 1; stop(); });
  client.on('close', stop);
}
process.on('SIGINT', stop);process.on('SIGTERM', stop);
main().catch(async error => { console.error(error.message); process.exitCode=1; await db.end().catch(()=>{}); stop(); });
