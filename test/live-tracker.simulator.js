// Sends labelled simulation telemetry to the registered vehicle; Ctrl+C stops it.
const net = require('net');
const db = require('../tracking-backend/config/db');
const args = process.argv.slice(2);
function option(name, fallback) { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : fallback; }
const plate = option('--plate', 'PNC-1266');
const duration = Number(option('--duration', '0')); // Seconds; 0 runs until stopped.
const period = Number(option('--interval', '3000'));
const host = option('--host', '127.0.0.1');
const port = Number(process.env.TCP_PORT || 5000);
let client, timer, expiry, step = 0, ready = false, stopping = false;
const route = [
  [6.9271, 79.8612], [6.9273, 79.8616], [6.9275, 79.8620],
  [6.9277, 79.8624], [6.9275, 79.8628], [6.9271, 79.8628],
  [6.9267, 79.8624], [6.9265, 79.8620], [6.9267, 79.8616],
];
function stop() {
  if (stopping) return;
  stopping = true; clearTimeout(timer); clearTimeout(expiry);
  client?.end();
  if (client) { const forced = setTimeout(() => client.destroy(), 2000); forced.unref(); }
  console.log('Simulator stopped.');
}
async function main() {
  if (!Number.isFinite(period) || period < 1000 || !Number.isFinite(duration) || duration < 0) throw new Error('Use interval >=1000 ms and duration >=0 seconds.');
  const { rows } = await db.query('SELECT imei_number FROM vehicles WHERE license_plate=$1 AND is_deleted=FALSE AND is_active=TRUE', [plate]);
  await db.end();
  if (rows.length !== 1) throw new Error('Specify a plate that identifies exactly one active registered vehicle.');
  client = net.createConnection({ host, port }, () => {
    console.log(`SIMULATION connected for ${plate} on TCP ${port}`);
    client.write(`login,imei:${rows[0].imei_number}\r\n`);
  });
  function sendGps() {
    if (stopping) return;
    const index = step % route.length;
    const [lat, lng] = route[index];
    const next = route[(index + 1) % route.length];
    const heading = (Math.atan2(next[1] - lng, next[0] - lat) * 180 / Math.PI + 360) % 360;
    const speed = 35 + (step % 5) * 3;
    const fuel = Math.max(50, 80 - Math.floor(step / 100));
    client.write(`gps,${lat},${lng},${speed},heading:${heading.toFixed(0)},acc on,fuel:${fuel}\r\n`);
    console.log(`SIMULATION ${plate} | lat=${lat} lng=${lng} speed=${speed} fuel=${fuel}%`);
    step++;
  }
  client.on('data', data => {
    if (data.includes(0)) { console.error('Tracker server rejected a packet.'); process.exitCode = 1; stop(); return; }
    if (!ready) {
      ready = true;
      console.log('Tracker login acknowledged.');
      if (duration > 0) expiry = setTimeout(stop, duration * 1000);
    }
    // Wait for each ACK before scheduling the next sample; never flood DB writes.
    clearTimeout(timer); timer = setTimeout(sendGps, ready && step === 0 ? 100 : period);
  });
  client.setTimeout(15000, () => { console.error('Tracker response timed out.'); stop(); });
  client.on('error', error => { console.error('Simulator connection:', error.message); process.exitCode = 1; stop(); });
  client.on('close', stop);
}
process.on('SIGINT', stop);process.on('SIGTERM', stop);
main().catch(async error => { console.error(error.message); process.exitCode=1; await db.end().catch(()=>{}); stop(); });
