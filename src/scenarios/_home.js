// Bosh sahifa fonidagi jonli kampus tarmog'i
export function homeDemo(ctx) {
  const { stage } = ctx;
  stage.reset();
  ctx.ui.clear();
  stage.instant = true;
  ctx.dev('cloud', 'Internet', [0, -11]);
  ctx.dev('firewall', 'FW', [0, -6.5]);
  ctx.dev('router', 'R1', [0, -2.5]);
  ctx.dev('l3switch', 'Core', [0, 1.5]);
  ctx.dev('switch', 'SW1', [-7, 4]);
  ctx.dev('switch', 'SW2', [7, 4]);
  ctx.dev('pc', 'PC1', [-10, 9]);
  ctx.dev('pc', 'PC2', [-5, 9]);
  ctx.dev('pc', 'PC3', [5, 9]);
  ctx.dev('ap', 'AP', [10, 9]);
  ctx.dev('laptop', 'Laptop', [13, 12]);
  ctx.dev('server', 'Server', [-7, -2], { role: 'DNS · DHCP' });
  ctx.link('Internet', 'FW', { type: 'fiber' });
  ctx.link('FW', 'R1');
  ctx.link('R1', 'Core');
  ctx.link('Core', 'SW1');
  ctx.link('Core', 'SW2');
  ctx.link('SW1', 'PC1');
  ctx.link('SW1', 'PC2');
  ctx.link('SW2', 'PC3');
  ctx.link('SW2', 'AP');
  ctx.link('AP', 'Laptop', { type: 'wireless' });
  ctx.link('Core', 'Server');
  stage.instant = false;
  stage.camera.position.set(18, 13, 22);
  stage.controls.target.set(0, 1, 0);
  stage.controls.autoRotate = true;
  stage.controls.autoRotateSpeed = 0.35;

  const flows = [
    [['PC1', 'SW1', 'Core', 'R1', 'FW', 'Internet'], 0x4aa3ff, 'HTTPS'],
    [['Internet', 'FW', 'R1', 'Core', 'SW2', 'PC3'], 0x35e0a1, 'TCP'],
    [['PC2', 'SW1', 'Core', 'Server'], 0xffb547, 'DNS'],
    [['Laptop', 'AP', 'SW2', 'Core', 'Server'], 0xc38bff, 'DHCP'],
    [['Server', 'Core', 'SW1', 'PC1'], 0xffb547, 'DNS'],
    [['PC3', 'SW2', 'Core', 'SW1', 'PC2'], 0x5fd0ff, 'ICMP'],
  ];
  let t = 0, i = 0;
  const stopLoop = stage.loop((dt) => {
    t += dt;
    if (t > 1.1) {
      t = 0;
      const [path, color, label] = flows[i++ % flows.length];
      ctx.route(path, { color, label, hopDelay: 0.05 }).catch(() => {});
    }
  });
  return () => { stopLoop(); stage.controls.autoRotate = false; };
}
