import pathlib
p = pathlib.Path('node_modules/expo-modules-core/android/ExpoModulesCorePlugin.gradle')
t = p.read_text()
old = 'from components.release'
new = "def c = components.findByName('release')\n                    if (c != null) { from c }"
assert old in t
p.write_text(t.replace(old, new))
print('publishing patche')
