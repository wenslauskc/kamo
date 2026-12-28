// The phone's own back/home buttons: dark on the light theme, light on the dark one, with no white strip behind them.
const { withAndroidStyles, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs'), path = require('path');
module.exports = (config) => {
  config = withAndroidStyles(config, (c) => {
    const t = c.modResults.resources.style.find((s) => s.$.name === 'AppTheme');
    const set = (name, v) => { t.item = (t.item || []).filter((i) => i.$.name !== name); t.item.push({ $: { name, 'tools:targetApi': '29' }, _: v }); };
    set('android:windowLightNavigationBar', '@bool/light_theme');
    set('colorAccent', '@color/kamo_accent'); set('android:colorAccent', '@color/kamo_accent'); // the time picker and text cursor
    set('android:enforceNavigationBarContrast', 'false');
    return c;
  });
  return withDangerousMod(config, ['android', (c) => {
    for (const [dir, v, accent] of [['values', 'true', '#2148c7'], ['values-night', 'false', '#8aa4ff']]) {
      const d = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res', dir); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'light.xml'), `<resources><bool name="light_theme">${v}</bool><color name="kamo_accent">${accent}</color></resources>\n`);
    }
    return c;
  }]);
};
