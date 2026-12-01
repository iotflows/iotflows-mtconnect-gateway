# IoTFlows MTConnect Gateway

Publishes each machine's execution state and part counts from an MTConnect agent to its [IoTFlows](https://iotflows.com) asset.

It's a small script that connects two libraries:
- [`@iotflows/mtconnect`](https://www.npmjs.com/package/@iotflows/mtconnect) watches the agent. Its README explains how states and parts are worked out.
- [`@iotflows/device`](https://www.npmjs.com/package/@iotflows/device) publishes to IoTFlows.

## Setup

Requires Node.js 20+, on any computer that can reach both the MTConnect agent and the internet.

```bash
git clone https://github.com/iotflows/iotflows-mtconnect-gateway.git
cd iotflows-mtconnect-gateway
npm install
cp config.example.json config.json   # then edit config.json
npm start
```

You should see:

```
2026-12-02T10:00:00.000Z Connected to IoTFlows
2026-12-02T10:00:00.400Z Line 10  RUNNING  (ACTIVE)
2026-12-02T10:00:00.400Z Press 4  STOPPED  (READY)
2026-12-02T10:00:00.401Z Watching http://192.168.1.50:5000
```

## Configuration (`config.json`)

| Setting          | Description |
|------------------|-------------|
| `agentUrl`       | MTConnect agent, e.g. `http://192.168.1.50:5000` |
| `username`, `password` | IoTFlows device credentials |
| `machines`       | MTConnect device name → IoTFlows asset (name, custom identifier or `asset_uuid`). If you leave this out, each MTConnect device is matched to the asset with the same name. Devices that aren't listed are ignored. |
| `automaticOnly`  | `true`: count as RUNNING only when ControllerMode is AUTOMATIC |

To find the MTConnect device names, open `<agentUrl>/probe` in a browser and look for `<Device name="...">`.

`config.json` holds your password and is ignored by git.

Each part is published with the program name (plus program comment, if any) as its part name.

Times are recorded when IoTFlows receives the data, at most one poll interval (2 s) late. Agent timestamps aren't sent, because machine clocks are often wrong.

It stays connected to IoTFlows. If it stops for any reason, IoTFlows sets the assets to `UNKNOWN`.

## Running it permanently

With [pm2](https://pm2.keymetrics.io) (Linux, macOS, Windows), it restarts if it crashes and starts again after a reboot:

```bash
npm install -g pm2
pm2 start index.js --name mtconnect-gateway
pm2 save
pm2 startup     # Linux/macOS: run the command it prints. On Windows, use pm2-windows-startup instead.
pm2 logs mtconnect-gateway
```

Or with systemd on Linux, in `/etc/systemd/system/mtconnect-gateway.service`:

```ini
[Unit]
Description=IoTFlows MTConnect Gateway
After=network-online.target
Wants=network-online.target

[Service]
WorkingDirectory=/opt/iotflows-mtconnect-gateway
ExecStart=/usr/bin/node index.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now mtconnect-gateway
journalctl -u mtconnect-gateway -f
```

## License

Apache-2.0
