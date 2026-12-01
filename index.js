// MTConnect -> IoTFlows: publishes each machine's execution state and part counts to its IoTFlows asset.
// Settings are in config.json (copy config.example.json). Usage: npm start
const fs = require('fs');
const { IoTFlowsDevice } = require('@iotflows/device');
const { MTConnectAgent } = require('@iotflows/mtconnect');

const log = (...args) => console.log(new Date().toISOString(), ...args);

if (!fs.existsSync(`${__dirname}/config.json`)) {
  log('Missing config.json: copy config.example.json to config.json and fill in your settings.');
  process.exit(1);
}
const config = require('./config.json');

(async () => {
  const iotflows = new IoTFlowsDevice({ username: config.username, password: config.password });
  await iotflows.connect();
  log('Connected to IoTFlows');

  const agent = new MTConnectAgent(config.agentUrl, { automaticOnly: config.automaticOnly });

  agent.on('execution', ({ device, state, execution }) => {
    const asset = assetFor(iotflows, device);
    if (!asset) return;
    log(`${asset.customName}  ${state}  (${execution ?? 'agent unreachable'})`);
    asset.execution(state).catch((err) => log('Publish failed:', err.message));
  });

  agent.on('parts', ({ device, count, program }) => {
    const asset = assetFor(iotflows, device);
    if (!asset) return;
    log(`${asset.customName}  +${count} part(s)  ${program ?? ''}`);
    asset.count(count, program ? { part_name: program } : {}).catch((err) => log('Publish failed:', err.message));
  });

  agent.on('connect', () => log('Watching', config.agentUrl));
  agent.on('disconnect', (err) => log('Agent unreachable, retrying:', err.message));
  agent.start();
})().catch((err) => {
  log(err.message);
  process.exit(1);
});

// MTConnect device name -> IoTFlows asset, from config.machines (or the same name if there's no list)
const assets = new Map();
function assetFor(iotflows, device) {
  if (!assets.has(device)) {
    const key = config.machines ? config.machines[device] : device;
    let asset = null;
    try {
      if (key) asset = iotflows.asset(key);
    } catch (err) {
      log(`Ignoring MTConnect device ${device}: ${err.message}`);
    }
    assets.set(device, asset);
  }
  return assets.get(device);
}
