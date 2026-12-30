import { Linking, Alert }
from 'react-native';

export function clean(num) {
return String(num)
.replace(/[^0-9+]/g, '');
}

export function callPhone(num) {
if (!num) {
Alert.alert('Pas de numero');
return;
}
Linking.openURL(
'tel:' + clean(num));
}

export function sendSms(num, msg) {
if (!num) {
Alert.alert('Pas de numero');
return;
}
let body = '';
if (msg) {
body = '?body='
+ encodeURIComponent(msg);
}
Linking.openURL(
'sms:' + clean(num) + body);
}
